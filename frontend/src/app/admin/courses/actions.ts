"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { Course, CourseStatus } from "@/lib/types";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkSetCourseStatusAction(ids: string[], status: CourseStatus) {
  const result = await settleEach(ids, (id) =>
    apiFetch<Course>(`/api/courses/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
  revalidatePath("/admin/courses");
  return result;
}

export async function bulkDeleteCoursesAction(ids: string[]) {
  const result = await settleEach(ids, (id) => apiFetch<void>(`/api/courses/${id}`, { method: "DELETE" }));
  revalidatePath("/admin/courses");
  return result;
}
