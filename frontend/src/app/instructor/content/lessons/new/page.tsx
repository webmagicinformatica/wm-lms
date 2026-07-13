import { requireRole } from "@/lib/dal";
import { createLibraryLessonAction } from "@/app/instructor/content/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewLibraryLessonPage() {
  await requireRole("ADMIN", "INSTRUCTOR");

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createLibraryLessonAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Lesson</h1>
        <input
          name="title"
          type="text"
          placeholder="Lesson title"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <p className="text-xs text-muted">
          Add video/text content and preview settings after creating.
        </p>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
