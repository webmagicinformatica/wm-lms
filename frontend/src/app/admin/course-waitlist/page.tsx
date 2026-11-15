import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CourseWaitlistPage } from "@/lib/types";
import { parsePageParams } from "@/lib/admin-list-params";
import { AdminListFooter } from "@/components/admin/list-footer";

export default async function AdminCourseWaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; page_size?: string }>;
}) {
  await requireRole("ADMIN");
  const { page, pageSize } = parsePageParams(await searchParams);
  const {
    items: entries,
    total,
    by_course: byCourse,
  } = await apiFetch<CourseWaitlistPage>(`/api/admin/course-waitlist?page=${page}&page_size=${pageSize}`);

  return (
    <main className="flex w-full flex-1 flex-col gap-4 p-4 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Course Waitlist</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            People who asked to be notified when a coming-soon course launches. Mark a course as coming soon
            from its editor (&ldquo;Mark as coming soon&rdquo;).
          </p>
        </div>
        {total > 0 && (
          <a
            href="/admin/course-waitlist/export"
            download
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            Download CSV
          </a>
        )}
      </div>

      {byCourse.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {byCourse.map((row) => (
            <span key={row.course_id} className="rounded-full border border-border bg-surface px-3 py-1 text-xs">
              {row.course_title}: <strong>{row.count}</strong>
            </span>
          ))}
        </div>
      )}

      {entries.length === 0 ? (
        <p className="text-sm text-muted">No sign-ups yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface">
              <tr className="border-b border-border">
                <th className="px-3 py-2 font-semibold">Name</th>
                <th className="px-3 py-2 font-semibold">Email</th>
                <th className="px-3 py-2 font-semibold">Phone</th>
                <th className="px-3 py-2 font-semibold">Course</th>
                <th className="px-3 py-2 font-semibold">Signed up</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-0">
                  <td className="px-3 py-2">{e.name}</td>
                  <td className="px-3 py-2">{e.email}</td>
                  <td className="px-3 py-2">{e.phone ?? "—"}</td>
                  <td className="px-3 py-2">{e.course_title}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted">{e.created_at.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <AdminListFooter page={page} pageSize={pageSize} total={total} basePath="/admin/course-waitlist" />
    </main>
  );
}
