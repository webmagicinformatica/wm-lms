"use server";

import { apiFetch, ApiError, apiUpload } from "@/lib/api-client";
import type { AddCourseSkillsResult } from "@/lib/career";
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

export async function parseCvAction(form: FormData): Promise<Result<{ parsed: CvData; file_name: string }>> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a PDF or Word file first." };
  if (file.size > 5 * 1024 * 1024) return { ok: false, error: "The file is larger than 5 MB." };
  const body = new FormData();
  body.append("file", file, file.name);
  try {
    return { ok: true, data: await apiUpload<{ parsed: CvData; file_name: string }>("/api/cv/parse", body) };
  } catch (err) {
    return fail(err, "Couldn't read your CV. Please try again.");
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

/** Lesson Careers tab: add a course's skills to the CV + profile, plus one AI CV bullet (may be null). */
export async function addCourseSkillsAction(courseId: string): Promise<Result<AddCourseSkillsResult>> {
  try {
    return {
      ok: true,
      data: await apiFetch<AddCourseSkillsResult>("/api/cv/add-course-skills", {
        method: "POST",
        body: JSON.stringify({ course_id: courseId }),
      }),
    };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 402) return { ok: false, error: "Adding course skills to your CV is part of Premium." };
      if (err.status === 404) return { ok: false, error: "This isn't available right now." };
      if (err.status === 429) return { ok: false, error: "You've done this a lot in the last hour. Please try again later." };
      if (err.status === 503) return { ok: false, error: "The AI isn't available just now. Please try again later." };
    }
    return fail(err, "Couldn't add the skills just now. Please try again.");
  }
}
