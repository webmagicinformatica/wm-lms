import { requireRole } from "@/lib/dal";
import { createCertificationAction } from "@/app/admin/certifications/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function NewCertificationPage() {
  await requireRole("ADMIN");

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={createCertificationAction} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-xl font-semibold">New Certification</h1>
        <input
          name="title"
          type="text"
          placeholder="Certification title"
          required
          className="rounded-md border border-border bg-surface px-3 py-2"
        />
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Create
        </SubmitButton>
      </form>
    </main>
  );
}
