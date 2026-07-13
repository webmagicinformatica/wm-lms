import { requireRole } from "@/lib/dal";
import { createLibraryQuizAction } from "@/app/instructor/content/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewLibraryQuizPage() {
  await requireRole("ADMIN", "INSTRUCTOR");

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createLibraryQuizAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Quiz</h1>
        <input
          name="title"
          type="text"
          placeholder="Quiz title"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <p className="text-xs text-muted">Add questions after creating.</p>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
