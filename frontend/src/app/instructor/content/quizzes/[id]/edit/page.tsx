import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { QuizDetail } from "@/lib/types";
import {
  addQuizQuestionAction,
  addQuizResourceAction,
  deleteLibraryQuizAction,
  updateLibraryQuizAction,
} from "@/app/instructor/content/actions";
import { QuizQuestionForm } from "@/components/course-editor/quiz-question-form";
import { QuizQuestionList } from "@/components/course-editor/quiz-question-list";
import { QuizResourceList } from "@/components/course-editor/quiz-resource-list";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { EditorTabs } from "@/components/admin/editor-tabs";

const fieldClass = "rounded-md border border-border bg-surface px-3 py-2";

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
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}

      <EditorTabs
        tabs={[
          {
            id: "details",
            label: "Details",
            content: (
              <div className="flex flex-col gap-4">
                <form
                  action={updateLibraryQuizAction.bind(null, quiz.id)}
                  className="flex flex-col gap-3 rounded-md border border-border bg-surface p-4"
                >
                  <label className="flex flex-col gap-1 text-sm">
                    Title
                    <input name="title" defaultValue={quiz.title} required className={fieldClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">Description (optional)</span>
                    <textarea name="description" defaultValue={quiz.description ?? ""} rows={2} className={fieldClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-xs text-muted">Duration (minutes) — feeds into the course&apos;s total duration</span>
                    <input
                      name="duration_minutes"
                      type="number"
                      min={0}
                      step="1"
                      defaultValue={quiz.duration_seconds ? Math.round(quiz.duration_seconds / 60) : ""}
                      placeholder="e.g. 10"
                      className={fieldClass}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="is_preview" defaultChecked={quiz.is_preview} /> Free preview
                  </label>
                  <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                    Save
                  </SubmitButton>
                </form>

                <form action={deleteLibraryQuizAction.bind(null, quiz.id)}>
                  <SubmitButton className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-600">
                    Delete quiz
                  </SubmitButton>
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

                <form
                  action={addQuizResourceAction.bind(null, quiz.id)}
                  className="flex flex-col gap-3 rounded-md border border-dashed border-border p-3"
                >
                  <label className="flex flex-col gap-1 text-sm">
                    Title
                    <input name="title" required className={fieldClass} placeholder="e.g. Cheat sheet" />
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    Type
                    <select name="type" defaultValue="EXTERNAL_LINK" className={fieldClass}>
                      <option value="EXTERNAL_LINK">External link</option>
                      <option value="FILE">Reference doc</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-sm">
                    URL
                    <input id="quiz-resource-url" name="url" required className={fieldClass} placeholder="https://..." />
                  </label>
                  <FileUploadField targetInputId="quiz-resource-url" kind="LESSON_RESOURCE" />
                  <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
                    Add resource
                  </SubmitButton>
                </form>
              </section>
            ),
          },
        ]}
      />
    </main>
  );
}
