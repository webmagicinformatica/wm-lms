import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { SecurityPage } from "@/components/security/security-page";

export const metadata: Metadata = { title: "Security" };

export default async function AdminSecurityPage() {
  await requireRole("ADMIN");
  return <SecurityPage />;
}
