"use server";

import { apiFetch } from "@/lib/api-client";
import { QuizQuestionResult, QuizSubmitAnswer, QuizSubmitResult } from "@/lib/types";

/**
 * Called directly from the QuizPlayer client component (not bound to a
 * <form action>) so the result can update in-place client state (score,
 * per-question feedback) instead of a page navigation -- grading always
 * happens server-side against app/routes/catalog.py's submit_quiz, which
 * re-checks enrollment/preview access independently of how the student
 * reached this page.
 */
export async function submitQuizAction(
  quizId: string,
  courseId: string,
  answers: QuizSubmitAnswer[],
  isPractice: boolean,
): Promise<QuizSubmitResult> {
  return apiFetch<QuizSubmitResult>(`/api/quizzes/${quizId}/submit?course_id=${courseId}`, {
    method: "POST",
    body: JSON.stringify({ answers, is_practice: isPractice }),
  });
}

/**
 * Practice mode's "reveal instantly" toggle -- grades one question on demand
 * against app/routes/catalog.py's check_quiz_answer, without waiting for the
 * whole quiz to be submitted. Nothing is persisted server-side for this call.
 */
export async function checkQuizAnswerAction(
  quizId: string,
  courseId: string,
  questionId: string,
  answer: QuizSubmitAnswer["answer"],
): Promise<QuizQuestionResult> {
  return apiFetch<QuizQuestionResult>(
    `/api/quizzes/${quizId}/questions/${questionId}/check?course_id=${courseId}`,
    { method: "POST", body: JSON.stringify({ answer }) },
  );
}
