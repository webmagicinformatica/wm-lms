import { requireRole } from "@/lib/dal";
import { createLearningPathAction } from "@/app/admin/learning-paths/actions";
import { NewWithAiLayout } from "@/components/admin/path-ai/new-page-layout";
import { loadProposals, pathAiEnabled } from "@/components/admin/path-ai/server";
import { SubmitButton } from "@/components/ui/submit-button";

function BlankFields() {
  return (
    <>
      <input
        name="title"
        type="text"
        placeholder="Learning path title"
        aria-label="Learning path title"
        required
        className="min-h-10 rounded-md border border-border bg-surface px-3 py-2"
      />
      <fieldset className="flex flex-col gap-2 text-sm">
        <legend className="mb-1 text-muted">Kind</legend>
        <label className="flex min-h-8 items-center gap-2">
          <input type="radio" name="kind" value="TECHNOLOGY" defaultChecked />
          Technology (e.g. &ldquo;Cloud&rdquo;)
        </label>
        <label className="flex min-h-8 items-center gap-2">
          <input type="radio" name="kind" value="CAREER_TRACK" />
          Career Track (e.g. &ldquo;Cloud Administrator&rdquo;)
        </label>
      </fieldset>
    </>
  );
}

export default async function NewLearningPathPage() {
  await requireRole("ADMIN");

  if (await pathAiEnabled()) {
    return (
      <NewWithAiLayout kind="path" drafts={(await loadProposals("path", undefined, "build")) ?? []}>
        <form action={createLearningPathAction} className="flex flex-col gap-4">
          <BlankFields />
          <SubmitButton className="min-h-10 rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-background">
            Create blank
          </SubmitButton>
        </form>
      </NewWithAiLayout>
    );
  }

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createLearningPathAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Learning Path</h1>
        <BlankFields />
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
