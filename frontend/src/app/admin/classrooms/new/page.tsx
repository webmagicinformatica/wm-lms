import { requireRole } from "@/lib/dal";
import { createClassroomAction } from "@/app/admin/classrooms/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewClassroomPage() {
  await requireRole("ADMIN");

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createClassroomAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Classroom</h1>
        <input
          name="title"
          type="text"
          placeholder="Classroom title (e.g. AWS Training)"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <label className="flex flex-col gap-1 text-sm">
          Price
          <input
            name="price"
            type="number"
            step="0.01"
            defaultValue="0"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
