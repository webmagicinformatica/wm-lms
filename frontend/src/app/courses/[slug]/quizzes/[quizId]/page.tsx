import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { QuizAttempt, QuizPublic } from "@/lib/types";
import { flattenCurriculum } from "@/lib/curriculum";
import { LessonRail, LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { InstructorCard } from "@/components/brand/instructor-card";
import { getHomepageSettings } from "@/lib/homepage-settings";
import { QuizPlayer } from "@/components/lesson-viewer/quiz-player";
import { ItemNav, StudyBar } from "@/components/lesson-viewer/study-bar";
import { LessonLayout } from "@/components/lesson-viewer/lesson-layout";
import { checkQuizAnswerAction, submitQuizAction } from "@/app/courses/[slug]/quizzes/[quizId]/actions";
import { LockIcon } from "@/components/ui/icons";
import { AskInstructorContent, showAskInstructor } from "@/components/lesson-viewer/ask-instructor";
import { getSiteFeatures } from "@/lib/site-features";
import { canAccessWholeCourse } from "@/lib/course-access";
import { loginHref } from "@/lib/next-path";
import { curriculumItemMetadata, getCatalogCourse, notFoundUnlessUuid } from "@/lib/curriculum-metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}): Promise<Metadata> {
  const { slug, quizId } = await params;
  return curriculumItemMetadata(slug, "quiz", quizId);
}

export default async function QuizPage({
  params,
}: {
  params: Promise<{ slug: string; quizId: string }>;
}) {
  const { slug, quizId } = await params;
  notFoundUnlessUuid(quizId);

  const course = await getCatalogCourse(slug);

  let quiz: QuizPublic | null = null;
  let requiresEnrollment = false;
  try {
    quiz = await apiFetch<QuizPublic>(`/api/quizzes/${quizId}/content?course_id=${course.id}`);
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    if (err.status === 401) {
      redirect(loginHref(`/courses/${slug}/quizzes/${quizId}`));
    }
    if (err.status === 403) {
      requiresEnrollment = true;
    } else {
      throw err;
    }
  }

  const [session, wholeCourseUnlocked, siteFeatures] = await Promise.all([
    getOptionalSession(),
    canAccessWholeCourse(course),
    getSiteFeatures(),
  ]);
  const role = session?.role ?? null;
  let myAttempts: QuizAttempt[] = [];
  if (quiz) {
    if (session) {
      myAttempts = await apiFetch<QuizAttempt[]>(`/api/quizzes/${quizId}/attempts`);
    }
  }

  const currentSection = course.sections.find((s) => s.quizzes.some((q) => q.id === quizId));
  const quizMeta = currentSection?.quizzes.find((q) => q.id === quizId);

  const curriculum = flattenCurriculum(course.sections, course.labs);
  const currentIndex = curriculum.findIndex((item) => item.kind === "quiz" && item.id === quizId);
  const prevItem = currentIndex > 0 ? curriculum[currentIndex - 1] : null;
  const nextItem = currentIndex >= 0 && currentIndex < curriculum.length - 1 ? curriculum[currentIndex + 1] : null;

  const meta = [
    "Quiz",
    quizMeta ? `${quizMeta.question_count} question${quizMeta.question_count === 1 ? "" : "s"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <StudyBar
        slug={slug}
        course={course}
        current={{ kind: "quiz", id: quizId }}
        role={role}
        askInstructor={
          showAskInstructor(siteFeatures.live_training_enabled, role) ? <AskInstructorContent course={course} /> : null
        }
      />
      <main className="flex flex-1 flex-col bg-background">
        <LessonLayout
          sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentQuizId={quizId} unlocked={wholeCourseUnlocked} footer={<InstructorCard settings={await getHomepageSettings()} variant="compact" placement="lesson" />} />}
          rail={<LessonRail slug={slug} sections={course.sections} labs={course.labs} currentQuizId={quizId} unlocked={wholeCourseUnlocked} />}
        >
          <>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-bold text-foreground">{quizMeta?.title ?? "Quiz"}</h1>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
                {meta}
                {quizMeta?.is_preview && (
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success">
                    Free preview
                  </span>
                )}
              </p>
              {quizMeta?.description && <p className="mt-1 max-w-[42rem] text-sm text-muted">{quizMeta.description}</p>}
            </div>

            {requiresEnrollment || !quiz ? (
              <div className="flex flex-col items-center gap-3 rounded-[14px] border border-dashed border-border bg-surface px-4 py-16 text-center">
                <LockIcon className="h-8 w-8 text-muted" />
                <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                <p className="max-w-sm text-sm text-muted">This quiz is only available to students enrolled in {course.title}.</p>
                <Link
                  href={`/courses/${slug}#enroll`}
                  className="mt-1 inline-flex min-h-11 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent-hover"
                >
                  Enroll to unlock
                </Link>
              </div>
            ) : (
              <QuizPlayer
                quiz={quiz}
                initialAttempts={myAttempts}
                estimatedSeconds={quizMeta?.duration_seconds ?? null}
                onSubmit={submitQuizAction.bind(null, quizId, course.id)}
                onCheck={checkQuizAnswerAction.bind(null, quizId, course.id)}
              />
            )}

            <ItemNav slug={slug} prev={prevItem} next={nextItem} keyboard={false} />
          </>
        </LessonLayout>
      </main>
    </>
  );
}
