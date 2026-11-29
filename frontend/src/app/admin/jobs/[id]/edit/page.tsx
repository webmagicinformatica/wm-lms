import { requireRole } from "@/lib/dal";
import { JobAssessmentPanel } from "@/components/admin/job-assessment-panel";
import { apiFetch } from "@/lib/api-client";
import { Category, Job } from "@/lib/types";
import { JobMetaForm } from "@/components/admin/job-meta-form";
import { LiveLink } from "@/components/admin/live-link";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import {
  deleteJobAction,
  publishJobAction,
  updateJobAction,
} from "@/app/admin/jobs/actions";

export default async function EditJobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { id } = await params;
  const { error } = await searchParams;

  const [job, categories, assessment] = await Promise.all([
    apiFetch<Job>(`/api/admin/jobs/${id}`),
    apiFetch<Category[]>("/api/catalog/categories"),
    apiFetch<Parameters<typeof JobAssessmentPanel>[0]["assessment"]>(`/api/admin/jobs/${id}/assessment`).catch(() => ({
      status: "none" as const,
    })),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 p-8">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold">{job.title}</h1>
        {job.status === "PUBLISHED" && <LiveLink href={`/jobs/${job.slug}`} />}
      </div>
      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}
      <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              job.status === "PUBLISHED"
                ? "bg-success/10 text-success"
                : "bg-background text-muted"
            }`}
          >
            {job.status}
          </span>
          {job.status === "DRAFT" ? (
            <form action={publishJobAction.bind(null, job.id, "PUBLISHED")}>
              <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
                Publish
              </SubmitButton>
            </form>
          ) : (
            <form action={publishJobAction.bind(null, job.id, "DRAFT")}>
              <SubmitButton className="rounded-md border border-border px-3 py-1 text-sm hover:bg-background">
                Unpublish
              </SubmitButton>
            </form>
          )}
          <form action={deleteJobAction.bind(null, job.id)} className="ml-auto">
            <ConfirmSubmitButton
              className="rounded border border-danger/40 px-3 py-1 text-sm text-danger"
              title={`Delete "${job.title}"?`}
              message="This cannot be undone."
            >
              Delete
            </ConfirmSubmitButton>
          </form>
        </div>

        <JobMetaForm job={job} categories={categories} action={updateJobAction.bind(null, job.id)} />
      </section>
      <JobAssessmentPanel jobId={job.id} assessment={assessment} />
    </main>
  );
}
