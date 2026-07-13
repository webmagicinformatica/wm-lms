import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { AdminEnrollment, Course } from "@/lib/types";
import { recordManualPaymentAction } from "@/app/admin/enrollments/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { AdminEnrollmentsTable } from "@/components/admin/admin-enrollments-table";

export default async function AdminEnrollmentsPage() {
  await requireRole("ADMIN");

  const [courses, enrollments] = await Promise.all([
    apiFetch<Course[]>("/api/courses"),
    apiFetch<AdminEnrollment[]>("/api/admin/enrollments"),
  ]);

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">Manual Enrollment</h1>

      <form action={recordManualPaymentAction} className="flex max-w-xl flex-col gap-3 rounded-md border border-border p-4">
        <label className="flex flex-col gap-1 text-sm">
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
        <label className="flex flex-col gap-1 text-sm">
          Student email
          <input
            name="email"
            type="email"
            required
            placeholder="student@example.com"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <div className="flex gap-3">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Amount
            <input
              name="amount"
              type="number"
              step="0.01"
              defaultValue="0"
              className="rounded-md border border-border bg-surface px-3 py-2"
            />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-sm">
            Method
            <select name="method" className="rounded-md border border-border bg-surface px-3 py-2">
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CHEQUE">Cheque</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Reference note
          <input name="reference_note" placeholder="e.g. Paid at front desk" className="rounded-md border border-border bg-surface px-3 py-2" />
        </label>
        <SubmitButton className="self-start rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Record enrollment
        </SubmitButton>
      </form>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">All Enrollments</h2>
        <AdminEnrollmentsTable enrollments={enrollments} courses={courses} />
      </section>
    </main>
  );
}
