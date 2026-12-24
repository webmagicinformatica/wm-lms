import type { PathJobRole } from "@/lib/types";
import { parseTagNames } from "@/lib/tags";

/** job_roles / job_keywords from the admin PathJobsForm (PATH-08/09). The API trims, lowercases and limits them. */
export function pathJobsPayload(formData: FormData): { job_roles: PathJobRole[]; job_keywords: string[] } {
  let rows: Record<string, unknown>[] = [];
  try {
    const parsed = JSON.parse(String(formData.get("job_roles") ?? "[]"));
    if (Array.isArray(parsed)) rows = parsed;
  } catch {
    rows = [];
  }
  return {
    job_roles: rows
      .map((r) => ({
        title: String(r.title ?? "").trim(),
        summary: String(r.summary ?? "").trim(),
        experience: String(r.experience ?? "").trim(),
      }))
      .filter((r) => r.title),
    job_keywords: parseTagNames(String(formData.get("job_keywords") ?? "")),
  };
}
