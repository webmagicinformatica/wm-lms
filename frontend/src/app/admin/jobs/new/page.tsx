import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Category } from "@/lib/types";
import { createJobAction } from "@/app/admin/jobs/actions";
import { JobMetaForm } from "@/components/admin/job-meta-form";

export default async function NewJobPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;
  const categories = await apiFetch<Category[]>("/api/catalog/categories");

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 p-8">
      <h1 className="text-xl font-semibold">New Job</h1>
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}
      <JobMetaForm categories={categories} action={createJobAction} submitLabel="Create" />
    </main>
  );
}
