import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { StudentEnrollment } from "@/lib/types";
import { CourseCard } from "@/components/course-card";
import { PushOptIn } from "@/components/push-opt-in";

export default async function MyCoursesPage() {
  await requireRole("ADMIN", "STUDENT");

  const enrollments = await apiFetch<StudentEnrollment[]>("/api/student/enrollments");
  const active = enrollments.filter((e) => e.status === "ACTIVE");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-8">
      <h1 className="text-xl font-semibold">My Courses</h1>
      <PushOptIn audience="student" />

      {active.length === 0 ? (
        <p className="text-sm text-muted">
          You&apos;re not enrolled in any courses yet.{" "}
          <Link href="/courses" className="text-accent underline hover:text-accent-hover">
            Browse courses
          </Link>
          .
        </p>
      ) : (
        <ul className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {active.map((enrollment) => (
            <li key={enrollment.id}>
              <CourseCard
                course={enrollment.course}
                href={`/courses/${enrollment.course.slug}`}
                progress={enrollment.progress}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
