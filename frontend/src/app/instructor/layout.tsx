import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar";
import { DashboardShell } from "@/components/dashboard-shell";

// Login-walled instructor console -- no SEO value.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  const features = await getSiteFeatures();

  return (
    <DashboardShell
      label={session.role === "ADMIN" ? "Admin menu" : "Instructor menu"}
      sidebar={
        session.role === "ADMIN" ? (
          <AdminSidebar />
        ) : (
          <InstructorSidebar showOfficeHours={features.live_training_enabled} />
        )
      }
    >
      {children}
    </DashboardShell>
  );
}
