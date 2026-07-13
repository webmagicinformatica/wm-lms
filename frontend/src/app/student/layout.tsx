import { requireRole } from "@/lib/dal";
import { StudentSidebar } from "@/components/student/student-sidebar";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  // The phone-number gate itself is enforced site-wide in proxy.ts (redirects
  // to /complete-profile before any page renders), so this layout only needs
  // the role check.
  await requireRole("ADMIN", "STUDENT");

  return (
    <div className="flex flex-1">
      <StudentSidebar />
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
