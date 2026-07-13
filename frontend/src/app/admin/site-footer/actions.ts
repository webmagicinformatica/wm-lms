"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { FooterSettings } from "@/lib/types";

const PATH = "/admin/site-footer";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

function parseJsonArray(formData: FormData, key: string): unknown[] {
  const raw = String(formData.get(key) ?? "[]");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function updateSiteFooterAction(formData: FormData) {
  const tagline = String(formData.get("tagline") ?? "").trim();
  const copyrightText = String(formData.get("copyright_text") ?? "").trim();
  const newsletterTitle = String(formData.get("newsletter_title") ?? "").trim();
  const newsletterDescription = String(formData.get("newsletter_description") ?? "").trim();

  try {
    await apiFetch<FooterSettings>("/api/admin/site-footer", {
      method: "PUT",
      body: JSON.stringify({
        tagline,
        copyright_text: copyrightText,
        highlights: parseJsonArray(formData, "highlights"),
        newsletter_title: newsletterTitle,
        newsletter_description: newsletterDescription,
        stats: parseJsonArray(formData, "stats"),
        legal_links: parseJsonArray(formData, "legal_links"),
        social_links: parseJsonArray(formData, "social_links"),
        columns: parseJsonArray(formData, "columns"),
      }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  redirect(`${PATH}?success=${encodeURIComponent("Footer saved.")}`);
}
