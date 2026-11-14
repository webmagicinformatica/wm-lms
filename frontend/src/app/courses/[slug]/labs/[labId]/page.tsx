import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { LabPublic } from "@/lib/types";
import { curriculumItemHref, flattenCurriculum } from "@/lib/curriculum";
import { formatDuration } from "@/lib/format";
import { LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { VideoEmbed } from "@/components/lesson-viewer/video-embed";
import { CollapsibleCard } from "@/components/lesson-viewer/collapsible-card";
import { LessonLayout } from "@/components/lesson-viewer/lesson-layout";
import {
  BeakerIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  LockIcon,
  PlayCircleIcon,
} from "@/components/ui/icons";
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

  return (
    <main className="flex-1 bg-background">
      <div className="w-full px-6 py-8 lg:px-10">
        <nav className="mb-6 flex flex-wrap items-center gap-1.5 border-b border-border pb-4 text-sm text-muted">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href="/courses" className="hover:text-foreground">
            Courses
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <Link href={`/courses/${slug}`} className="max-w-[220px] truncate hover:text-foreground">
            {course.title}
          </Link>
          <ChevronRightIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate font-medium text-foreground">{labMeta?.title ?? "Lab"}</span>
        </nav>

        <LessonLayout
          sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentLabId={labId} unlocked={await canAccessWholeCourse(course)} />}
          aside={
            <aside className="flex w-full flex-col gap-4">
              <CollapsibleCard title="Lab details">
                <div className="flex flex-col gap-2.5 text-sm">
                  <div className="flex items-center gap-2 text-foreground">
                    <ClockIcon className="h-4 w-4 shrink-0 text-accent" />
                    {labDuration ?? "Self-paced"}
                  </div>
                  <div className="flex items-center gap-2 text-foreground">
                    {lab?.video_url ? (
                      <PlayCircleIcon className="h-4 w-4 shrink-0 text-accent" />
                    ) : (
                      <BeakerIcon className="h-4 w-4 shrink-0 text-accent" />
                    )}
                    {lab?.video_url ? "Video walkthrough" : "Hands-on lab"}
                  </div>
                </div>
              </CollapsibleCard>

              {lab && lab.resources.length > 0 && (
                <CollapsibleCard title="Lab resources">
                  <ul className="flex flex-col divide-y divide-border">
                    {lab.resources.map((resource) => (
                      <li key={resource.id}>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={resource.type === "FILE" ? true : undefined}
                          className="flex items-center gap-2 py-2 text-sm text-foreground hover:text-accent"
                        >
                          {resource.type === "FILE" ? (
                            <DownloadIcon className="h-4 w-4 shrink-0 text-muted" />
                          ) : (
                            <ExternalLinkIcon className="h-4 w-4 shrink-0 text-muted" />
                          )}
                          <span className="min-w-0 truncate">{resource.title}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </CollapsibleCard>
              )}
            </aside>
          }
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {currentSection && (
                <span className="rounded-full bg-accent/10 px-2.5 py-1 font-medium text-accent">
                  {currentSection.title}
                </span>
              )}
              <span className="flex items-center gap-1 text-muted">
                {lab?.video_url ? (
                  <PlayCircleIcon className="h-3.5 w-3.5" />
                ) : (
                  <BeakerIcon className="h-3.5 w-3.5" />
                )}
                {lab?.video_url ? "Video walkthrough" : "Hands-on lab"}
              </span>
              {labDuration && (
                <span className="flex items-center gap-1 text-muted">
                  <ClockIcon className="h-3.5 w-3.5" />
                  {labDuration}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{labMeta?.title ?? "Lab"}</h1>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
            {requiresEnrollment || !lab ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-background py-16 text-center">
                <LockIcon className="h-8 w-8 text-muted" />
                <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                <p className="max-w-sm text-sm text-muted">
                  This lab is only available to students enrolled in {course.title}.
                </p>
                <Link
                  href={`/courses/${slug}#enroll`}
                  className="mt-1 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  Enroll to unlock
                </Link>
              </div>
            ) : (
              <>
                {lab.video_url && <VideoEmbed url={lab.video_url} />}
                {lab.description && <TextLesson html={lab.description} />}
                {!lab.video_url && !lab.description && (
                  <p className="text-sm text-muted">No instructions available for this lab.</p>
                )}
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            {prevItem ? (
              <Link
                href={curriculumItemHref(slug, prevItem)}
                aria-label={`Previous: ${prevItem.title}`}
                className="flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface"
              >
                <ChevronLeftIcon className="h-4 w-4" />
                Previous<span className="hidden max-w-[16rem] truncate sm:inline">: {prevItem.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {nextItem ? (
              <Link
                href={curriculumItemHref(slug, nextItem)}
                aria-label={`Next: ${nextItem.title}`}
                className="flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Next<span className="hidden max-w-[16rem] truncate sm:inline">: {nextItem.title}</span>
                <ChevronRightIcon className="h-4 w-4" />
              </Link>
            ) : (
              <span />
            )}
          </div>
        </LessonLayout>
      </div>
    </main>
  );
}
