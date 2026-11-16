import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { QuizAttempt, QuizPublic } from "@/lib/types";
import { flattenCurriculum } from "@/lib/curriculum";
import { LessonRail, LessonSidebar } from "@/components/lesson-viewer/lesson-sidebar";
import { QuizPlayer } from "@/components/lesson-viewer/quiz-player";
import { ItemNav, StudyBar } from "@/components/lesson-viewer/study-bar";
import { LessonLayout } from "@/components/lesson-viewer/lesson-layout";
import { checkQuizAnswerAction, submitQuizAction } from "@/app/courses/[slug]/quizzes/[quizId]/actions";
import { LockIcon, QuizIcon } from "@/components/ui/icons";
import { canAccessWholeCourse } from "@/lib/course-access";
import { loginHref } from "@/lib/next-path";
import { curriculumItemMetadata, getCatalogCourse } from "@/lib/curriculum-metadata";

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

  const session = await getOptionalSession();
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

  const isLearner = session?.role === "STUDENT" || session?.role === "ADMIN";

  return (
    <>
      <StudyBar slug={slug} course={course} showProgress={isLearner} isStudent={session?.role === "STUDENT"} signedIn={session !== null} />
      <main className="flex-1 bg-background">
        <div className="w-full px-4 py-4 sm:py-6 lg:px-6">
          <LessonLayout
            sidebar={<LessonSidebar slug={slug} sections={course.sections} labs={course.labs} currentQuizId={quizId} unlocked={await canAccessWholeCourse(course)} />}
            rail={<LessonRail slug={slug} sections={course.sections} labs={course.labs} currentQuizId={quizId} unlocked={await canAccessWholeCourse(course)} />}
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {currentSection && (
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 font-medium text-accent">{currentSection.title}</span>
                )}
                {quizMeta && (
                  <span className="flex items-center gap-1 text-muted">
                    <QuizIcon className="h-3.5 w-3.5" />
                    {quizMeta.question_count} question{quizMeta.question_count === 1 ? "" : "s"}
                  </span>
                )}
                {quizMeta?.is_preview && (
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-600">Free preview</span>
                )}
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{quizMeta?.title ?? "Quiz"}</h1>
              {quizMeta?.description && <p className="text-sm text-muted">{quizMeta.description}</p>}
            </div>

            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
              {requiresEnrollment || !quiz ? (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-background py-16 text-center">
                  <LockIcon className="h-8 w-8 text-muted" />
                  <h2 className="text-base font-semibold text-foreground">Enrollment required</h2>
                  <p className="max-w-sm text-sm text-muted">This quiz is only available to students enrolled in {course.title}.</p>
                  <Link
                    href={`/courses/${slug}#enroll`}
                    className="mt-1 rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-foreground transition-colors hover:bg-accent-hover"
                  >
                    Enroll to unlock
                  </Link>
                </div>
              ) : (
                <QuizPlayer
                  quiz={quiz}
                  initialAttempts={myAttempts}
                  onSubmit={submitQuizAction.bind(null, quizId, course.id)}
                  onCheck={checkQuizAnswerAction.bind(null, quizId, course.id)}
                />
              )}
            </div>

            <ItemNav slug={slug} prev={prevItem} next={nextItem} keyboard={false} />
          </LessonLayout>
        </div>
      </main>
    </>
  );
}
