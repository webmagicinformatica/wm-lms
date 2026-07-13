import { requireRole } from "@/lib/dal";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { InstructorSidebar } from "@/components/instructor/instructor-sidebar";

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");

  return (
    <div className="flex flex-1">
      {session.role === "ADMIN" ? <AdminSidebar /> : <InstructorSidebar />}
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
