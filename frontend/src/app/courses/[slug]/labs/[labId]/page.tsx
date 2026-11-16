import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { LabPublic } from "@/lib/types";
import { flattenCurriculum } from "@/lib/curriculum";
import { formatDuration } from "@/lib/format";
import { LessonRail, LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { VideoEmbed } from "@/components/lesson-viewer/video-embed";
import { ItemNav, StudyBar } from "@/components/lesson-viewer/study-bar";
import { LessonLayout, TheatreToggle } from "@/components/lesson-viewer/lesson-layout";
import { LessonPanelTabs } from "@/components/lesson-viewer/lesson-panel-tabs";
import { ResourceList } from "@/components/lesson-viewer/resource-list";
import { BeakerIcon, ClockIcon, LockIcon, PlayCircleIcon } from "@/components/ui/icons";
import { canAccessWholeCourse } from "@/lib/course-access";
import { loginHref } from "@/lib/next-path";
import { curriculumItemMetadata, getCatalogCourse } from "@/lib/curriculum-metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; labId: string }>;
}): Promise<Metadata> {
  const { slug, labId } = await params;
  return curriculumItemMetadata(slug, "lab", labId);
}

export default async function LabPage({
  params,
}: {
  params: Promise<{ slug: string; labId: string }>;
}) {
  const { slug, labId } = await params;

  const course = await getCatalogCourse(slug);

  let lab: LabPublic | null = null;
  let requiresEnrollment = false;
  try {
    lab = await apiFetch<LabPublic>(`/api/labs/${labId}/content?course_id=${course.id}`);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    if (err.status === 401) {
      redirect(loginHref(`/courses/${slug}/labs/${labId}`));
    }
    if (err.status === 403) {
      requiresEnrollment = true;
    } else {
      throw err;
    }
  }

  // The catalog payload includes title/duration for every lab regardless of
  // enrollment, so header/breadcrumb/sidebar can render even when the
  // content fetch above was denied.
  const labMeta = course.labs.find((l) => l.id === labId);

  const curriculum = flattenCurriculum(course.sections, course.labs);
  const currentCurriculumIndex = curriculum.findIndex((item) => item.kind === "lab" && item.id === labId);
  const prevItem = currentCurriculumIndex > 0 ? curriculum[currentCurriculumIndex - 1] : null;
  const nextItem =
    currentCurriculumIndex >= 0 && currentCurriculumIndex < curriculum.length - 1
      ? curriculum[currentCurriculumIndex + 1]
      : null;

  const currentSection = course.sections.find((s) => s.id === labMeta?.section_id);
  const labDuration = labMeta?.duration_seconds ? formatDuration(labMeta.duration_seconds) : null;

  const [session, wholeCourseUnlocked] = await Promise.all([getOptionalSession(), canAccessWholeCourse(course)]);
  const isLearner = session?.role === "STUDENT" || session?.role === "ADMIN";

  const unlocked = !requiresEnrollment && lab !== null;
  const hasVideo = unlocked && Boolean(lab?.video_url);
  const resources = lab?.resources ?? [];

  const titleBlock = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {currentSection && (
            <span className="rounded-full bg-accent/10 px-2.5 py-1 font-medium text-accent">{currentSection.title}</span>
          )}
          <span className="flex items-center gap-1 text-muted">
            {lab?.video_url ? <PlayCircleIcon className="h-3.5 w-3.5" /> : <BeakerIcon className="h-3.5 w-3.5" />}
            {lab?.video_url ? "Video walkthrough" : "Hands-on lab"}
          </span>
          {labDuration && (
            <span className="flex items-center gap-1 text-muted">
              <ClockIcon className="h-3.5 w-3.5" />
              {labDuration}
            </span>
          )}
          {labMeta?.is_preview && (
            <span className="rounded-full bg-success/10 px-2.5 py-1 font-medium text-success">Free preview</span>
          )}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{labMeta?.title ?? "Lab"}</h1>
      </div>
      {hasVideo && <TheatreToggle />}
    </div>
  );

  return (
    <>
      <StudyBar slug={slug} course={course} showProgress={isLearner} isStudent={session?.role === "STUDENT"} signedIn={session !== null} />
      <main className="flex-1 bg-background">
        <div className="w-full px-4 py-4 sm:py-6 lg:px-6">
          <LessonLayout
            sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentLabId={labId} unlocked={wholeCourseUnlocked} />}
            rail={<LessonRail slug={slug} sections={course.sections} labs={course.labs} currentLabId={labId} unlocked={wholeCourseUnlocked} />}
            aside={
              resources.length > 0 ? (
                <LessonPanelTabs
                  label="Lab tools"
                  tabs={[
                    {
                      id: "resources",
                      label: "Lab resources",
                      count: resources.length,
                      content: <ResourceList resources={resources} />,
                    },
                  ]}
                />
              ) : undefined
            }
          >
            {hasVideo && lab?.video_url && <VideoEmbed url={lab.video_url} />}
            {titleBlock}

            {!unlocked || !lab ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface px-4 py-16 text-center">
                <LockIcon className="h-8 w-8 text-muted" />
                <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                <p className="max-w-sm text-sm text-muted">This lab is only available to students enrolled in {course.title}.</p>
                <Link
                  href={`/courses/${slug}#enroll`}
                  className="mt-1 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  Enroll to unlock
                </Link>
              </div>
            ) : (
              <>
                {lab.description && (
                  <article
                    className={
                      lab.video_url
                        ? "border-t border-border pt-6"
                        : "rounded-2xl border border-border bg-surface px-5 py-6 sm:px-10 sm:py-10"
                    }
                  >
                    <TextLesson html={lab.description} />
                  </article>
                )}
                {!lab.video_url && !lab.description && (
                  <p className="rounded-2xl border border-border bg-surface px-5 py-4 text-sm text-muted">
                    No instructions available for this lab.
                  </p>
                )}
              </>
            )}

            <ItemNav slug={slug} prev={prevItem} next={nextItem} />
          </LessonLayout>
        </div>
      </main>
    </>
  );
}
