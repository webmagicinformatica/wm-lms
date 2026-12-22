import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { LabPublic } from "@/lib/types";
import { curriculumItemHref, flattenCurriculum, playerNext } from "@/lib/curriculum";
import { formatDuration } from "@/lib/format";
import { LessonRail, LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { InstructorCard } from "@/components/brand/instructor-card";
import { getHomepageSettings } from "@/lib/homepage-settings";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { VideoEmbed } from "@/components/lesson-viewer/video-embed";
import { ItemNav, StudyBar } from "@/components/lesson-viewer/study-bar";
import { CompleteAndContinue } from "@/components/lesson-viewer/complete-and-continue";
import { LessonLayout, TheatreToggle } from "@/components/lesson-viewer/lesson-layout";
import { LessonTab, LessonTabs } from "@/components/lesson-viewer/lesson-tabs";
import { ResourceList } from "@/components/lesson-viewer/resource-list";
import { AskInstructorContent, showAskInstructor } from "@/components/lesson-viewer/ask-instructor";
import { LockIcon } from "@/components/ui/icons";
import { getSiteFeatures } from "@/lib/site-features";
import { canAccessWholeCourse } from "@/lib/course-access";
import { loginHref } from "@/lib/next-path";
import { curriculumItemMetadata, getCatalogCourse, notFoundUnlessUuid } from "@/lib/curriculum-metadata";
import { SimLabPlayer } from "@/components/sim/sim-lab-player";
import { isPracticeLab, LabKindIcon, labKindLabel } from "@/components/lab-kind";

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
  notFoundUnlessUuid(labId);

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
  // enrollment, so the title row and sidebar can render even when the
  // content fetch above was denied.
  const labMeta = course.labs.find((l) => l.id === labId);

  const curriculum = flattenCurriculum(course.sections, course.labs);
  const currentCurriculumIndex = curriculum.findIndex((item) => item.kind === "lab" && item.id === labId);
  const prevItem = currentCurriculumIndex > 0 ? curriculum[currentCurriculumIndex - 1] : null;
  const nextItem =
    currentCurriculumIndex >= 0 && currentCurriculumIndex < curriculum.length - 1
      ? curriculum[currentCurriculumIndex + 1]
      : null;

  const labDuration = labMeta?.duration_seconds ? formatDuration(labMeta.duration_seconds) : null;

  const [session, wholeCourseUnlocked, siteFeatures] = await Promise.all([
    getOptionalSession(),
    canAccessWholeCourse(course),
    getSiteFeatures(),
  ]);
  const role = session?.role ?? null;

  const unlocked = !requiresEnrollment && lab !== null;
  const hasVideo = unlocked && Boolean(lab?.video_url);
  const resources = lab?.resources ?? [];

  const tabs: LessonTab[] = [];
  if (unlocked && lab) {
    tabs.push({
      id: "overview",
      label: "Overview",
      content: lab.description ? (
        <TextLesson html={lab.description} />
      ) : (
        <p className="text-[15px] text-muted">No instructions available for this lab.</p>
      ),
    });
    if (resources.length > 0) {
      tabs.push({
        id: "resources",
        label: "Resources",
        count: resources.length,
        content: <ResourceList resources={resources} />,
      });
    }
  }

  const simulator = unlocked ? (lab?.simulator ?? null) : null;
  const practice = isPracticeLab(labMeta ?? lab ?? {});
  const meta = [labKindLabel(labMeta ?? lab ?? {}), lab?.video_url ? "video walkthrough" : null, labDuration]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <StudyBar
        slug={slug}
        course={course}
        current={{ kind: "lab", id: labId }}
        role={role}
        askInstructor={
          showAskInstructor(siteFeatures.live_training_enabled, role) ? <AskInstructorContent course={course} /> : null
        }
      />
      <main className="flex flex-1 flex-col bg-background">
        <LessonLayout
          wide={!!simulator}
          sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentLabId={labId} unlocked={wholeCourseUnlocked} footer={<InstructorCard settings={await getHomepageSettings()} variant="compact" />} />}
          rail={<LessonRail slug={slug} sections={course.sections} labs={course.labs} currentLabId={labId} unlocked={wholeCourseUnlocked} />}
        >
          <>
            {hasVideo && lab?.video_url && (
              <VideoEmbed
                url={lab.video_url}
                captionsUrl={lab.captions_url}
                chaptersUrl={lab.chapters_url}
                languages={(lab.video_tracks ?? []).flatMap((t) =>
                  t.video_url
                    ? [{ lang: t.lang, label: t.label, src: t.video_url, captionsUrl: t.captions_url, chaptersUrl: t.chapters_url }]
                    : [],
                )}
                lessonId={`lab-${labId}`}
                title={labMeta?.title ?? lab.title}
                courseTitle={course.title}
                next={playerNext(slug, nextItem, wholeCourseUnlocked)}
              />
            )}

            <div className="flex flex-wrap items-start gap-x-2 gap-y-3">
              <div className="mr-2 flex min-w-[min(100%,16rem)] flex-1 flex-col gap-1">
                <h1 className="text-2xl font-bold text-foreground">{labMeta?.title ?? "Lab"}</h1>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                  {meta}
                  {lab?.completed && (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                      Done
                    </span>
                  )}
                  {labMeta?.is_preview && (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                      Free preview
                    </span>
                  )}
                </p>
              </div>
              {hasVideo && <TheatreToggle />}
            </div>

            {!unlocked || !lab ? (
              <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-border bg-surface px-4 py-16 text-center">
                <LockIcon className="h-8 w-8 text-muted" />
                <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                <p className="max-w-sm text-sm text-muted">This lab is only available to students enrolled in {course.title}.</p>
                <Link
                  href={`/courses/${slug}#enroll`}
                  className="mt-1 inline-flex min-h-11 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  Enroll to unlock
                </Link>
              </div>
            ) : (
              <>
                <p
                  className={`flex items-start gap-2.5 rounded-[12px] border px-3.5 py-2.5 text-sm ${
                    practice ? "border-accent/40 bg-accent/10" : "border-border bg-surface"
                  }`}
                >
                  <LabKindIcon lab={labMeta ?? lab} className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                  <span className="text-foreground/85">
                    {practice ? (
                      <>
                        <strong className="text-foreground">Practice lab:</strong> runs right here in your browser.
                        Nothing to install, nothing to sign up for. Type the commands yourself; each step is checked for you.
                      </>
                    ) : (
                      <>
                        <strong className="text-foreground">Guided lab:</strong> you&apos;ll work with the real tools,
                        usually with your own free account. Follow the steps below at your own pace.
                      </>
                    )}
                  </span>
                </p>
                {simulator && (
                  <SimLabPlayer
                    simulator={simulator}
                    courseHref={nextItem ? curriculumItemHref(slug, nextItem) : `/courses/${slug}`}
                    courseLabel={nextItem ? "Continue to the next item" : "Back to the course"}
                  />
                )}
                {(!simulator || lab.description || resources.length > 0) && <LessonTabs tabs={tabs} label="Lab details" />}
                {session && (
                  // P10-22: at the end of the guide, where a learner finishes the lab; it counts toward progress.
                  <section
                    aria-label="Lab progress"
                    className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[14px] border border-border bg-surface p-4"
                  >
                    <div className="flex min-w-[min(100%,14rem)] flex-1 flex-col gap-0.5">
                      <h2 className="text-[15px] font-semibold text-foreground">
                        {lab.completed ? "You finished this lab" : "Finished this lab?"}
                      </h2>
                      <p className="text-[13px] text-muted">
                        Labs count toward your course progress and certificate.
                      </p>
                    </div>
                    <CompleteAndContinue
                      kind="lab"
                      lessonId={labId}
                      courseId={course.id}
                      initialCompleted={Boolean(lab.completed)}
                      nextHref={nextItem ? curriculumItemHref(slug, nextItem) : null}
                      reviewHref={`/courses/${slug}#rate-course`}
                    />
                  </section>
                )}
              </>
            )}

            <ItemNav slug={slug} prev={prevItem} next={nextItem} />
          </>
        </LessonLayout>
      </main>
    </>
  );
}
