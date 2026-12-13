import "server-only";

import { cache } from "react";

import { apiFetch } from "@/lib/api-client";
import { getOptionalSession } from "@/lib/dal";
import { CourseCatalogDetail, EnrollmentCheck, Subscription } from "@/lib/types";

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
  const [enrollment, subscription] = await Promise.all([
    apiFetch<EnrollmentCheck>(`/api/student/courses/${course.id}/enrollment`).catch(() => null),
    course.included_in_subscription
      ? apiFetch<Subscription | null>("/api/subscriptions/me").catch(() => null)
      : Promise.resolve(null),
  ]);
  // Same rule as the backend: an owned enrollment, or a live (not expired)
  // subscription, a Premium pass included, for an included course.
  const subscriptionLive =
    subscription?.status === "ACTIVE" &&
    (!subscription.current_period_end || new Date(subscription.current_period_end).getTime() > Date.now());
  return enrollment?.enrolled === true || subscriptionLive;
});
