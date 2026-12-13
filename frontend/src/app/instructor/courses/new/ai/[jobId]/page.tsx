import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AdminPage } from "@/components/admin/admin-page";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { JobControls } from "@/components/admin/course-studio/job-controls";
import { OutlineEditor } from "@/components/admin/course-studio/outline-editor";
import { Banner, CARD, Spinner } from "@/components/admin/course-studio/ui";
import { apiFetch, apiFetchOrNotFound } from "@/lib/api-client";
import {
  JOB_STATUS,
  LEVELS,
  estimateBuildCost,
  formatDate,
  inr,
  isLive,
  jobHome,
  type StudioJobDetail,
  type StudioSettings,
} from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "New course with AI" };

/**
 * New course → Start with AI, step two: the AI writes the outline (this page
 * refreshes itself), the admin edits it and approves, and the course editor
 * opens on the Curriculum tab where each lesson shows its progress.
 */
export default async function NewCourseAIPage({ params }: { params: Promise<{ jobId: string }> }) {
  await requireRole("ADMIN");
  const { jobId } = await params;
  const [job, settings] = await Promise.all([
    apiFetchOrNotFound<StudioJobDetail>(`/api/admin/course-studio/jobs/${jobId}`),
    apiFetch<StudioSettings>("/api/admin/course-studio/settings"),
  ]);

  const home = jobHome(job);
  if (home) redirect(home);

  const meta = JOB_STATUS[job.status] ?? JOB_STATUS.failed;
  const title = job.outline?.title || job.topic;
  const level = LEVELS.find((l) => l.value === job.level)?.label;

  return (
    <AdminPage
      title={<span className="break-words">{title}</span>}
      description={
        <div className="flex flex-col gap-2">
          <nav aria-label="Breadcrumb">
            <Link href="/instructor/courses/new?ai=1" className="text-accent hover:text-accent-hover">
              ← New course
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-live="polite">
            <span className={meta.className}>
              {meta.live && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
              {meta.label}
            </span>
            {level && <span>{level}</span>}
            <span>
              {job.target_lessons} lessons × {job.target_minutes} min
            </span>
            <span>
              Spent <span className="tabular-nums text-foreground">{inr(job.cost_inr)}</span>
            </span>
            <span>Started {formatDate(job.created_at, true)}</span>
          </div>
        </div>
      }
      actions={<JobControls jobId={job.id} status={job.status} renderable={0} renderEnabled={settings.render_enabled} approved={false} />}
    >
      <AutoRefresh active={isLive(job.status)} />

      {job.status === "paused" && (
        <Banner tone="warning">
          <strong className="font-semibold">{job.pause_reason ? `Paused: ${job.pause_reason}` : "Paused."}</strong> Press Resume to
          carry on.
        </Banner>
      )}
      {job.error && (job.status === "failed" || job.status === "cancelled") && (
        <Banner tone="danger">
          <strong className="font-semibold">{job.status === "failed" ? "The outline couldn't be written." : "Cancelled."}</strong>{" "}
          {job.error}
        </Banner>
      )}
      {!settings.enabled && job.status !== "cancelled" && (
        <Banner tone="warning">
          The studio is switched off, so this outline waits.{" "}
          <Link href="/admin/course-studio/settings" className="font-medium underline">
            Turn it on in Settings
          </Link>
          .
        </Banner>
      )}

      {job.status === "outlining" && (
        <div className={`${CARD} flex flex-col gap-4`}>
          <div className="flex items-center gap-3" role="status">
            <Spinner />
            <div>
              <h2 className="text-base font-semibold">The AI is drafting the outline…</h2>
              <p className="text-sm text-muted">Usually under a minute. This page updates itself; you can leave and come back.</p>
            </div>
          </div>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
            <dt className="text-muted">Topic</dt>
            <dd className="break-words">{job.topic}</dd>
            {job.audience && (
              <>
                <dt className="text-muted">Audience</dt>
                <dd className="break-words">{job.audience}</dd>
              </>
            )}
            {job.notes && (
              <>
                <dt className="text-muted">Notes</dt>
                <dd className="whitespace-pre-line break-words">{job.notes}</dd>
              </>
            )}
          </dl>
        </div>
      )}

      {job.status === "outline_ready" && job.outline && (
        <>
          <Banner tone="info">
            <strong className="font-semibold">Review the outline.</strong>{" "}
            <span className="text-muted">
              Edit anything, then Approve and build. The course editor opens next and shows each lesson as it is written. The
              course stays a draft until you publish it.
            </span>
          </Banner>
          <OutlineEditor jobId={job.id} outline={job.outline} estimate={estimateBuildCost(job.outline, settings)} />
        </>
      )}

      {job.status === "cancelled" && (
        <p className="text-sm text-muted">
          This outline was cancelled.{" "}
          <Link href="/instructor/courses/new?ai=1" className="text-accent underline hover:text-accent-hover">
            Start a new course with AI
          </Link>
          .
        </p>
      )}
      {job.status === "failed" && (
        <p className="text-sm text-muted">
          Write the outline again, or delete this and{" "}
          <Link href="/instructor/courses/new?ai=1" className="text-accent underline hover:text-accent-hover">
            start afresh
          </Link>{" "}
          with a clearer topic or notes.
        </p>
      )}
    </AdminPage>
  );
}
