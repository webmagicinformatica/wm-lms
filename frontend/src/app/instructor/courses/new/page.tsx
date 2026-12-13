import type { Metadata } from "next";
import Link from "next/link";

import { createCourseAction } from "@/app/instructor/courses/actions";
import { NewJobForm } from "@/components/admin/course-studio/new-job-form";
import { NewCourseChooser } from "@/components/course-editor/ai/new-course-chooser";
import { SubmitButton } from "@/components/ui/submit-button";
import { apiFetch } from "@/lib/api-client";
import { JOB_STATUS, formatDate, isOpenOutline, type StudioJob, type StudioSettings } from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "New course" };

/** Studio settings for an admin, or null when they can't be read (AI options then stay hidden). */
async function loadStudioEnabled(): Promise<boolean | null> {
  try {
    const s = await apiFetch<StudioSettings>("/api/admin/course-studio/settings");
    return Boolean(s.enabled);
  } catch {
    return null;
  }
}

/** New-course outlines not approved yet (writing, ready, paused or failed), so they can be found again. */
async function loadOpenOutlines(): Promise<StudioJob[]> {
  try {
    const jobs = await apiFetch<StudioJob[]>("/api/admin/course-studio/jobs");
    return jobs.filter(isOpenOutline);
  } catch {
    return [];
  }
}

export default async function NewCoursePage({ searchParams }: { searchParams: Promise<{ ai?: string }> }) {
  const session = await requireRole("ADMIN", "INSTRUCTOR");
  const { ai } = await searchParams;
  const isAdmin = session.role === "ADMIN";
  const studioEnabled = isAdmin ? await loadStudioEnabled() : null;
  const outlines = isAdmin ? await loadOpenOutlines() : [];

  const blank = (
    <form
      action={createCourseAction}
      className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5"
    >
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Course title</span>
        <input
          name="title"
          type="text"
          placeholder="e.g. Terraform from zero to production"
          required
          maxLength={200}
          className="w-full min-w-0 rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
        />
        <span className="text-xs text-muted">You can change it later. The course starts as a draft.</span>
      </label>
      <SubmitButton
        pendingLabel="Creating…"
        className="inline-flex min-h-10 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent-hover sm:w-fit"
      >
        Create course
      </SubmitButton>
    </form>
  );

  return (
    <main className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
      <div className="flex w-full max-w-3xl min-w-0 flex-col gap-6">
        <header className="flex min-w-0 flex-col gap-1">
          <nav aria-label="Breadcrumb" className="text-sm">
            <Link href={isAdmin ? "/admin/courses" : "/instructor/courses"} className="text-accent hover:text-accent-hover">
              ← Courses
            </Link>
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight">New course</h1>
          <p className="text-sm text-muted">Everything starts as a draft. Nothing is published until you publish it.</p>
        </header>

        {outlines.length > 0 && (
          <section aria-labelledby="open-outlines" className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <h2 id="open-outlines" className="text-sm font-semibold">
              AI outlines not approved yet
            </h2>
            <ul className="flex flex-col divide-y divide-border">
              {outlines.map((job) => {
                const st = JOB_STATUS[job.status];
                return (
                  <li key={job.id}>
                    <Link
                      href={`/instructor/courses/new/ai/${job.id}`}
                      className="flex min-h-11 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm hover:text-accent"
                    >
                      <span className="min-w-0 flex-1 break-words font-medium">{job.topic}</span>
                      <span className="text-xs text-muted">{formatDate(job.created_at)}</span>
                      {st && <span className={st.className}>{st.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {studioEnabled ? (
          <NewCourseChooser initial={ai === "1" ? "ai" : "blank"} blank={blank} ai={<NewJobForm enabled courses={null} />} />
        ) : (
          <>
            {blank}
            {isAdmin && studioEnabled === false && (
              <p className="text-sm text-muted">
                Want the AI to draft it? The AI course studio is switched off.{" "}
                <Link href="/admin/course-studio/settings" className="text-accent underline hover:text-accent-hover">
                  Turn it on in Settings
                </Link>
                .
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
