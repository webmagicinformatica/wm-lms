import { redirect } from "next/navigation";

import { requireRole } from "@/lib/dal";

/**
 * The studio's job list moved into the course editor (Phase 8b): new courses
 * start from New course → Start with AI, and progress shows on each course's
 * Curriculum tab. Old links land on the studio settings.
 */
export default async function CourseStudioPage() {
  await requireRole("ADMIN");
  redirect("/admin/course-studio/settings");
}
