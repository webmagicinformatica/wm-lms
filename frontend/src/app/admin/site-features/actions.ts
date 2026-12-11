"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { SiteFeatures } from "@/lib/types";

const PATH = "/admin/site-features";

export async function updateSiteFeaturesAction(formData: FormData) {
  try {
    await apiFetch<SiteFeatures>("/api/admin/site-features", {
      method: "PUT",
      body: JSON.stringify({
        live_training_enabled: formData.get("live_training_enabled") === "on",
        subscriptions_enabled: formData.get("subscriptions_enabled") === "on",
        all_courses_free: formData.get("all_courses_free") === "on",
        lesson_discussions_enabled: formData.get("lesson_discussions_enabled") === "on",
        ai_assistant_enabled: formData.get("ai_assistant_enabled") === "on",
        premium_enabled: formData.get("premium_enabled") === "on",
        courses_visible: formData.get("courses_visible") === "on",
        signups_enabled: formData.get("signups_enabled") === "on",
        emails_enabled: formData.get("emails_enabled") === "on",
      }),
    });
  } catch (err) {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    redirect(`${PATH}?error=${encodeURIComponent(message)}`);
  }

  // The switches affect the header, footer and most public pages.
  revalidatePath("/", "layout");
  redirect(`${PATH}?success=${encodeURIComponent("Site features saved. Changes are live now.")}`);
}
