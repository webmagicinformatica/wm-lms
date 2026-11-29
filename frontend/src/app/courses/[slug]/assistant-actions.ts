"use server";

import { apiFetch, ApiError } from "@/lib/api-client";

export type AssistantAnswer = {
  answer: string;
  sources: { title: string; url: string; kind: string }[];
  remaining_today: number;
};

export type AssistantStatus = {
  available: boolean;
  remaining_today: number;
  daily_limit: number;
  /** On for the site but Premium-only for this learner (lesson page shows a locked tab). */
  locked?: boolean;
};

export async function askAssistantAction(
  courseId: string,
  question: string,
  currentItemId: string,
): Promise<{ ok: true; data: AssistantAnswer } | { ok: false; error: string }> {
  try {
    const data = await apiFetch<AssistantAnswer>(`/api/courses/${courseId}/assistant`, {
      method: "POST",
      body: JSON.stringify({ question, current_item_id: currentItemId }),
    });
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiError) {
      const detail = (err.body as { detail?: unknown } | null)?.detail;
      if (typeof detail === "string") return { ok: false, error: detail };
    }
    return { ok: false, error: "The assistant couldn't answer just now. Please try again." };
  }
}
