"use server";

import { redirect } from "next/navigation";

import { apiFetch, ApiError } from "@/lib/api-client";
import { setAuthCookies } from "@/lib/auth-cookies";
import { TokenPair } from "@/lib/types";

// Only ever follow a same-app relative path — `next` rides a query param
// on a URL we build ourselves in proxy.ts, but treat it as untrusted input
// anyway rather than open-redirecting to "//evil.com".
function safeNext(next: string): string {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function errorRedirect(next: string, message: string): never {
  const url = `/complete-profile?next=${encodeURIComponent(next)}&error=${encodeURIComponent(message)}`;
  redirect(url);
}

export async function completeProfileAction(next: string, formData: FormData) {
  const phoneNumber = String(formData.get("phone_number") ?? "").trim();
  if (!phoneNumber) {
    errorRedirect(next, "Enter a valid mobile number.");
  }

  try {
    const tokens = await apiFetch<TokenPair>("/api/auth/me/phone", {
      method: "PATCH",
      body: JSON.stringify({ phone_number: phoneNumber }),
    });
    await setAuthCookies(tokens);
  } catch (err) {
    let message = "Something went wrong. Please try again.";
    if (err instanceof ApiError) {
      const body = err.body as { detail?: unknown } | null;
      if (body && typeof body.detail === "string") message = body.detail;
    }
    errorRedirect(next, message);
  }

  redirect(safeNext(next));
}
