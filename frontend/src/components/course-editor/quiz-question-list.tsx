"use client";

import { deleteQuizQuestionAction, reorderQuizQuestionsAction } from "@/app/instructor/content/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { ChevronDownIcon, ChevronUpIcon, TrashIcon } from "@/components/ui/icons";
import { McqData, MatchData, QuizQuestion, TrueFalseData } from "@/lib/types";

const iconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-background";
const dangerIconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400";

const TYPE_LABELS: Record<QuizQuestion["type"], string> = {
  MCQ: "Multiple choice",
  TRUE_FALSE: "True / False",
  MATCH: "Match",
  FILL_BLANK: "Fill in the blank",
};

function AnswerSummary({ question }: { question: QuizQuestion }) {
  if (question.type === "MCQ" || question.type === "FILL_BLANK") {
    const data = question.data as McqData;
    return <span className="text-muted">Correct: {data.options[data.correct_index]}</span>;
  }
  if (question.type === "TRUE_FALSE") {
    const data = question.data as TrueFalseData;
    return <span className="text-muted">Correct: {data.correct ? "True" : "False"}</span>;
  }
  const data = question.data as MatchData;
  return (
    <span className="text-muted">{data.pairs.map((p) => `${p.left} → ${p.right}`).join(", ")}</span>
  );
}

export function QuizQuestionList({
  quizId,
  questions,
  returnTo,
}: {
  quizId: string;
  questions: QuizQuestion[];
  /** Course-editor URL to come back to after a change (see ReturnToInput). */
  returnTo?: string;
}) {
  const back = returnTo ? <input type="hidden" name="return_to" value={returnTo} /> : null;
  if (questions.length === 0) {
    return <p className="text-sm text-muted">No questions added yet.</p>;
  }

  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
      {questions.map((question, index) => (
        <li key={question.id} className="flex flex-col gap-1 px-3 py-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                {TYPE_LABELS[question.type]}
              </span>
              <span className="min-w-0 truncate">{question.prompt}</span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <form action={reorderQuizQuestionsAction.bind(null, quizId, questions, question.id, "up")}>
                {back}
                <SubmitButton disabled={index === 0} pendingLabel="…" ariaLabel="Move up" className={iconBtn}>
                  <ChevronUpIcon />
                </SubmitButton>
              </form>
              <form action={reorderQuizQuestionsAction.bind(null, quizId, questions, question.id, "down")}>
                {back}
                <SubmitButton
                  disabled={index === questions.length - 1}
                  pendingLabel="…"
                  ariaLabel="Move down"
                  className={iconBtn}
                >
                  <ChevronDownIcon />
                </SubmitButton>
              </form>
              <form action={deleteQuizQuestionAction.bind(null, quizId, question.id)}>
                {back}
                <ConfirmSubmitButton
                  ariaLabel={`Delete question ${index + 1}`}
                  title={`Delete question ${index + 1}?`}
                  message="The question and its answer options are removed. This cannot be undone."
                  pendingLabel="…"
                  className={dangerIconBtn}
                >
                  <TrashIcon />
                </ConfirmSubmitButton>
              </form>
            </div>
          </div>
          <p className="pl-1 text-xs">
            <AnswerSummary question={question} />
          </p>
          {question.explanation && (
            <p className="pl-1 text-xs italic text-muted">Explanation: {question.explanation}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
