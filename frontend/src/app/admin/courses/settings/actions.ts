"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { CatalogSettings } from "@/lib/types";

const PATH = "/admin/courses/settings";

function handleActionError(err: unknown): never {
  let message = "Something went wrong. Please try again.";
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") message = body.detail;
  }
  redirect(`${PATH}?error=${encodeURIComponent(message)}`);
}

export async function updateCatalogSettingsAction(formData: FormData) {
  const pageSize = Number(formData.get("courses_page_size"));

  try {
    await apiFetch<CatalogSettings>("/api/admin/catalog-settings", {
      method: "PUT",
      body: JSON.stringify({ courses_page_size: pageSize }),
    });
  } catch (err) {
    handleActionError(err);
  }

  revalidatePath(PATH);
  revalidatePath("/courses");
  redirect(`${PATH}?success=${encodeURIComponent("Catalog settings saved.")}`);
}
