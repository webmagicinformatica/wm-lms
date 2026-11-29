"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";

/** Hides the dashboard's Premium "Getting started" card for good (saved on the account). */
export async function dismissGettingStartedAction() {
  try {
    await apiFetch<void>("/api/premium/getting-started/dismiss", { method: "POST" });
  } catch {
    // Nothing to tell the learner: the card simply stays until the next try.
  }
  revalidatePath("/student");
}
