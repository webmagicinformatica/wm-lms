"use server";

import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";

export type ProviderInput = {
  name: string;
  kind: string;
  base_url: string | null;
  model: string;
  api_key?: string | null;
};

type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return { ok: false, error: detail };
    if (Array.isArray(detail) && detail[0]?.msg) return { ok: false, error: String(detail[0].msg).replace(/^Value error, /, "") };
  }
  return { ok: false, error: fallback };
}

export async function saveProviderAction(id: string | null, input: ProviderInput): Promise<Result> {
  try {
    await apiFetch(id ? `/api/admin/ai-providers/${id}` : "/api/admin/ai-providers", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    });
    revalidatePath("/admin/ai-models");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't save the connection.");
  }
}

export async function activateProviderAction(id: string): Promise<Result> {
  try {
    await apiFetch(`/api/admin/ai-providers/${id}/activate`, { method: "POST" });
    revalidatePath("/admin/ai-models");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't switch the active model.");
  }
}

export async function deleteProviderAction(id: string): Promise<Result> {
  try {
    await apiFetch(`/api/admin/ai-providers/${id}`, { method: "DELETE" });
    revalidatePath("/admin/ai-models");
    return { ok: true, data: null };
  } catch (err) {
    return fail(err, "Couldn't delete the connection.");
  }
}

export async function testProviderAction(id: string): Promise<Result<{ ok: boolean; message: string }>> {
  try {
    return { ok: true, data: await apiFetch(`/api/admin/ai-providers/${id}/test`, { method: "POST" }) };
  } catch (err) {
    return fail(err, "Couldn't run the test.");
  }
}

export async function listModelsAction(input: {
  kind: string;
  base_url: string | null;
  api_key: string | null;
  provider_id: string | null;
}): Promise<{ models: { id: string; label: string }[]; error: string | null }> {
  try {
    return await apiFetch("/api/admin/ai-providers/models", { method: "POST", body: JSON.stringify(input) });
  } catch {
    return { models: [], error: "Couldn't load the model list." };
  }
}
