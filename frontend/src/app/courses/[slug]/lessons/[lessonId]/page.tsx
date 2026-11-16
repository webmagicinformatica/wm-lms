import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import {
  InstructorSlot,
  InstructorSlotPublic,
  LessonNote,
  LessonPublic,
  LessonRatingSummary,
} from "@/lib/types";
import { curriculumItemHref, flattenCurriculum } from "@/lib/curriculum";
import { formatDuration } from "@/lib/format";
import { LessonRail, LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { VideoEmbed } from "@/components/lesson-viewer/video-embed";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { LessonRatingWidget } from "@/components/lesson-viewer/lesson-rating";
import { CompleteAndContinue } from "@/components/lesson-viewer/complete-and-continue";
import { ItemNav, StudyBar } from "@/components/lesson-viewer/study-bar";
import { LessonBookmarkToggle } from "@/components/lesson-viewer/lesson-bookmark-toggle";
import { LessonLayout, TheatreToggle } from "@/components/lesson-viewer/lesson-layout";
import { LessonPanelTab, LessonPanelTabs } from "@/components/lesson-viewer/lesson-panel-tabs";
import { LessonNotes } from "@/components/lesson-viewer/lesson-notes";
import { ResourceList } from "@/components/lesson-viewer/resource-list";
import { TalkToInstructorPanel } from "@/components/lesson-viewer/talk-to-instructor-panel";
import { CommunitySection } from "@/components/community/community-section";
import {
  ClockIcon,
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

  // Everything below depends only on the course (or on nothing), so fetch
  // it in parallel instead of one round-trip after another. The lesson
  // fetch is settled rather than awaited directly, since its 401/403 are
  // expected outcomes handled below (redirect() must not run inside
  // Promise.all).
  const [lessonResult, ratingSummary, session, siteFeatures, wholeCourseUnlocked, note] = await Promise.all([
    apiFetch<LessonPublic>(`/api/lessons/${lessonId}/content?course_id=${course.id}`).then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error }),
    ),
    apiFetch<LessonRatingSummary>(`/api/lessons/${lessonId}/rating`).catch(
      () => ({ average: null, count: 0, my_rating: null }) satisfies LessonRatingSummary,
    ),
    getOptionalSession(),
    getSiteFeatures(),
    canAccessWholeCourse(course),
    // The viewer's private notes: null when signed out or without access
    // (the Notes tab is then hidden).
    apiFetch<LessonNote>(`/api/lessons/${lessonId}/note?course_id=${course.id}`).catch(() => null),
  ]);

  let lesson: LessonPublic | null = null;
  let requiresEnrollment = false;
  if (lessonResult.ok) {
    lesson = lessonResult.value;
  } else {
    const err = lessonResult.error;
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

  // "Talk to instructor" is for students booking 1:1 time -- admins can see
  // it too (same STUDENT-or-ADMIN pattern used for enrollment access
  // elsewhere, e.g. course/[slug]/page.tsx), useful for verifying the
  // booking flow without a separate student account. Instructors viewing
  // their own course aren't a booking audience, so they're excluded.
  // (session fetched above.) 1:1 instructor sessions are live training
  // (Admin > Site features).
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

  const isLearner = session?.role === "STUDENT" || session?.role === "ADMIN";
  const unlocked = !requiresEnrollment && lesson !== null;
  const resources = lesson?.resources ?? [];
  // Signed-in viewers with access can rate any lesson (ratings also make up
  // the course's rating in the catalog).
  const showRating = unlocked && lesson !== null && session !== null;
  const canModerate =
    session?.role === "ADMIN" || (session?.role === "INSTRUCTOR" && session.userId === course.instructor_id);

  // Side-panel tabs: only the ones whose feature is on and has something to
  // show. Beside the lesson on wide screens, under it otherwise.
  const panelTabs: LessonPanelTab[] = [];
  if (unlocked && session !== null && note !== null) {
    panelTabs.push({
      id: "notes",
      label: "Notes",
      content: <LessonNotes key={lessonId} lessonId={lessonId} courseId={course.id} initialBody={note.body} />,
    });
  }
  if (resources.length > 0 || sectionDocs.length > 0) {
    panelTabs.push({
      id: "resources",
      label: "Resources",
      count: resources.length + sectionDocs.length,
      content: <ResourceList resources={resources} sectionDocs={sectionDocs} />,
    });
  }
  if (unlocked && discussionsOn) {
    panelTabs.push({
      id: "discussion",
      label: "Discussion",
      content: (
        <CommunitySection
          scope="LESSON"
          courseId={course.id}
          lessonId={lessonId}
          canModerate={canModerate}
          title="Questions and answers"
        />
      ),
    });
  }
  if (liveTraining && (session === null || isLearner)) {
    panelTabs.push({
      id: "instructor",
      label: "Instructor",
      content: (
        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold text-foreground">Talk to instructor</h2>
          {session === null ? (
            <div className="flex flex-col gap-2 text-sm text-muted">
              <p>
                Log in to book a 1:1 doubt-solving session with {course.instructor_name} (one 30-minute slot per week).
              </p>
              <Link
                href="/login"
                className="self-start rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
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
            <div className="flex flex-col gap-2 text-sm text-muted">
              <p>
                Book a 1:1 doubt-solving session with {course.instructor_name} -- one 30-minute slot per week, available
                on the Premium plan.
              </p>
              <Link
                href="/pricing"
                className="self-start rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
              >
                Upgrade to Premium
              </Link>
            </div>
          )}
        </div>
      ),
    });
  }

  const hasVideo = unlocked && lesson !== null && Boolean(lesson.video_url);

  const titleBlock = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {currentSection && (
            <span className="rounded-full bg-accent/10 px-2.5 py-1 font-medium text-accent">{currentSection.title}</span>
          )}
          {lessonMeta && (
            <span className="flex items-center gap-1 text-muted">
              {lessonMeta.type === "VIDEO" ? <PlayCircleIcon className="h-3.5 w-3.5" /> : <LayersIcon className="h-3.5 w-3.5" />}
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
            <span className="rounded-full bg-success/10 px-2.5 py-1 font-medium text-success">Free preview</span>
          )}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{lessonMeta?.title ?? "Lesson"}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {hasVideo && <TheatreToggle />}
        {unlocked && lesson && (
          <LessonBookmarkToggle lessonId={lessonId} courseId={course.id} initialBookmarked={lesson.bookmarked} />
        )}
      </div>
    </div>
  );

  return (
    <>
      <StudyBar slug={slug} course={course} showProgress={isLearner} isStudent={session?.role === "STUDENT"} signedIn={session !== null} />
      <main className="flex-1 bg-background">
        <div className="w-full px-4 py-4 sm:py-6 lg:px-6">
          <LessonLayout
            sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentLessonId={lessonId} unlocked={wholeCourseUnlocked} />}
            rail={<LessonRail slug={slug} sections={course.sections} labs={course.labs} currentLessonId={lessonId} unlocked={wholeCourseUnlocked} />}
            aside={panelTabs.length > 0 ? <LessonPanelTabs tabs={panelTabs} label="Lesson tools" /> : undefined}
          >
            {/* Video lessons lead with the (height-capped) player so it and
                the title under it fit on one screen; others lead with the title. */}
            {hasVideo && lesson?.video_url && <VideoEmbed url={lesson.video_url} />}
            {titleBlock}

            {!unlocked || !lesson ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-surface px-4 py-16 text-center">
                <LockIcon className="h-8 w-8 text-muted" />
                <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                <p className="max-w-sm text-sm text-muted">This lesson is only available to students enrolled in {course.title}.</p>
                <Link
                  href={`/courses/${slug}#enroll`}
                  className="mt-1 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  Enroll to unlock
                </Link>
              </div>
            ) : (
              <>
                {lesson.body_content && (
                  <article
                    className={
                      lesson.video_url
                        ? "border-t border-border pt-6"
                        : "rounded-2xl border border-border bg-surface px-5 py-6 sm:px-10 sm:py-10"
                    }
                  >
                    <TextLesson html={lesson.body_content} />
                  </article>
                )}
                {!lesson.video_url && !lesson.body_content && (
                  <p className="text-sm text-muted">No content available for this lesson.</p>
                )}
              </>
            )}

            <ItemNav
              slug={slug}
              prev={prevItem}
              next={nextItem}
              nextSlot={
                unlocked && lesson && session ? (
                  <CompleteAndContinue
                    lessonId={lessonId}
                    courseId={course.id}
                    initialCompleted={lesson.completed}
                    nextHref={nextItem ? curriculumItemHref(slug, nextItem) : null}
                    nextTitle={nextItem?.title ?? null}
                  />
                ) : undefined
              }
            />

            {showRating && <LessonRatingWidget lessonId={lessonId} courseId={course.id} summary={ratingSummary} />}
          </LessonLayout>
        </div>
      </main>
    </>
  );
}

