import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Classroom, Course } from "@/lib/types";
import { issueCertificateAction } from "@/app/admin/certificates/actions";
import { SubmitButton } from "@/components/ui/submit-button";

export default async function IssueCertificatePage() {
  await requireRole("ADMIN");
  const [courses, classrooms] = await Promise.all([
    apiFetch<Course[]>("/api/courses"),
    apiFetch<Classroom[]>("/api/admin/classrooms"),
  ]);

  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <form action={issueCertificateAction} className="flex w-full max-w-sm flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold">Issue Certificate</h1>
          <p className="text-sm text-muted">
            Manual override — issues immediately regardless of lesson completion. Use for
            instructor-led courses/programs not tracked via lesson checkboxes.
          </p>
        </div>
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
        <label className="flex flex-col gap-1 text-sm">
          Course
          <select name="course_id" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="">— none —</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </label>
        <p className="-mt-2 text-center text-xs text-muted">or</p>
        <label className="flex flex-col gap-1 text-sm">
          Program (Classroom)
          <select name="classroom_id" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="">— none —</option>
            {classrooms.map((classroom) => (
              <option key={classroom.id} value={classroom.id}>
                {classroom.title}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-muted">Pick exactly one of Course or Program.</p>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-accent-foreground hover:bg-accent-hover">
          Issue
        </SubmitButton>
      </form>
    </main>
  );
}
