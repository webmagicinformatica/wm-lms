"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { SeoSettings } from "@/lib/types";

const PATH = "/admin/seo";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

export async function updateSeoSettingsAction(formData: FormData) {
  const robotsTxt = String(formData.get("robots_txt") ?? "");
  const headScripts = String(formData.get("head_scripts") ?? "");

  try {
    await apiFetch<SeoSettings>("/api/admin/seo-settings", {
      method: "PUT",
      body: JSON.stringify({
        robots_txt: robotsTxt,
        sitemap_include_courses: formData.get("sitemap_include_courses") === "on",
        sitemap_include_classrooms: formData.get("sitemap_include_classrooms") === "on",
        sitemap_include_learning_paths: formData.get("sitemap_include_learning_paths") === "on",
        sitemap_include_certifications: formData.get("sitemap_include_certifications") === "on",
        sitemap_include_blog: formData.get("sitemap_include_blog") === "on",
        head_scripts: headScripts,
      }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  revalidatePath("/robots.txt");
  revalidatePath("/sitemap.xml");
  redirect(`${PATH}?success=${encodeURIComponent("SEO settings saved.")}`);
}
