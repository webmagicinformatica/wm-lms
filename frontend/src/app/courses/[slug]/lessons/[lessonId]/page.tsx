import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import {
  InstructorSlot,
  InstructorSlotPublic,
  LessonPublic,
  LessonRatingSummary,
} from "@/lib/types";
import { curriculumItemHref, flattenCurriculum } from "@/lib/curriculum";
import { formatDuration } from "@/lib/format";
import { LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { VideoEmbed } from "@/components/lesson-viewer/video-embed";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { LessonRatingWidget } from "@/components/lesson-viewer/lesson-rating";
import { LessonCompleteToggle } from "@/components/lesson-viewer/lesson-complete-toggle";
import { LessonBookmarkToggle } from "@/components/lesson-viewer/lesson-bookmark-toggle";
import { CollapsibleCard } from "@/components/lesson-viewer/collapsible-card";
import { LessonLayout } from "@/components/lesson-viewer/lesson-layout";
import { TalkToInstructorPanel } from "@/components/lesson-viewer/talk-to-instructor-panel";
import { CommunitySection } from "@/components/community/community-section";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  LayersIcon,
  LockIcon,
  PlayCircleIcon,
} from "@/components/ui/icons";
import { getSiteFeatures } from "@/lib/site-features";
import { canAccessWholeCourse } from "@/lib/course-access";
import { loginHref } from "@/lib/next-path";
import { curriculumItemMetadata, getCatalogCourse } from "@/lib/curriculum-metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}): Promise<Metadata> {
  const { slug, lessonId } = await params;
  return curriculumItemMetadata(slug, "lesson", lessonId);
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ slug: string; lessonId: string }>;
}) {
  const { slug, lessonId } = await params;

  const course = await getCatalogCourse(slug);

  let lesson: LessonPublic | null = null;
  let requiresEnrollment = false;
  try {
    lesson = await apiFetch<LessonPublic>(`/api/lessons/${lessonId}/content?course_id=${course.id}`);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    if (err.status === 401) {
      redirect(loginHref(`/courses/${slug}/lessons/${lessonId}`));
    }
    if (err.status === 403) {
      requiresEnrollment = true;
    } else {
      throw err;
    }
  }

  // The catalog payload includes title/duration/preview for every lesson
  // regardless of enrollment, so header/breadcrumb/sidebar can render even
  // when the content fetch above was denied.
  const flatLessons = course.sections.flatMap((section) =>
    section.lessons.map((l) => ({ ...l, sectionId: section.id, sectionTitle: section.title })),
  );
  const lessonMeta = flatLessons.find((l) => l.id === lessonId);

  // Prev/next walks the whole curriculum (lessons + quizzes + labs
  // interleaved by their in-section order), not just lessons, so a quiz or
  // lab sitting between two lessons shows up in the flow instead of being
  // skipped.
  const curriculum = flattenCurriculum(course.sections, course.labs);
  const currentCurriculumIndex = curriculum.findIndex((item) => item.kind === "lesson" && item.id === lessonId);
  const prevItem = currentCurriculumIndex > 0 ? curriculum[currentCurriculumIndex - 1] : null;
  const nextItem =
    currentCurriculumIndex >= 0 && currentCurriculumIndex < curriculum.length - 1
      ? curriculum[currentCurriculumIndex + 1]
      : null;

  const currentSection = course.sections.find((s) => s.lessons.some((l) => l.id === lessonId));
  const sectionDocs = course.reference_documents.filter((doc) => doc.section_id === currentSection?.id);
  const lessonDuration = lessonMeta?.duration_seconds ? formatDuration(lessonMeta.duration_seconds) : null;

  // completed is only ever true when the catalog fetch above ran for a
  // logged-in user (see get_catalog_course), so this is naturally 0/total
  // for anonymous visitors -- gated out below rather than showing that.
  const totalLessons = flatLessons.length;
  const completedLessons = flatLessons.filter((l) => l.completed).length;
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

  const ratingSummary = await apiFetch<LessonRatingSummary>(`/api/lessons/${lessonId}/rating`).catch(
    () => ({ average: null, count: 0, my_rating: null }) satisfies LessonRatingSummary,
  );

  // "Talk to instructor" is for students booking 1:1 time -- admins can see
  // it too (same STUDENT-or-ADMIN pattern used for enrollment access
  // elsewhere, e.g. course/[slug]/page.tsx), useful for verifying the
  // booking flow without a separate student account. Instructors viewing
  // their own course aren't a booking audience, so they're excluded.
  const session = await getOptionalSession();
  // 1:1 instructor sessions are live training (Admin > Site features).
  const siteFeatures = await getSiteFeatures();
  const liveTraining = siteFeatures.live_training_enabled;
  const discussionsOn = siteFeatures.lesson_discussions_enabled;
  let hasPremiumAccess = false;
  let openSlots: InstructorSlotPublic[] = [];
  let myBooking: InstructorSlot | null = null;
  if (liveTraining && (session?.role === "STUDENT" || session?.role === "ADMIN")) {
    hasPremiumAccess = await apiFetch<{ has_premium_access: boolean }>("/api/me/premium-access").then(
      (r) => r.has_premium_access,
    );
    if (hasPremiumAccess) {
      [openSlots, myBooking] = await Promise.all([
        apiFetch<InstructorSlotPublic[]>(`/api/instructors/${course.instructor_id}/slots`),
        apiFetch<InstructorSlot | null>(`/api/instructors/${course.instructor_id}/slots/mine`),
      ]);
    }
  }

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
          <span className="truncate font-medium text-foreground">{lessonMeta?.title ?? "Lesson"}</span>
        </nav>

        <LessonLayout
          sidebar={
            <LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentLessonId={lessonId} unlocked={await canAccessWholeCourse(course)} />
          }
          aside={
            <aside className="flex w-full flex-col gap-4">
              {(session?.role === "STUDENT" || session?.role === "ADMIN") && totalLessons > 0 && (
                <CollapsibleCard title="Your progress">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-foreground">
                        {completedLessons} of {totalLessons} lesson{totalLessons === 1 ? "" : "s"}
                      </span>
                      <span className="font-medium text-accent">{progressPercent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-border">
                      <div
                        className="h-full rounded-full bg-accent transition-all"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                </CollapsibleCard>
              )}

              <CollapsibleCard title="Lesson details">
                <div className="flex flex-col gap-2.5 text-sm">
                  <div className="flex items-center gap-2 text-foreground">
                    <ClockIcon className="h-4 w-4 shrink-0 text-accent" />
                    {lessonDuration ?? "Self-paced"}
                  </div>
                  <div className="flex items-center gap-2 text-foreground">
                    {lessonMeta?.type === "VIDEO" ? (
                      <PlayCircleIcon className="h-4 w-4 shrink-0 text-accent" />
                    ) : (
                      <LayersIcon className="h-4 w-4 shrink-0 text-accent" />
                    )}
                    {lessonMeta?.type === "VIDEO" ? "Video lesson" : "Reading"}
                  </div>
                </div>
              </CollapsibleCard>

              {liveTraining && (session === null || session?.role === "STUDENT" || session?.role === "ADMIN") && (
                <CollapsibleCard title="Talk to instructor">
                  {session === null ? (
                    <div className="flex flex-col gap-2 text-xs text-muted">
                      <p>
                        Log in to book a 1:1 doubt-solving session with {course.instructor_name} (one
                        30-minute slot per week).
                      </p>
                      <Link
                        href="/login"
                        className="self-start rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                      >
                        Log in
                      </Link>
                    </div>
                  ) : hasPremiumAccess ? (
                    <TalkToInstructorPanel
                      instructorId={course.instructor_id}
                      instructorName={course.instructor_name}
                      slots={openSlots}
                      initialBooking={myBooking}
                    />
                  ) : (
                    <div className="flex flex-col gap-2 text-xs text-muted">
                      <p>
                        Book a 1:1 doubt-solving session with {course.instructor_name} -- one 30-minute slot
                        per week, available on the Premium plan.
                      </p>
                      <Link
                        href="/pricing"
                        className="self-start rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                      >
                        Upgrade to Premium
                      </Link>
                    </div>
                  )}
                </CollapsibleCard>
              )}

              {lesson && lesson.resources.length > 0 && (
                <CollapsibleCard title="Lesson resources">
                  <ul className="flex flex-col divide-y divide-border">
                    {lesson.resources.map((resource) => (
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

              {sectionDocs.length > 0 && (
                <CollapsibleCard title="Course resources">
                  <ul className="flex flex-col divide-y divide-border">
                    {sectionDocs.map((doc) => (
                      <li key={doc.id} className="flex items-center gap-2 py-2 text-sm text-foreground">
                        <LayersIcon className="h-4 w-4 shrink-0 text-muted" />
                        <span className="min-w-0 truncate">{doc.title}</span>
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
              {lessonMeta && (
                <span className="flex items-center gap-1 text-muted">
                  {lessonMeta.type === "VIDEO" ? (
                    <PlayCircleIcon className="h-3.5 w-3.5" />
                  ) : (
                    <LayersIcon className="h-3.5 w-3.5" />
                  )}
                  {lessonMeta.type === "VIDEO" ? "Video lesson" : "Reading"}
                </span>
              )}
              {lessonDuration && (
                <span className="flex items-center gap-1 text-muted">
                  <ClockIcon className="h-3.5 w-3.5" />
                  {lessonDuration}
                </span>
              )}
              {lessonMeta?.is_preview && (
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-600">
                  Free preview
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {lessonMeta?.title ?? "Lesson"}
            </h1>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
            {requiresEnrollment || !lesson ? (
              <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-background py-16 text-center">
                <LockIcon className="h-8 w-8 text-muted" />
                <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                <p className="max-w-sm text-sm text-muted">
                  This lesson is only available to students enrolled in {course.title}.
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
                {lesson.video_url && <VideoEmbed url={lesson.video_url} />}
                {lesson.body_content && <TextLesson html={lesson.body_content} />}
                {!lesson.video_url && !lesson.body_content && (
                  <p className="text-sm text-muted">No content available for this lesson.</p>
                )}
              </>
            )}
          </div>

          {!requiresEnrollment && lesson && (
            <div className="flex items-center gap-3">
              <LessonCompleteToggle lessonId={lessonId} courseId={course.id} initialCompleted={lesson.completed} />
              <LessonBookmarkToggle lessonId={lessonId} courseId={course.id} initialBookmarked={lesson.bookmarked} />
            </div>
          )}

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

          {!requiresEnrollment && lesson && (
            <div className={`grid grid-cols-1 gap-6 ${discussionsOn ? "lg:grid-cols-2" : ""}`}>
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
                <h2 className="text-lg font-semibold text-foreground">How was this lesson?</h2>
                <LessonRatingWidget lessonId={lessonId} courseId={course.id} summary={ratingSummary} canRate />
              </div>
{discussionsOn && (
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
                <CommunitySection
                  scope="LESSON"
                  courseId={course.id}
                  lessonId={lessonId}
                  canModerate={
                    session?.role === "ADMIN" ||
                    (session?.role === "INSTRUCTOR" && session.userId === course.instructor_id)
                  }
                  title="Discussion"
                />
              </div>
              )}
            </div>
          )}
        </LessonLayout>
      </div>
    </main>
  );
}
