import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { DashboardShell } from "@/components/dashboard-shell";

// Login-walled admin console -- no SEO value, and indexing it would leak
// internal page structure to search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("ADMIN");

  return (
    <DashboardShell label="Admin menu" sidebar={<AdminSidebar />}>
      {children}
    </DashboardShell>
  );
}
