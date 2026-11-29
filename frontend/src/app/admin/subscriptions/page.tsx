import { redirect } from "next/navigation";

/** Old "Premium & Subscriptions" page: everything now lives in Admin > Premium.
 * `?tab=plans` was the Plan & prices tab. Single passes stay editable at
 * /admin/subscriptions/[id]/edit (linked from the Members table). */
export default async function AdminSubscriptionsRedirect({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  redirect(tab === "plans" ? "/admin/premium/plan" : "/admin/premium");
}
