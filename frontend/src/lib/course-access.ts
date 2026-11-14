import "server-only";

import { cache } from "react";

import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { CourseCatalogDetail, StudentEnrollment, Subscription } from "@/lib/types";

/**
 * Whether the current visitor can open every lesson of `course` -- only
 * used to decide which curriculum items show a lock icon. The backend still
 * enforces access on each lesson/quiz/lab request.
 */
export const canAccessWholeCourse = cache(async (course: CourseCatalogDetail): Promise<boolean> => {
  const session = await getOptionalSession();
  if (!session) return false;
  if (session.role === "ADMIN") return true;
  if (session.role === "INSTRUCTOR") return session.userId === course.instructor_id;
  const [enrollments, subscription] = await Promise.all([
    apiFetch<StudentEnrollment[]>("/api/student/enrollments").catch(() => [] as StudentEnrollment[]),
    course.included_in_subscription
      ? apiFetch<Subscription | null>("/api/subscriptions/me").catch(() => null)
      : Promise.resolve(null),
  ]);
  return (
    enrollments.some((e) => e.course_id === course.id && e.status === "ACTIVE") ||
    subscription?.status === "ACTIVE"
  );
});
