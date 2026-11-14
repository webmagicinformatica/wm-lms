"use server";

import { apiFetch, ApiError } from "@/lib/api-client";

export type WaitlistState = { status: "idle" | "joined" | "already" | "error"; message?: string };

export async function joinWaitlistAction(slug: string, _prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  const field = (name: string) => {
    const value = String(formData.get(name) ?? "").trim();
    return value || undefined;
  };
  try {
    const result = await apiFetch<{ joined: boolean; already_on_list: boolean }>(
      `/api/catalog/courses/${encodeURIComponent(slug)}/waitlist`,
      {
        method: "POST",
        body: JSON.stringify({ name: field("name"), email: field("email"), phone: field("phone") }),
      },
    );
    return { status: result.already_on_list ? "already" : "joined" };
  } catch (err) {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
      else if (err.status === 422) message = "Please enter a valid name and email.";
      else if (err.status === 429) message = "Too many attempts. Please try again later.";
    }
    return { status: "error", message };
  }
}
