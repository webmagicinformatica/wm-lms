"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { settleEach } from "@/lib/action-error";
import type { BulkActionResult } from "@/lib/action-result";
import { Course, CourseStatus } from "@/lib/types";

export async function bulkSetCourseStatusAction(ids: string[], status: CourseStatus): Promise<BulkActionResult> {
  const result = await settleEach(ids, (id) =>
    apiFetch<Course>(`/api/courses/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
  revalidatePath("/admin/courses");
  return result;
}

export async function bulkDeleteCoursesAction(ids: string[]): Promise<BulkActionResult> {
  const result = await settleEach(ids, (id) => apiFetch<void>(`/api/courses/${id}`, { method: "DELETE" }));
  revalidatePath("/admin/courses");
  return result;
}
