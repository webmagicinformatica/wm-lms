"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { apiFetch, ApiError } from "@/lib/api-client";
import { requireRole } from "@/lib/dal";
import { formatDay, safeReturnTo, withNotice } from "./premium-shared";

function errorMessage(err: unknown, invalidInput = "Please check the details and try again."): string {
  if (err instanceof ApiError) {
    const body = err.body as { detail?: unknown } | null;
    if (body && typeof body.detail === "string") return body.detail;
    // FastAPI validation errors (422) carry a list of problems, not a sentence.
    if (err.status === 422 || (body && Array.isArray(body.detail))) return invalidInput;
  }
  return "Something went wrong. Please try again.";
}

const GRANT_LABELS: Record<string, string> = {
  "30": "30 days of Premium",
  "365": "1 year of Premium",
  none: "Premium with no end date",
  TRIAL: "the Trial plan",
  STANDARD: "the Standard plan",
};

/** Grant form on the Members tab. `grant` is 30 | 365 | none (Premium), or
 * TRIAL | STANDARD (older monthly plans, offered only while they're on). */
export async function grantPremiumAction(formData: FormData) {
  await requireRole("ADMIN");
  const returnTo = safeReturnTo(formData.get("return_to"));
  const email = String(formData.get("email") ?? "").trim();
  const grant = String(formData.get("grant") ?? "30");
  const note = String(formData.get("note") ?? "").trim() || null;
  if (!email) redirect(withNotice(returnTo, "error", "Enter the learner's email."));

  let target = returnTo;
  try {
    if (grant === "TRIAL" || grant === "STANDARD") {
      await apiFetch("/api/admin/subscriptions/manual", {
        method: "POST",
        body: JSON.stringify({ email, plan: grant, note }),
      });
    } else {
      await apiFetch("/api/admin/premium/grant", {
        method: "POST",
        body: JSON.stringify({ email, days: grant === "none" ? null : Number(grant), note }),
      });
    }
    target = withNotice(returnTo, "notice", `Gave ${email} ${GRANT_LABELS[grant] ?? "Premium"}.`);
  } catch (err) {
    target = withNotice(returnTo, "error", errorMessage(err, "Enter a valid email address."));
  }
  revalidatePath("/admin/premium", "layout");
  redirect(target);
}

export async function extendPremiumAction(userId: string, days: 30 | 365, formData: FormData) {
  await requireRole("ADMIN");
  const returnTo = safeReturnTo(formData.get("return_to"));
  const who = String(formData.get("who") ?? "the learner");
  let target = returnTo;
  try {
    const result = await apiFetch<{ ends: string }>(`/api/admin/premium/members/${userId}/extend`, {
      method: "POST",
      body: JSON.stringify({ days }),
    });
    const ends = formatDay(result.ends);
    target = withNotice(returnTo, "notice", `Added ${days === 365 ? "1 year" : "30 days"} for ${who}. Premium now ends ${ends}.`);
  } catch (err) {
    target = withNotice(returnTo, "error", errorMessage(err));
  }
  revalidatePath("/admin/premium", "layout");
  redirect(target);
}

/** Stop a member's monthly auto-pay (P7): no more payments, Premium stays to the paid-until date. */
export async function cancelAutopayAction(subscriptionId: string, formData: FormData) {
  await requireRole("ADMIN");
  const returnTo = safeReturnTo(formData.get("return_to"));
  const who = String(formData.get("who") ?? "the learner");
  let target = returnTo;
  try {
    const member = await apiFetch<{ ends: string | null }>(`/api/admin/premium/members/${subscriptionId}/cancel-autopay`, {
      method: "POST",
    });
    const until = member.ends ? ` Premium stays on until ${formatDay(member.ends)}.` : "";
    target = withNotice(returnTo, "notice", `Cancelled auto-pay for ${who}. No more payments will be taken.${until}`);
  } catch (err) {
    target = withNotice(returnTo, "error", errorMessage(err));
  }
  revalidatePath("/admin/premium", "layout");
  redirect(target);
}

export async function cancelPremiumAction(subscriptionId: string, formData: FormData) {
  await requireRole("ADMIN");
  const returnTo = safeReturnTo(formData.get("return_to"));
  const who = String(formData.get("who") ?? "the learner");
  let target = returnTo;
  try {
    await apiFetch(`/api/admin/subscriptions/${subscriptionId}/cancel`, { method: "POST" });
    target = withNotice(returnTo, "notice", `Cancelled Premium for ${who}. Access ended now.`);
  } catch (err) {
    target = withNotice(returnTo, "error", errorMessage(err));
  }
  revalidatePath("/admin/premium", "layout");
  redirect(target);
}
