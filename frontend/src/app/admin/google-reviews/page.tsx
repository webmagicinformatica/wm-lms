import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { GoogleReviewsStatus, AdminGoogleReview, Paginated } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { AdminPageTabs, INTEGRATIONS_TABS } from "@/components/admin/admin-page-tabs";
import { syncGoogleReviewsAction, addManualReviewAction, deleteReviewAction } from "./actions";

const RATINGS = [5, 4, 3, 2, 1];

export default async function AdminGoogleReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; success?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { error, success } = params;
  const { page, pageSize } = parsePageParams(params);

  const [status, { items: reviews, total }] = await Promise.all([
    apiFetch<GoogleReviewsStatus>("/api/admin/reviews/status"),
    apiFetch<Paginated<AdminGoogleReview>>(`/api/admin/reviews?page=${page}&page_size=${pageSize}`),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={INTEGRATIONS_TABS} />

      <div>
        <h1 className="text-xl font-semibold">Google Reviews</h1>
        <p className="text-sm text-muted">
          Pulls the business&apos;s top reviews from the Google Places API and shows them in the review
          carousel across the site. Google only ever returns its ~5 most relevant reviews for a place,
          so this is a small live sample rather than the full review history. There is no automatic
          background sync — use &quot;Sync Now&quot; below whenever you want to refresh it. You can also
          add testimonials collected outside Google by hand; those aren&apos;t touched by syncing.
        </p>
      </div>

      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}
      {success && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          {success}
        </div>
      )}

      <section className="flex max-w-3xl flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        {!status.configured ? (
          <p className="text-sm text-muted">
            Not configured yet. Set <code>GOOGLE_PLACES_API_KEY</code> (and optionally{" "}
            <code>GOOGLE_PLACE_ID</code>) in the backend environment to enable syncing from Google. You
            can still add reviews manually below.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-6 text-sm">
              <div className="flex flex-col gap-1">
                <span className="text-muted">Place ID</span>
                <span className="font-mono text-xs">{status.place_id ?? "not resolved yet"}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-muted">Reviews stored</span>
                <span className="font-medium">{status.review_count}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-muted">Last synced</span>
                <span className="font-medium">
                  {status.last_synced_at ? new Date(status.last_synced_at).toLocaleString() : "never"}
                </span>
              </div>
            </div>

            {status.profile_url && (
              <a
                href={status.profile_url}
                target="_blank"
                rel="noopener noreferrer"
                className="self-start text-sm text-accent underline"
              >
                View on Google Maps
              </a>
            )}

            <form action={syncGoogleReviewsAction} className="border-t border-border pt-4">
              <SubmitButton
                className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
                pendingLabel="Syncing..."
              >
                Sync Now
              </SubmitButton>
            </form>
          </>
        )}
      </section>

      <section className="flex max-w-3xl flex-col gap-4 rounded-lg border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Add a Review Manually</h2>
        <form action={addManualReviewAction} className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-1 flex-col gap-1 text-sm">
              Name
              <input
                name="author_name"
                required
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
                placeholder="Reviewer name"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Rating
              <select
                name="rating"
                defaultValue="5"
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
              >
                {RATINGS.map((r) => (
                  <option key={r} value={r}>
                    {r} stars
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="flex flex-1 flex-col gap-1 text-sm">
              Designation (optional)
              <input
                name="author_title"
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
                placeholder="e.g. DevOps Engineer"
              />
            </label>
            <label className="flex flex-1 flex-col gap-1 text-sm">
              Company (optional)
              <input
                name="author_company"
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
                placeholder="e.g. Acme Corp"
              />
            </label>
          </div>
          <label className="flex flex-col gap-1 text-sm">
            Review text
            <textarea
              name="text"
              rows={3}
              className="rounded-md border border-border bg-surface px-3 py-2 text-sm"
              placeholder="What they said"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Posted (optional label)
            <input
              name="relative_time_description"
              className="w-48 rounded-md border border-border bg-surface px-3 py-2 text-sm"
              placeholder="e.g. 2 weeks ago"
            />
          </label>
          <SubmitButton
            className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
            pendingLabel="Adding..."
          >
            Add Review
          </SubmitButton>
        </form>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Current Reviews ({total})</h2>

        {reviews.length === 0 ? (
          <p className="text-sm text-muted">No reviews yet.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{review.author_name ?? "Anonymous"}</span>
                    {(review.author_title || review.author_company) && (
                      <span className="text-xs text-muted">
                        {[review.author_title, review.author_company].filter(Boolean).join(" · ")}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        review.source === "manual"
                          ? "bg-accent/10 text-accent"
                          : "bg-green-500/10 text-green-700 dark:text-green-400"
                      }`}
                    >
                      {review.source === "manual" ? "Manual" : "Google"}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted">
                      {"★".repeat(Math.round(review.rating ?? 0))} ({review.rating ?? "—"})
                    </span>
                    <form action={deleteReviewAction}>
                      <input type="hidden" name="id" value={review.id} />
                      <ConfirmSubmitButton
                        className="text-xs text-red-700 hover:underline dark:text-red-400"
                        title={`Delete review by ${review.author_name ?? "Anonymous"}?`}
                        message="This cannot be undone."
                      >
                        Delete
                      </ConfirmSubmitButton>
                    </form>
                  </div>
                </div>
                {review.text && <p className="text-sm text-muted">{review.text}</p>}
                {review.relative_time_description && (
                  <span className="text-xs text-muted">{review.relative_time_description}</span>
                )}
              </div>
            ))}
          </div>
        )}
        <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/google-reviews" />
      </section>
    </main>
  );
}
