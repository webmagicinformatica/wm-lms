import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { QuizDetail } from "@/lib/types";
import {
  addQuizQuestionAction,
  addQuizResourceAction,
  deleteLibraryQuizAction,
} from "@/app/instructor/content/actions";
import { QuizDetailsForm, ResourceAddForm } from "@/components/course-editor/content-item-forms";
import { QuizQuestionForm } from "@/components/course-editor/quiz-question-form";
import { QuizQuestionList } from "@/components/course-editor/quiz-question-list";
import { QuizResourceList } from "@/components/course-editor/quiz-resource-list";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { EditorTabs } from "@/components/admin/editor-tabs";

export default async function EditLibraryQuizPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN", "INSTRUCTOR");
  const { id } = await params;
  const { error } = await searchParams;
  const quiz = await apiFetch<QuizDetail>(`/api/content/quizzes/${id}`);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <Link href="/instructor/content" className="text-sm text-muted hover:underline">
        ← Back to Content Library
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">{quiz.title}</h1>
        <p className="text-sm text-muted">{quiz.questions.length} question(s)</p>
      </div>
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">{error}</div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <div className="flex flex-col gap-4">
                <QuizDetailsForm quiz={quiz} />

                <form action={deleteLibraryQuizAction.bind(null, quiz.id)}>
                  <ConfirmSubmitButton
                    title="Delete this quiz?"
                    message="This permanently deletes the quiz and its questions from your content library. This can't be undone."
                    confirmLabel="Delete quiz"
                  >
                    Delete quiz
                  </ConfirmSubmitButton>
                </form>
              </div>
            ),
          },
          {
            id: "questions",
            label: "Questions",
            count: quiz.questions.length,
            content: (
              <section className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
                <QuizQuestionList quizId={quiz.id} questions={quiz.questions} />
                <QuizQuestionForm
                  key={quiz.questions.length}
                  action={addQuizQuestionAction.bind(null, quiz.id)}
                  nextOrder={quiz.questions.length}
                />
              </section>
            ),
          },
          {
            id: "resources",
            label: "Resources",
            count: quiz.resources.length,
            content: (
              <section className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4">
                <p className="text-sm text-muted">
                  Reference docs or external links students can access alongside this quiz.
                </p>
                <QuizResourceList quizId={quiz.id} resources={quiz.resources} />
                <ResourceAddForm action={addQuizResourceAction.bind(null, quiz.id)} urlInputId="quiz-resource-url" />
              </section>
            ),
          },
        ]}
      />
    </main>
  );
}
