import Link from "next/link";

import { requireRole } from "@/lib/dal";
import { LogoutButton } from "@/components/logout-button";

export default async function InstructorDashboard() {
  const session = await requireRole("ADMIN", "INSTRUCTOR");

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-xl font-semibold">Instructor dashboard</h1>
      <p className="text-sm text-muted">User: {session.userId}</p>
      <Link href="/instructor/courses" className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        My Courses
      </Link>
      <Link href="/instructor/content" className="rounded-md border border-border px-3 py-2 text-sm hover:bg-surface">
        Content Library
      </Link>
      <LogoutButton />
    </main>
  );
}
