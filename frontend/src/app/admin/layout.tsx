import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { ResponsiveSidebar } from "@/components/responsive-sidebar";

// Login-walled admin console -- no SEO value, and indexing it would leak
// internal page structure to search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole("ADMIN");

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <ResponsiveSidebar label="Admin menu">
        <AdminSidebar />
      </ResponsiveSidebar>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
