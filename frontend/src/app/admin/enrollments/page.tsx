import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AdminEnrollmentListResponse, Course } from "@/lib/types";
import { recordManualPaymentAction } from "@/app/admin/enrollments/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { AdminEnrollmentsTable } from "@/components/admin/admin-enrollments-table";
import { Pagination } from "@/components/admin/pagination";
import { PageSizeSelect } from "@/components/admin/page-size-select";
import { AdminPageTabs, COMMERCE_TABS } from "@/components/admin/admin-page-tabs";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const DEFAULT_PAGE_SIZE = 25;

export default async function AdminEnrollmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { q, page: pageParam, page_size: pageSizeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const pageSize = PAGE_SIZE_OPTIONS.includes(Number(pageSizeParam))
    ? Number(pageSizeParam)
    : DEFAULT_PAGE_SIZE;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  query.set("page", String(page));
  query.set("page_size", String(pageSize));

  const [courses, { items: enrollments, total }] = await Promise.all([
    apiFetch<Course[]>("/api/courses"),
    apiFetch<AdminEnrollmentListResponse>(`/api/admin/enrollments?${query.toString()}`),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={COMMERCE_TABS} />
      <h1 className="text-xl font-semibold">Manual Enrollment</h1>

      <form
        action={recordManualPaymentAction}
        className="flex flex-wrap items-end gap-3 rounded-md border border-border p-4"
      >
        <label className="flex min-w-[200px] flex-[2] flex-col gap-1 text-sm">
          Course
          <select name="course_id" required className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="">Select a course</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title} ({course.status})
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-[180px] flex-[2] flex-col gap-1 text-sm">
          Student email
          <input
            name="email"
            type="email"
            required
            placeholder="student@example.com"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex w-24 flex-col gap-1 text-sm">
          Amount
          <input
            name="amount"
            type="number"
            step="0.01"
            defaultValue="0"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex w-36 flex-col gap-1 text-sm">
          Method
          <select name="method" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="CASH">Cash</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CHEQUE">Cheque</option>
            <option value="OTHER">Other</option>
          </select>
        </label>
        <label className="flex min-w-[160px] flex-[2] flex-col gap-1 text-sm">
          Reference note
          <input
            name="reference_note"
            placeholder="e.g. Paid at front desk"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <SubmitButton className="rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Record enrollment
        </SubmitButton>
      </form>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">All Enrollments</h2>
            <p className="text-sm text-muted">{total} total</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <form className="flex w-full items-end gap-2 sm:w-auto">
              <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                Search
                <input
                  name="q"
                  defaultValue={q ?? ""}
                  placeholder="Student name, email, or course"
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm sm:w-64"
                />
              </label>
              <button
                type="submit"
                className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
              >
                Filter
              </button>
            </form>
            <PageSizeSelect pageSize={pageSize} basePath="/admin/enrollments" searchParams={{ q }} />
            <a
              href={`/admin/enrollments/export${q ? `?q=${encodeURIComponent(q)}` : ""}`}
              download
              className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
            >
              Download CSV
            </a>
          </div>
        </div>

        {enrollments.length === 0 ? (
          <p className="text-sm text-muted">No enrollments found.</p>
        ) : (
          <>
            <AdminEnrollmentsTable enrollments={enrollments} courses={courses} />
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              basePath="/admin/enrollments"
              searchParams={{ q, page_size: String(pageSize) }}
            />
          </>
        )}
      </section>
    </main>
  );
}
