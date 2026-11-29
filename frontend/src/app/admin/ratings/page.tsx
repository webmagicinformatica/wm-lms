import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { AdminPageTabs, RATINGS_TABS } from "@/components/admin/admin-page-tabs";

import { deleteRatingAction } from "./actions";

type Review = {
  id: string;
  rating: number;
  feedback: string | null;
  created_at: string;
  updated_at: string;
  lesson_id: string;
  lesson_title: string;
  course_id: string | null;
  course_title: string | null;
  course_slug: string | null;
  user_id: string;
  user_name: string;
  user_email: string;
};

type ReviewPage = {
  items: Review[];
  total: number;
  page: number;
  page_size: number;
  courses: {
    course_id: string;
    course_title: string;
    average: number;
    count: number;
  }[];
};

function Stars({ value }: { value: number }) {
  return (
    <span
      aria-label={`${value} out of 5 stars`}
      className="whitespace-nowrap tracking-wider"
    >
      <span className="text-accent">{"★".repeat(value)}</span>
      <span className="text-border">{"★".repeat(5 - value)}</span>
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

export default async function AdminRatingsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    page_size?: string;
    course?: string;
    stars?: string;
    success?: string;
    error?: string;
  }>;
}) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const { page, pageSize } = parsePageParams(params);
  const course = params.course ?? "";
  const stars = ["1", "2", "3", "4", "5"].includes(params.stars ?? "")
    ? params.stars!
    : "";

  const filters = new URLSearchParams();
  if (course) filters.set("course_id", course);
  if (stars) filters.set("stars", stars);
  const data = await apiFetch<ReviewPage>(
    `/api/admin/ratings?page=${page}&page_size=${pageSize}${filters.size ? `&${filters}` : ""}`,
  );

  const returnTo = `/admin/ratings?${new URLSearchParams({ ...(course && { course }), ...(stars && { stars }), page: String(page), page_size: String(pageSize) })}`;

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-4 sm:p-8">
      <AdminPageTabs tabs={RATINGS_TABS} />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Ratings &amp; Reviews</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Every lesson rating with the student&apos;s written review, newest
            first. The stars on course cards are the average of these. New
            reviews are also in your daily report email. Whole-course reviews
            from learners who finished a course are under{" "}
            <Link href="/admin/ratings/courses" className="text-accent hover:underline">
              Course reviews
            </Link>
            .
          </p>
        </div>
        {data.total > 0 && (
          <a
            href={`/admin/ratings/export${filters.size ? `?${filters}` : ""}`}
            download
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            Download CSV
          </a>
        )}
      </div>

      {params.error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {params.error}
        </div>
      )}
      {params.success && (
        <div className="rounded border border-success/40 bg-success/10 p-3 text-sm text-success">
          {params.success}
        </div>
      )}

      {data.courses.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.courses.map((c) => (
            <Link
              key={c.course_id}
              href={`/admin/ratings?course=${c.course_id}`}
              className={`rounded-full border px-3 py-1 text-xs hover:bg-surface ${course === c.course_id ? "border-accent bg-accent/10" : "border-border bg-surface"}`}
            >
              {c.course_title}: <strong>{c.average.toFixed(1)} ★</strong> ·{" "}
              {c.count} rating{c.count === 1 ? "" : "s"}
            </Link>
          ))}
        </div>
      )}

      <form className="flex flex-wrap items-end gap-3 text-sm" method="get">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted">Course</span>
          <select
            name="course"
            defaultValue={course}
            className="rounded-md border border-border bg-background px-3 py-2"
          >
            <option value="">All courses</option>
            {data.courses.map((c) => (
              <option key={c.course_id} value={c.course_id}>
                {c.course_title}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted">Stars</span>
          <select
            name="stars"
            defaultValue={stars}
            className="rounded-md border border-border bg-background px-3 py-2"
          >
            <option value="">Any</option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} star{n === 1 ? "" : "s"}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-md border border-border px-4 py-2 hover:bg-surface"
        >
          Filter
        </button>
        {(course || stars) && (
          <Link
            href="/admin/ratings"
            className="py-2 text-xs text-muted hover:text-foreground"
          >
            Clear
          </Link>
        )}
      </form>

      {data.items.length === 0 ? (
        <p className="text-sm text-muted">
          {course || stars
            ? "No ratings match these filters."
            : "No ratings yet."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface">
              <tr className="border-b border-border">
                <th className="px-3 py-2 font-semibold">Stars</th>
                <th className="px-3 py-2 font-semibold">Review</th>
                <th className="px-3 py-2 font-semibold">Course › Lesson</th>
                <th className="px-3 py-2 font-semibold">Student</th>
                <th className="px-3 py-2 font-semibold">Date</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {data.items.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-border align-top last:border-0"
                >
                  <td className="px-3 py-2">
                    <Stars value={r.rating} />
                  </td>
                  <td className="min-w-64 max-w-md px-3 py-2 [overflow-wrap:anywhere]">
                    {r.feedback ? (
                      `“${r.feedback}”`
                    ) : (
                      <span className="text-muted">(no written review)</span>
                    )}
                  </td>
                  <td className="min-w-48 px-3 py-2">
                    <div className="text-xs text-muted">
                      {r.course_title ?? "—"}
                    </div>
                    {r.course_slug ? (
                      <Link
                        href={`/courses/${r.course_slug}/lessons/${r.lesson_id}`}
                        className="hover:underline"
                      >
                        {r.lesson_title}
                      </Link>
                    ) : (
                      r.lesson_title
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <div>{r.user_name}</div>
                    <div className="text-xs text-muted">{r.user_email}</div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted">
                    {formatWhen(r.updated_at)}
                  </td>
                  <td className="px-3 py-2">
                    <form
                      action={deleteRatingAction.bind(null, r.id, returnTo)}
                    >
                      <ConfirmSubmitButton
                        className="text-xs text-danger hover:underline"
                        title={`Remove ${r.user_name}'s ${r.rating}-star rating?`}
                        message="Use this for ratings given by mistake. The course average updates right away. This cannot be undone."
                        confirmLabel="Remove"
                        pendingLabel="Removing..."
                      >
                        Remove
                      </ConfirmSubmitButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminListFooter
        page={page}
        pageSize={pageSize}
        total={data.total}
        basePath="/admin/ratings"
        searchParams={{
          course: course || undefined,
          stars: stars || undefined,
        }}
      />
    </main>
  );
}
