"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError, apiUpload } from "@/lib/api-client";
import type { ImportResult, MockQuestionInput } from "@/lib/mock-admin";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return { ok: false, error: detail };
    if (Array.isArray(detail)) return { ok: false, error: detail.map((d: { msg?: string }) => d.msg).join("; ") };
  }
  return { ok: false, error: fallback };
}

export async function updatePackSettingsAction(
  packId: string,
  payload: { price?: number; is_published?: boolean; duration_minutes?: number; pass_percent?: number; sold_separately?: boolean },
): Promise<Result<null>> {
  try {
    await apiFetch(`/api/admin/mock-tests/${packId}`, { method: "PATCH", body: JSON.stringify(payload) });
    revalidatePath("/admin/mock-tests", "layout");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save.");
  }
}

export async function saveQuestionAction(
  examId: string,
  questionId: string | null,
  question: MockQuestionInput,
): Promise<Result<{ id: string }>> {
  try {
    const data = questionId
      ? await apiFetch<{ id: string }>(`/api/admin/mock-questions/${questionId}`, { method: "PUT", body: JSON.stringify(question) })
      : await apiFetch<{ id: string }>(`/api/admin/mock-exams/${examId}/questions`, { method: "POST", body: JSON.stringify(question) });
    revalidatePath("/admin/mock-tests", "layout");
    return { ok: true, data };
  } catch (err) {
    return fail(err, "Couldn't save the question.");
  }
}

export async function deleteQuestionAction(questionId: string): Promise<Result<null>> {
  try {
    await apiFetch(`/api/admin/mock-questions/${questionId}`, { method: "DELETE" });
    revalidatePath("/admin/mock-tests", "layout");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't delete the question.");
  }
}

export async function importPackAction(form: FormData): Promise<Result<ImportResult>> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a .json file first." };
  const body = new FormData();
  body.append("file", file, file.name);
  try {
    const data = await apiUpload<ImportResult>("/api/admin/mock-tests/import", body);
    revalidatePath("/admin/mock-tests", "layout");
    return { ok: true, data };
  } catch (err) {
    return fail(err, "Couldn't import that file.");
  }
}
