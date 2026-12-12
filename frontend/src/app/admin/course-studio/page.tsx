import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { AdminPageTabs, COURSE_STUDIO_TABS } from "@/components/admin/admin-page-tabs";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { NewJobForm, type CourseOption } from "@/components/admin/course-studio/new-job-form";
import { BTN_PRIMARY, CARD, ProgressBar, SpendMeter } from "@/components/admin/course-studio/ui";
import { ChevronRightIcon } from "@/components/ui/icons";
import { apiFetch } from "@/lib/api-client";
import {
  JOB_STATUS,
  formatDate,
  inr,
  isLive,
  type StudioJob,
  type StudioSettings,
  type StudioUsage,
} from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";
import type { Course, Paginated } from "@/lib/types";

export const metadata: Metadata = { title: "AI course studio" };

async function loadCourses(): Promise<CourseOption[] | null> {
  try {
    const page = await apiFetch<Paginated<Course>>("/api/admin/courses?page=1&page_size=100");
    return page.items.map((c) => ({ id: c.id, title: c.title, status: c.status }));
  } catch {
    return null;
  }
}

const STEPS = [
  { title: "Describe the course", text: "Topic, audience, level and length. The AI drafts an outline of sections, lessons and labs." },
  { title: "Edit and approve the outline", text: "Rename, reorder, add or drop lessons. Nothing else is written until you approve." },
  {
    title: "Review the draft course",
    text: "Lessons, quizzes, lab guides and narration scripts land in a draft course. Render videos when you're happy, then publish it yourself.",
  },
];

export default async function CourseStudioPage() {
  await requireRole("ADMIN");
  const [settings, usage, jobs, courses] = await Promise.all([
    apiFetch<StudioSettings>("/api/admin/course-studio/settings"),
    apiFetch<StudioUsage>("/api/admin/course-studio/usage"),
    apiFetch<StudioJob[]>("/api/admin/course-studio/jobs"),
    loadCourses(),
  ]);
  const anyLive = jobs.some((j) => isLive(j.status));

  return (
    <AdminPage
      tabs={<AdminPageTabs tabs={COURSE_STUDIO_TABS} />}
      title="AI course studio"
      description={
        <p className="max-w-3xl">
          Turn a topic into a draft course: lessons with reading text, quizzes, lab guides and narration scripts, then
          narrated videos. Text runs on the Azure credit ({settings.main_model} and {settings.light_model}) and stops itself at
          the limits below. Everything lands as a <strong className="font-medium text-foreground">draft</strong>; nothing
          publishes itself.
        </p>
      }
      actions={
        <a href="#new" className={`${BTN_PRIMARY} lg:hidden`}>
          New course with AI
        </a>
      }
    >
      <AutoRefresh active={anyLive} intervalMs={10000} />
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-1">
          <NewJobForm enabled={settings.enabled} courses={courses} />
        </div>
        <div className="order-1 flex min-w-0 flex-col gap-6 lg:order-2">
          <SpendMeter usage={usage} billingDay={settings.billing_day} />
        </div>
      </div>

      <section aria-labelledby="jobs-title" className="flex min-w-0 flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="jobs-title" className="text-lg font-semibold">
            Courses in the studio
          </h2>
          {jobs.length > 0 && <span className="text-sm text-muted">{jobs.length} total</span>}
        </div>

        {jobs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-8 sm:px-8">
            <h3 className="text-center text-base font-semibold">No AI courses yet</h3>
            <p className="mx-auto mt-1 max-w-md text-center text-sm text-muted">How it works, in three steps:</p>
            <ol className="mx-auto mt-6 grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-3 rounded-lg border border-border bg-background p-4">
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{s.title}</span>
                    <span className="mt-0.5 block text-sm text-muted">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {jobs.map((job) => {
              const meta = JOB_STATUS[job.status] ?? JOB_STATUS.failed;
              const building = job.items_total > 0;
              return (
                <li key={job.id}>
                  <Link
                    href={`/admin/course-studio/${job.id}`}
                    className={`${CARD} group flex items-center gap-3 transition-colors hover:border-accent/60`}
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="min-w-0 break-words font-semibold">{job.course_title || job.topic}</span>
                        <span className={meta.className}>
                          {meta.live && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
                          {meta.label}
                        </span>
                      </div>
                      {job.course_title && job.course_title !== job.topic && (
                        <p className="truncate text-xs text-muted">Topic: {job.topic}</p>
                      )}
                      {building && (
                        <div className="flex items-center gap-3">
                          <div className="max-w-xs flex-1">
                            <ProgressBar
                              value={job.items_done}
                              max={job.items_total}
                              tone={job.status === "done" ? "success" : "accent"}
                              label={`${job.items_done} of ${job.items_total} items done`}
                            />
                          </div>
                          <span className="shrink-0 text-xs tabular-nums text-muted">
                            {job.items_done}/{job.items_total}
                            {job.items_failed > 0 && <span className="text-danger"> · {job.items_failed} failed</span>}
                          </span>
                        </div>
                      )}
                      {job.status === "paused" && job.pause_reason && (
                        <p className="text-xs text-warning">{job.pause_reason}</p>
                      )}
                      <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted">
                        <span>Started {formatDate(job.created_at)}</span>
                        <span>
                          Cost <span className="tabular-nums text-foreground">{inr(job.cost_inr)}</span>
                        </span>
                      </p>
                    </div>
                    <ChevronRightIcon className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-foreground" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </AdminPage>
  );
}
