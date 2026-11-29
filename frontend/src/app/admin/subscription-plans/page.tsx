import { redirect } from "next/navigation";

/** Old Subscription Plans page: the plan editor is Admin > Premium > Plan & prices. */
export default function AdminSubscriptionPlansRedirect() {
  redirect("/admin/premium/plan");
}
