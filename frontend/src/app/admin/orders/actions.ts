"use server";

import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";

export async function deleteOrderAction(orderId: string) {
  await apiFetch<void>(`/api/admin/orders/${orderId}`, { method: "DELETE" });
  revalidatePath("/admin/orders");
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
