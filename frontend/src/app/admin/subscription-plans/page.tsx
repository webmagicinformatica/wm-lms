import { redirect } from "next/navigation";

export default function AdminSubscriptionPlansRedirect() {
  redirect("/admin/subscriptions?tab=plans");
}
