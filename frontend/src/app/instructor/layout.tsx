import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { AdminShell } from "@/components/admin/admin-shell";
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar";
import { DashboardShell } from "@/components/dashboard-shell";

// Login-walled instructor console -- no SEO value.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  if (session.role === "ADMIN") {
    return <AdminShell>{children}</AdminShell>;
  }
  const features = await getSiteFeatures();

  return (
    <DashboardShell
      label="Instructor menu"
      sidebar={<InstructorSidebar showOfficeHours={features.live_training_enabled} />}
    >
      {children}
    </DashboardShell>
  );
}
