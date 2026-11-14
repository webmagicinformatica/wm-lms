import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { getSiteFeatures } from "@/lib/site-features";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar";

// Login-walled instructor console -- no SEO value.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  const features = await getSiteFeatures();

  return (
    <div className="flex flex-1">
      {session.role === "ADMIN" ? <AdminSidebar /> : <InstructorSidebar showOfficeHours={features.live_training_enabled} />}
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
