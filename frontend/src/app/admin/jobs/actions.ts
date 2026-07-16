"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { ApplyMethod, EmploymentType, Job, JobStatus } from "@/lib/types";
import { parseTagNames } from "@/lib/tags";

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkSetJobStatusAction(ids: string[], status: JobStatus) {
  const result = await settleEach(ids, (id) =>
    apiFetch<Job>(`/api/admin/jobs/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  );
  revalidatePath("/admin/jobs");
  return result;
}

export async function bulkDeleteJobsAction(ids: string[]) {
  const result = await settleEach(ids, (id) => apiFetch<void>(`/api/admin/jobs/${id}`, { method: "DELETE" }));
  revalidatePath("/admin/jobs");
  return result;
}

function editPath(id: string) {
  return `/admin/jobs/${id}/edit`;
}

function handleActionError(id: string | null, err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  const target = id ? editPath(id) : "/admin/jobs/new";
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

function buildJobPayload(formData: FormData) {
  const categoryId = String(formData.get("category_id") ?? "");
  const applyMethod = String(formData.get("apply_method") ?? "EXTERNAL_LINK") as ApplyMethod;
  const applyUrl = String(formData.get("apply_url") ?? "").trim();
  const applyEmail = String(formData.get("apply_email") ?? "").trim();

  return {
    title: String(formData.get("title") ?? "").trim(),
    company_name: String(formData.get("company_name") ?? "").trim(),
    description: String(formData.get("description") ?? "") || null,
    location: String(formData.get("location") ?? "").trim() || null,
    employment_type: String(formData.get("employment_type") ?? "FULL_TIME") as EmploymentType,
    apply_method: applyMethod,
    apply_url: applyMethod === "EXTERNAL_LINK" ? applyUrl || null : null,
    apply_email: applyMethod === "EMAIL" ? applyEmail || null : null,
    category_id: categoryId || null,
    tag_names: parseTagNames(String(formData.get("tags") ?? "")),
  };
}

export async function createJobAction(formData: FormData) {
  const payload = buildJobPayload(formData);
  if (!payload.title || !payload.company_name) return;

  let job: Job;
  try {
    job = await apiFetch<Job>("/api/admin/jobs", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(null, err);
  }

  redirect(editPath(job.id));
}

export async function updateJobAction(id: string, formData: FormData) {
  const payload = buildJobPayload(formData);

  try {
    await apiFetch<Job>(`/api/admin/jobs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } catch (err) {
    handleActionError(id, err);
  }

  redirect(editPath(id));
}

export async function publishJobAction(id: string, status: "DRAFT" | "PUBLISHED") {
  try {
    await apiFetch<Job>(`/api/admin/jobs/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function deleteJobAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/jobs/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect("/admin/jobs");
}
