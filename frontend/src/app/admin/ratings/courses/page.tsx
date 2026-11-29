import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { parsePageParams } from "@/lib/admin-list-params";
import type { AdminCourseReviewPage, CourseReviewStatus } from "@/lib/course-reviews";
import { AdminListFooter } from "@/components/admin/list-footer";
import { AdminPageTabs, RATINGS_TABS } from "@/components/admin/admin-page-tabs";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { StarIcon } from "@/components/ui/icons";

import { deleteCourseReviewAction, moderateCourseReviewAction } from "./actions";

const BASE = "/admin/ratings/courses";

// "ALL" (not an empty value) so the pagination links keep the filter.
const STATUS_FILTERS: { value: "ALL" | CourseReviewStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "HIDDEN", label: "Hidden" },
  { value: "ALL", label: "All" },
];

const STATUS_CHIP: Record<CourseReviewStatus, { label: string; className: string }> = {
  PENDING: { label: "Pending", className: "bg-amber-500/10 text-amber-700 dark:text-amber-400" },
  APPROVED: { label: "Approved", className: "bg-success/10 text-success" },
  HIDDEN: { label: "Hidden", className: "bg-foreground/10 text-muted" },
};

function Stars({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5 text-amber-500" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} className={`h-4 w-4 ${n <= value ? "" : "opacity-20"}`} />
      ))}
    </span>
  );
}

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const btn =
  "inline-flex min-h-9 items-center justify-center rounded-md px-3 text-xs font-semibold transition-colors disabled:opacity-50";

export default async function AdminCourseReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string; status?: string; success?: string; error?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { page, pageSize } = parsePageParams(params);
  // Pending is the default view: that's the queue.
  const status = STATUS_FILTERS.find((f) => f.value === params.status)?.value ?? "PENDING";

  const query = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
  if (status !== "ALL") query.set("status", status);
  const data = await apiFetch<AdminCourseReviewPage>(`/api/admin/course-reviews?${query}`);
  const returnTo = `${BASE}?${new URLSearchParams({ status, page: String(page), page_size: String(pageSize) })}`;

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-4 p-4 sm:p-8">
      <AdminPageTabs tabs={RATINGS_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Course reviews</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Learners who finish every lesson of a course are asked for a 1–5 star rating and a short review. Approved
          reviews and their average show on that course&apos;s page, with the learner&apos;s first name and last
          initial. A learner who edits an approved review sends it back here.
        </p>
      </div>

      {params.error && (
        <div role="alert" className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {params.error}
        </div>
      )}
      {params.success && (
        <div role="status" className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">
          {params.success}
        </div>
      )}

      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => {
          const active = f.value === status;
          return (
            <Link
              key={f.label}
              href={`${BASE}?status=${f.value}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                active ? "border-accent bg-accent/10 text-foreground" : "border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {f.label}
              {f.value === "PENDING" && data.pending_count > 0 && (
                <span className="rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground">
                  {data.pending_count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {data.items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted">
          {status === "PENDING" ? "No reviews waiting for approval." : "No course reviews here yet."}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.items.map((r) => {
            const chip = STATUS_CHIP[r.status];
            return (
              <li key={r.id} className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={r.rating} />
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${chip.className}`}>{chip.label}</span>
                  </div>
                  <span className="text-xs text-muted">{formatWhen(r.updated_at)}</span>
                </div>
                <p className="whitespace-pre-line text-sm text-foreground [overflow-wrap:anywhere]">
                  {r.review ? `“${r.review}”` : <span className="text-muted">(stars only, no written review)</span>}
                </p>
                <div className="flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 text-xs text-muted">
                    <Link href={`/courses/${r.course_slug}#reviews`} className="font-medium text-foreground hover:underline">
                      {r.course_title}
                    </Link>
                    <span> · {r.user_name}</span>
                    <span className="break-all"> · {r.user_email}</span>
                    <span> · shown publicly as <span className="font-medium text-foreground">{r.public_author}</span></span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.status !== "APPROVED" && (
                      <form action={moderateCourseReviewAction.bind(null, r.id, "APPROVED", returnTo)}>
                        <SubmitButton className={`${btn} bg-accent text-accent-foreground hover:bg-accent-hover`}>
                          Approve
                        </SubmitButton>
                      </form>
                    )}
                    {r.status !== "HIDDEN" && (
                      <form action={moderateCourseReviewAction.bind(null, r.id, "HIDDEN", returnTo)}>
                        <SubmitButton className={`${btn} border border-border text-foreground hover:bg-background`}>
                          Hide
                        </SubmitButton>
                      </form>
                    )}
                    <form action={deleteCourseReviewAction.bind(null, r.id, returnTo)}>
                      <ConfirmSubmitButton
                        className={`${btn} text-danger hover:bg-danger/10`}
                        title={`Delete ${r.user_name}'s review?`}
                        message="Use Hide to keep it on record instead. A deleted review can't be restored; the learner can write a new one."
                        confirmLabel="Delete"
                        pendingLabel="Deleting..."
                      >
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AdminListFooter
        page={page}
        pageSize={pageSize}
        total={data.total}
        basePath={BASE}
        searchParams={{ status }}
      />
    </main>
  );
}
