"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";

export async function deleteRatingAction(ratingId: string, returnTo: string) {
  if (!returnTo.startsWith("/admin/ratings")) returnTo = "/admin/ratings";
  // Drop any earlier banner from the URL before adding the new one.
  returnTo = returnTo
    .replace(/[?&](success|error)=[^&]*/g, "")
    .replace(/^([^?]*)&/, "$1?");
  let ok = true;
  try {
    await apiFetch(`/api/admin/ratings/${encodeURIComponent(ratingId)}`, {
      method: "DELETE",
    });
  } catch {
    ok = false;
  }
  revalidatePath("/admin/ratings");
  const sep = returnTo.includes("?") ? "&" : "?";
  redirect(
    `${returnTo}${sep}${ok ? "success=" + encodeURIComponent("Rating removed. The course average has been updated.") : "error=" + encodeURIComponent("Couldn't remove the rating. Please try again.")}`,
  );
}
