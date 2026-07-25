"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { SavedJobRead } from "@/lib/types";

export async function setJobSavedAction(jobId: string, saved: boolean) {
  const result = await apiFetch<SavedJobRead>(`/api/jobs/${jobId}/save`, {
    method: "PUT",
    body: JSON.stringify({ saved }),
  });
  revalidatePath("/jobs");
  return result;
}
