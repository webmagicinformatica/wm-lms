import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { CourseWaitlistEntry } from "@/lib/types";

export default async function AdminCourseWaitlistPage() {
  await requireRole("ADMIN");
  const entries = await apiFetch<CourseWaitlistEntry[]>("/api/admin/course-waitlist");
  const byCourse = new Map<string, number>();
  for (const e of entries) byCourse.set(e.course_title, (byCourse.get(e.course_title) ?? 0) + 1);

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
        {entries.length > 0 && (
          <a
            href="/admin/course-waitlist/export"
            download
            className="rounded-md border border-border px-4 py-2 text-sm hover:bg-background"
          >
            Download CSV
          </a>
        )}
      </div>

      {byCourse.size > 0 && (
        <div className="flex flex-wrap gap-2">
          {[...byCourse.entries()].map(([title, count]) => (
            <span key={title} className="rounded-full border border-border bg-surface px-3 py-1 text-xs">
              {title}: <strong>{count}</strong>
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
    </main>
  );
}
