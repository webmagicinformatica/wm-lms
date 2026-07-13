"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { LeadForm } from "@/lib/types";

function editPath(id: string) {
  return `/admin/lead-forms/${id}/edit`;
}

function handleActionError(id: string | null, err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  const target = id ? editPath(id) : "/admin/lead-forms/new";
  redirect(`${target}?error=${encodeURIComponent(message)}`);
}

function parseFields(formData: FormData): unknown[] {
  const raw = String(formData.get("fields") ?? "[]");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function createLeadFormAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  let leadForm: LeadForm;
  try {
    leadForm = await apiFetch<LeadForm>("/api/admin/lead-forms", {
      method: "POST",
      body: JSON.stringify({ name, fields: parseFields(formData) }),
    });
  } catch (err) {
    handleActionError(null, err);
  }
  redirect(editPath(leadForm.id));
}

export async function updateLeadFormAction(id: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();

  try {
    await apiFetch<LeadForm>(`/api/admin/lead-forms/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: name || undefined, fields: parseFields(formData) }),
    });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect(editPath(id));
}

export async function deleteLeadFormAction(id: string) {
  try {
    await apiFetch<void>(`/api/admin/lead-forms/${id}`, { method: "DELETE" });
  } catch (err) {
    handleActionError(id, err);
  }
  redirect("/admin/lead-forms");
}
