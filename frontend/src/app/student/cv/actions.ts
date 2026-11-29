"use server";

import { cookies, headers as requestHeaders } from "next/headers";

import { apiFetch, ApiError } from "@/lib/api-client";
import { forwardedIpHeaders } from "@/lib/client-ip";
import type { CvData, CvResponse, CvTheme } from "@/lib/cv";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

function detailOf(body: unknown): string | null {
  const detail = (body as { detail?: unknown } | null)?.detail;
  return typeof detail === "string" ? detail : null;
}

function fail(err: unknown, fallback: string): { ok: false; error: string } {
  if (err instanceof ApiError) return { ok: false, error: detailOf(err.body) ?? fallback };
  return { ok: false, error: fallback };
}

/** Multipart upload; apiFetch always sends JSON, so this calls the API directly. */
export async function parseCvAction(form: FormData): Promise<Result<{ parsed: CvData; file_name: string }>> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a PDF or Word file first." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "The file is larger than 5 MB." };
  const body = new FormData();
  body.append("file", file, file.name);
  const headers = new Headers();
  const token = (await cookies()).get("access_token")?.value;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  for (const [name, value] of Object.entries(forwardedIpHeaders(await requestHeaders()))) headers.set(name, value);
  try {
    const res = await fetch(`${process.env.API_URL}/api/cv/parse`, { method: "POST", body, headers, cache: "no-store" });
    const json = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, error: detailOf(json) ?? "Couldn't read your CV. Please try again." };
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: "Couldn't read your CV. Please try again." };
  }
}

export async function applyCvAction(input: {
  data: CvData;
  source_file_name: string | null;
  update_headline: boolean;
  add_skills: string[];
}): Promise<Result<CvResponse>> {
  try {
    return { ok: true, data: await apiFetch<CvResponse>("/api/cv/apply", { method: "POST", body: JSON.stringify(input) }) };
  } catch (err) {
    return fail(err, "Couldn't save. Please try again.");
  }
}

export async function saveCvAction(data: CvData, theme: CvTheme): Promise<Result<CvResponse>> {
  try {
    return { ok: true, data: await apiFetch<CvResponse>("/api/cv", { method: "PUT", body: JSON.stringify({ data, theme }) }) };
  } catch (err) {
    return fail(err, "Couldn't save. Please try again.");
  }
}

export async function improveTextAction(text: string, kind: string): Promise<Result<string>> {
  try {
    const r = await apiFetch<{ text: string }>("/api/cv/improve", { method: "POST", body: JSON.stringify({ text, kind }) });
    return { ok: true, data: r.text };
  } catch (err) {
    return fail(err, "The AI couldn't help just now.");
  }
}

export async function tailorCvAction(
  jobSlug: string,
): Promise<Result<{ cv: CvData; notes: string[]; job_title: string; company_name: string }>> {
  try {
    return { ok: true, data: await apiFetch("/api/cv/tailor", { method: "POST", body: JSON.stringify({ job_slug: jobSlug }) }) };
  } catch (err) {
    return fail(err, "Couldn't tailor your CV just now.");
  }
}
