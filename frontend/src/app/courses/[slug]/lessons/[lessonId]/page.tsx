import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { getMe } from "@/lib/student";
import { CommunityPost, LessonNote, LessonPublic, LessonRatingSummary } from "@/lib/types";
import { curriculumItemHref, flattenCurriculum } from "@/lib/curriculum";
import { formatDuration } from "@/lib/format";
import { LessonRail, LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { InstructorCard } from "@/components/brand/instructor-card";
import { getHomepageSettings } from "@/lib/homepage-settings";
import { VideoEmbed } from "@/components/lesson-viewer/video-embed";
import { TextLesson } from "@/components/lesson-viewer/text-lesson";
import { YoutubeLite } from "@/components/ui/youtube-lite";
import { parseYoutubeUrl } from "@/lib/youtube";
import { LessonRatingWidget } from "@/components/lesson-viewer/lesson-rating";
import { CompleteAndContinue } from "@/components/lesson-viewer/complete-and-continue";
import { ItemNav, StudyBar } from "@/components/lesson-viewer/study-bar";
import { LessonBookmarkToggle } from "@/components/lesson-viewer/lesson-bookmark-toggle";
import { LessonLayout, TheatreToggle } from "@/components/lesson-viewer/lesson-layout";
import { LessonTab, LessonTabs } from "@/components/lesson-viewer/lesson-tabs";
import { LessonNotes } from "@/components/lesson-viewer/lesson-notes";
import { ResourceList } from "@/components/lesson-viewer/resource-list";
import { AskInstructorContent, showAskInstructor } from "@/components/lesson-viewer/ask-instructor";
import { CommunitySection } from "@/components/community/community-section";
import { LockIcon } from "@/components/ui/icons";
import { getSiteFeatures } from "@/lib/site-features";
import { CourseAssistant } from "@/components/lesson-viewer/course-assistant";
import { LockedAssistant } from "@/components/lesson-viewer/locked-assistant";
import { getPremiumStatus, rupees, shouldUpsell } from "@/lib/premium-status";
import type { MockPracticeCard } from "@/lib/mock-tests";
import { PracticeCard } from "@/components/mock-tests/practice-card";
import { CourseCareerPanel } from "@/components/career/course-career-panel";
import { AskAiPrompt } from "@/components/lesson-viewer/ask-ai-prompt";
import type { CourseCareer, PublicCourseCareer } from "@/lib/career";
import type { AssistantStatus } from "@/app/courses/[slug]/assistant-actions";
import { canAccessWholeCourse } from "@/lib/course-access";
import { loginHref } from "@/lib/next-path";
import { curriculumItemMetadata, getCatalogCourse, notFoundUnlessUuid } from "@/lib/curriculum-metadata";

/** A video file in our own storage (played by the site's player, not YouTube). */
function isSelfHostedVideo(url: string | null | undefined): boolean {
  return Boolean(url && /^https:\/\/[^?#]+\.(mp4|webm)(?:[?#]|$)/i.test(url));
}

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
  notFoundUnlessUuid(lessonId);

  const course = await getCatalogCourse(slug);

  // Everything below depends only on the course (or on nothing), so fetch
  // it in parallel instead of one round-trip after another. The lesson
  // fetch is settled rather than awaited directly, since its 401/403 are
  // expected outcomes handled below (redirect() must not run inside
  // Promise.all).
  const lessonFetch = apiFetch<LessonPublic>(`/api/lessons/${lessonId}/content?course_id=${course.id}`).then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  const [lessonResult, ratingSummary, session, siteFeatures, wholeCourseUnlocked, note, discussionPosts, viewer] = await Promise.all([
    lessonFetch,
    apiFetch<LessonRatingSummary>(`/api/lessons/${lessonId}/rating`).catch(
      () => ({ average: null, count: 0, my_rating: null }) satisfies LessonRatingSummary,
    ),
    getOptionalSession(),
    getSiteFeatures(),
    canAccessWholeCourse(course),
    // The viewer's private notes: null when signed out or without access
    // (the Notes tab is then hidden).
    apiFetch<LessonNote>(`/api/lessons/${lessonId}/note?course_id=${course.id}`).catch(() => null),
    // Only for the Discussion tab's count (the tab itself loads the thread).
    apiFetch<CommunityPost[]>(
      `/api/community/posts?${new URLSearchParams({ scope: "LESSON", course_id: course.id, lesson_id: lessonId })}`,
    ).catch(() => null),
    // The signed-in learner's email for the watermark, only for a video in our own storage (null when signed out).
    lessonFetch.then(async (r) =>
      r.ok && isSelfHostedVideo(r.value.video_url) && (await getOptionalSession()) ? getMe().catch(() => null) : null,
    ),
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
  // regardless of enrollment, so the title row and sidebar can render even
  // when the content fetch above was denied.
  const lessonMeta = course.sections.flatMap((s) => s.lessons).find((l) => l.id === lessonId);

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

  const role = session?.role ?? null;
  const unlocked = !requiresEnrollment && lesson !== null;
  const resources = lesson?.resources ?? [];
  const discussionsOn = unlocked && siteFeatures.lesson_discussions_enabled;
  const canModerate = role === "ADMIN" || (role === "INSTRUCTOR" && session?.userId === course.instructor_id);
  // Signed-in viewers with access can rate any lesson (ratings also make up
  // the course's rating in the catalog) and mark it complete.
  const signedInWithAccess = unlocked && session !== null;
  const hasVideo = unlocked && Boolean(lesson?.video_url);
  // P6-06: a related video from the channel, unless it's the lesson's own video.
  const related = parseYoutubeUrl(lesson?.youtube_url);
  const relatedVideo =
    unlocked && lesson?.youtube_url && related && parseYoutubeUrl(lesson.video_url)?.id !== related.id
      ? lesson.youtube_url
      : null;

  const tabs: LessonTab[] = [];
  let assistantOpen = false;
  let assistantLocked = false;
  if (unlocked && lesson) {
    tabs.push({
      id: "overview",
      label: "Overview",
      content: (
        <div className="flex flex-wrap items-start gap-5">
          <div className="min-w-0 flex-[999_1_420px]">
            {lesson.body_content ? (
              <TextLesson html={lesson.body_content} />
            ) : (
              !relatedVideo && (
                <p className="text-[15px] text-muted">
                  {lesson.video_url ? "Watch the video above." : "No content available for this lesson."}
                </p>
              )
            )}
            {relatedVideo && (
              <section aria-label="Related video" className="mt-6 flex max-w-3xl flex-col gap-2.5">
                <h2 className="text-sm font-semibold text-foreground">Watch: a related video from our YouTube channel</h2>
                <YoutubeLite url={relatedVideo} title={`${lessonMeta?.title ?? lesson.title}: related video`} />
              </section>
            )}
          </div>
          {signedInWithAccess && (
            <div className="min-w-0 flex-[1_1_260px]">
              <LessonRatingWidget lessonId={lessonId} courseId={course.id} summary={ratingSummary} />
            </div>
          )}
        </div>
      ),
    });
    if (resources.length > 0 || sectionDocs.length > 0) {
      tabs.push({
        id: "resources",
        label: "Resources",
        count: resources.length + sectionDocs.length,
        content: <ResourceList resources={resources} sectionDocs={sectionDocs} />,
      });
    }
    if (discussionsOn) {
      tabs.push({
        id: "discussion",
        label: "Discussion",
        count: discussionPosts?.length ?? null,
        content: (
          <CommunitySection scope="LESSON" courseId={course.id} lessonId={lessonId} canModerate={canModerate} title="" />
        ),
      });
    }
    // AI course assistant: only when switched on (Admin > Site features),
    // configured on the server and the learner can open this course. With
    // Premium on, learners without it get a locked tab with a sample answer.
    const [assistant, premium] =
      signedInWithAccess && siteFeatures.ai_assistant_enabled
        ? await Promise.all([
            apiFetch<AssistantStatus>(`/api/courses/${course.id}/assistant`).catch(() => null),
            getPremiumStatus(),
          ])
        : [null, null];
    assistantOpen = Boolean(assistant?.available);
    assistantLocked = Boolean(assistant?.locked && shouldUpsell(premium));
    if (assistant?.available) {
      tabs.push({
        id: "assistant",
        label: "Ask AI",
        content: (
          <CourseAssistant
            key={lessonId}
            courseId={course.id}
            currentItemId={lessonId}
            initialRemaining={assistant.remaining_today}
          />
        ),
      });
    } else if (assistant?.locked && shouldUpsell(premium)) {
      tabs.push({
        id: "assistant",
        label: "Ask AI 🔒",
        content: (
          <LockedAssistant
            courseTitle={course.title}
            lessonTitle={lessonMeta?.title ?? "this lesson"}
            dailyLimit={assistant.daily_limit}
            price={premium ? `${rupees(premium.monthly_price)} / 30 days` : undefined}
          />
        ),
      });
    }
    // Premium Career: jobs that use this course's skills, and adding those
    // skills to the CV (so the tab shows even before any job matches).
    const [career, careerOverview, practice] =
      signedInWithAccess && siteFeatures.premium_enabled
        ? await Promise.all([
            apiFetch<CourseCareer>(`/api/courses/${course.id}/career`).catch(() => null),
            apiFetch<PublicCourseCareer>(`/api/catalog/courses/${slug}/career`).catch(() => null),
            // Phase 2e: "Practice for <exam>" when the course leads to a certification with mock tests.
            apiFetch<MockPracticeCard | null>(`/api/mock-tests/for-course/${course.id}`).catch(() => null),
          ])
        : [null, null, null];
    if ((career && (career.job_count > 0 || career.skill_count > 0)) || practice) {
      tabs.push({
        id: "jobs",
        label: "Jobs",
        count: career?.job_count || null,
        content: (
          <div className="flex flex-col gap-4">
            {practice && <PracticeCard card={practice} variant="tab" signedIn />}
            {career && (career.job_count > 0 || career.skill_count > 0) && (
              <CourseCareerPanel career={career} overview={careerOverview} courseTitle={course.title} />
            )}
          </div>
        ),
      });
    }
    if (signedInWithAccess && note !== null) {
      tabs.push({
        id: "notes",
        label: "Notes",
        content: <LessonNotes key={lessonId} lessonId={lessonId} courseId={course.id} initialBody={note.body} />,
      });
    }
  }

  const meta = [lessonMeta?.type === "VIDEO" ? "Video" : "Reading", lessonDuration].filter(Boolean).join(" · ");

  return (
    <>
      <StudyBar
        slug={slug}
        course={course}
        current={{ kind: "lesson", id: lessonId }}
        role={role}
        askInstructor={
          showAskInstructor(siteFeatures.live_training_enabled, role) ? <AskInstructorContent course={course} /> : null
        }
      />
      <main className="flex flex-1 flex-col bg-background">
        <LessonLayout
          sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentLessonId={lessonId} unlocked={wholeCourseUnlocked} footer={<InstructorCard settings={await getHomepageSettings()} variant="compact" placement="lesson" />} />}
          rail={<LessonRail slug={slug} sections={course.sections} labs={course.labs} currentLessonId={lessonId} unlocked={wholeCourseUnlocked} />}
        >
          <>
            {hasVideo && lesson?.video_url && (
              <VideoEmbed
                url={lesson.video_url}
                captionsUrl={lesson.captions_url}
                chaptersUrl={lesson.chapters_url}
                lessonId={lessonId}
                title={lessonMeta?.title ?? lesson.title}
                courseTitle={course.title}
                watermark={viewer?.email ?? null}
              />
            )}

            {/* Title + meta on the left; theatre, bookmark and completion on the right. */}
            <div className="flex flex-wrap items-start gap-x-2 gap-y-3">
              <div className="mr-2 flex min-w-[min(100%,16rem)] flex-1 flex-col gap-1">
                <h1 className="text-2xl font-bold text-foreground">{lessonMeta?.title ?? "Lesson"}</h1>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                  {meta}
                  {lessonMeta?.is_preview && (
                    <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                      Free preview
                    </span>
                  )}
                </p>
              </div>
              {hasVideo && <TheatreToggle />}
              {unlocked && lesson && session && (
                <LessonBookmarkToggle lessonId={lessonId} courseId={course.id} initialBookmarked={lesson.bookmarked} />
              )}
              {signedInWithAccess && lesson && (
                <CompleteAndContinue
                  lessonId={lessonId}
                  courseId={course.id}
                  initialCompleted={lesson.completed}
                  nextHref={nextItem ? curriculumItemHref(slug, nextItem) : null}
                  reviewHref={`/courses/${slug}#rate-course`}
                />
              )}
            </div>

            {!unlocked || !lesson ? (
              <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-border bg-surface px-4 py-16 text-center">
                <LockIcon className="h-8 w-8 text-muted" />
                <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                <p className="max-w-sm text-sm text-muted">This lesson is only available to students enrolled in {course.title}.</p>
                <Link
                  href={`/courses/${slug}#enroll`}
                  className="mt-1 inline-flex min-h-11 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  Enroll to unlock
                </Link>
              </div>
            ) : (
              <>
                {(assistantOpen || assistantLocked) && (
                  <AskAiPrompt lessonTitle={lessonMeta?.title ?? "this lesson"} locked={!assistantOpen} />
                )}
                <LessonTabs tabs={tabs} />
              </>
            )}

            <ItemNav slug={slug} prev={prevItem} next={nextItem} completeHint={signedInWithAccess} />
          </>
        </LessonLayout>
      </main>
    </>
  );
}
