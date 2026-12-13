import { redirect } from "next/navigation";

import { apiFetchOrNotFound } from "@/lib/api-client";
import { jobHome, type StudioJobDetail } from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";

/**
 * Old studio job links (Phase 8b): an approved job opens its course editor,
 * a section job the editor's Add section with AI pane, and a new course's
 * outline that isn't approved yet the New course → Start with AI page.
 */
export default async function CourseStudioJobPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const job = await apiFetchOrNotFound<StudioJobDetail>(`/api/admin/course-studio/jobs/${id}`);
  redirect(jobHome(job) ?? `/instructor/courses/new/ai/${job.id}`);
}
