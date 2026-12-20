"use server";

import { apiFetch } from "@/lib/api-client";
import { Certificate, MilestoneStudent } from "@/lib/types";

/** P10-22: mark a lab done (or not), like a lesson; it counts toward course progress and the certificate. */
export async function setLabProgressAction(
  labId: string,
  courseId: string,
  completed: boolean,
): Promise<{
  completed: boolean;
  certificates_issued: Certificate[];
  milestones_awarded: MilestoneStudent[];
}> {
  return apiFetch(`/api/labs/${labId}/progress?course_id=${courseId}`, {
    method: "PUT",
    body: JSON.stringify({ completed }),
  });
}
