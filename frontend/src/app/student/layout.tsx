import type { Metadata } from "next";

import { requireRole } from "@/lib/dal";
import { StudentSidebar } from "@/components/student/student-sidebar";
import { DashboardShell } from "@/components/dashboard-shell";

// Login-walled student area -- no SEO value.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  // The phone-number gate itself is enforced site-wide in proxy.ts (redirects
  // to /complete-profile before any page renders), so this layout only needs
  // the role check.
  await requireRole("ADMIN", "STUDENT");

  return (
    <DashboardShell label="Dashboard menu" sidebar={<StudentSidebar />}>
      {children}
    </DashboardShell>
  );
}
