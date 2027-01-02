"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";

export async function deleteOrderAction(orderId: string) {
  await apiFetch<void>(`/api/admin/orders/${orderId}`, { method: "DELETE" });
  revalidatePath("/admin/orders");
}

/** After a refund in Razorpay: cancels a course or career path order and takes its courses back (CP-03). */
export async function undoOrderAction(orderId: string): Promise<string> {
  try {
    const r = await apiFetch<{ removed: number; kept: number; also_undone: number; flagged: number }>(
      `/api/admin/orders/${orderId}/undo`,
      { method: "POST" },
    );
    revalidatePath("/admin/orders");
    const n = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;
    return [
      `Purchase undone. ${n(r.removed, "course")} removed${r.kept ? `, ${r.kept} kept (covered by another order or Premium)` : ""}.`,
      r.also_undone ? `${n(r.also_undone, "₹0 career path order")} this payment had covered ${r.also_undone === 1 ? "was" : "were"} undone too.` : "",
      r.flagged ? `${n(r.flagged, "other career path order")} got a discount from this payment: see the note on ${r.flagged === 1 ? "it" : "them"}.` : "",
    ]
      .filter(Boolean)
      .join(" ");
  } catch {
    return "Couldn't undo this purchase. Reload the page and check its status.";
  }
}

/** The admin dealt with the note on an order. */
export async function clearOrderNoteAction(orderId: string): Promise<string> {
  try {
    await apiFetch<void>(`/api/admin/orders/${orderId}/note`, { method: "DELETE" });
    revalidatePath("/admin/orders");
    return "Marked as done.";
  } catch {
    return "Couldn't clear the note. Please try again.";
  }
}

async function settleEach(ids: string[], fn: (id: string) => Promise<unknown>) {
  const results = await Promise.allSettled(ids.map(fn));
  const failed = results.filter((r) => r.status === "rejected").length;
  return { succeeded: ids.length - failed, failed };
}

export async function bulkDeleteOrdersAction(ids: string[]) {
  const result = await settleEach(ids, (id) => apiFetch<void>(`/api/admin/orders/${id}`, { method: "DELETE" }));
  revalidatePath("/admin/orders");
  return result;
}
