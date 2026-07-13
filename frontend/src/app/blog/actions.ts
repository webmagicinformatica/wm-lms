"use server";

import { apiFetch } from "@/lib/api-client";
import { NewsletterSubscriber } from "@/lib/types";

export async function setBlogBookmarkAction(
  slug: string,
  bookmarked: boolean,
): Promise<{ bookmarked: boolean }> {
  return apiFetch<{ bookmarked: boolean }>(`/api/blog/${slug}/save`, {
    method: "PUT",
    body: JSON.stringify({ bookmarked }),
  });
}

export async function subscribeNewsletterAction(email: string): Promise<NewsletterSubscriber> {
  return apiFetch<NewsletterSubscriber>("/api/newsletter/subscribe", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}
