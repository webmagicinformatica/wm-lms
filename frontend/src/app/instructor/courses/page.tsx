import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Course } from "@/lib/types";
import { LiveLink } from "@/components/admin/live-link";

export default async function InstructorCoursesPage() {
  await requireRole("ADMIN", "INSTRUCTOR");
  const courses = await apiFetch<Course[]>("/api/courses");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">My Courses</h1>
        <Link
          href="/instructor/courses/new"
          className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover"
        >
          New Course
        </Link>
      </div>

      {courses.length === 0 ? (
        <p className="text-sm text-muted">No courses yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {courses.map((course) => (
            <li
              key={course.id}
              className="flex items-center justify-between gap-2 rounded-md border border-border px-4 py-3 hover:bg-surface"
            >
              <Link href={`/instructor/courses/${course.id}/edit`} className="flex flex-1 items-center justify-between gap-2">
                <span>{course.title}</span>
                <span className="text-xs text-muted">{course.status}</span>
              </Link>
              {course.status === "PUBLISHED" && <LiveLink href={`/courses/${course.slug}`} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
