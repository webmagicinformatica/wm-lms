import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { AdminShell } from "@/components/admin/admin-shell";

// Login-walled admin console -- no SEO value, and indexing it would leak
// internal page structure to search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("ADMIN");

  return <AdminShell>{children}</AdminShell>;
}
