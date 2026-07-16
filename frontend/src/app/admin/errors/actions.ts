"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";

const PATH = "/admin/errors";

export async function clearErrorsAction(): Promise<void> {
  await apiFetch<void>("/api/admin/errors", { method: "DELETE" });
  revalidatePath(PATH);
}
