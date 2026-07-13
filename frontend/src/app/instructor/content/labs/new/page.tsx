import { requireRole } from "@/lib/dal";
import { createLibraryLabAction } from "@/app/instructor/content/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewLibraryLabPage() {
  await requireRole("ADMIN", "INSTRUCTOR");

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createLibraryLabAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Lab</h1>
        <input
          name="title"
          type="text"
          placeholder="Lab title"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <label className="flex flex-col gap-1 text-sm">
          Type
          <select name="type" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="FILE">Downloadable file</option>
            <option value="EXTERNAL_LINK">External link</option>
          </select>
        </label>
        <p className="text-xs text-muted">Add description and the file/link URL after creating.</p>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
