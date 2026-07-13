import { requireRole } from "@/lib/dal";
import { createLearningPathAction } from "@/app/admin/learning-paths/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewLearningPathPage() {
  await requireRole("ADMIN");

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createLearningPathAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Learning Path</h1>
        <input
          name="title"
          type="text"
          placeholder="Learning path title"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="mb-1 text-muted">Kind</legend>
          <label className="flex items-center gap-2">
            <input type="radio" name="kind" value="TECHNOLOGY" defaultChecked />
            Technology (e.g. &ldquo;Cloud&rdquo;)
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="kind" value="CAREER_TRACK" />
            Career Track (e.g. &ldquo;Cloud Administrator&rdquo;)
          </label>
        </fieldset>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
