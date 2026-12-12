import type { Metadata } from "next";
import Link from "next/link";

import { AdminPage } from "@/components/admin/admin-page";
import { AdminPageTabs, COURSE_STUDIO_TABS } from "@/components/admin/admin-page-tabs";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { ItemActions, JobControls } from "@/components/admin/course-studio/job-controls";
import { OutlineEditor } from "@/components/admin/course-studio/outline-editor";
import { CARD, ProgressBar } from "@/components/admin/course-studio/ui";
import { BeakerIcon, ExternalLinkIcon, PlayCircleIcon } from "@/components/ui/icons";
import { apiFetch, apiFetchOrNotFound } from "@/lib/api-client";
import {
  ITEM_STATUS,
  JOB_STATUS,
  LEVELS,
  NEUTRAL_CHIP,
  RENDER_STATUS,
  estimateBuildCost,
  formatDate,
  formatSeconds,
  inr,
  isLive,
  renderableItems,
  stepLabel,
  type StudioItem,
  type StudioJobDetail,
  type StudioSettings,
} from "@/lib/course-studio";
import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "AI course studio" };

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-accent border-t-transparent"
    />
  );
}

function Banner({ tone, children }: { tone: "warning" | "danger" | "info"; children: React.ReactNode }) {
  const cls = {
    warning: "border-warning/30 bg-warning/10 text-warning",
    danger: "border-danger/30 bg-danger/10 text-danger",
    info: "border-border bg-surface text-foreground",
  }[tone];
  return (
    <div role={tone === "info" ? "status" : "alert"} className={`rounded-lg border px-4 py-3 text-sm ${cls}`}>
      {children}
    </div>
  );
}

function ItemRow({
  jobId,
  item,
  index,
  jobStatus,
  renderEnabled,
}: {
  jobId: string;
  item: StudioItem;
  index: number;
  jobStatus: StudioJobDetail["status"];
  renderEnabled: boolean;
}) {
  const status = ITEM_STATUS[item.status] ?? ITEM_STATUS.queued;
  const render = RENDER_STATUS[item.render_status] ?? RENDER_STATUS.none;
  const step = item.status !== "done" ? stepLabel(item.step) : null;
  const Icon = item.kind === "lab" ? BeakerIcon : PlayCircleIcon;
  const seconds = formatSeconds(item.video_seconds);

  return (
    <li className="flex min-w-0 flex-col gap-2 border-b border-border px-4 py-3 last:border-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="mt-0.5 w-5 shrink-0 text-right text-xs tabular-nums text-muted">{index}</span>
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Link
            href={`/admin/course-studio/${jobId}/items/${item.id}`}
            className="break-words text-sm font-medium text-foreground hover:text-accent hover:underline"
          >
            {item.title}
          </Link>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={status.className}>
              {item.status === "running" && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
              {status.label}
            </span>
            {step && <span className={NEUTRAL_CHIP}>Next: {step}</span>}
            {item.kind === "lesson" && item.render_status !== "none" && (
              <span className={render.className}>
                {render.label}
                {item.render_status === "done" && seconds ? ` · ${seconds}` : ""}
              </span>
            )}
            {item.kind === "lab" && <span className={NEUTRAL_CHIP}>Lab</span>}
            {item.attempts > 1 && <span className="text-xs text-muted">{item.attempts} attempts</span>}
            <span className="text-xs tabular-nums text-muted">{inr(item.cost_inr)}</span>
          </div>
          {item.error && item.status === "failed" && <p className="break-words text-xs text-danger">{item.error}</p>}
          {item.render_error && item.render_status === "failed" && (
            <p className="break-words text-xs text-danger">Video: {item.render_error}</p>
          )}
        </div>
      </div>
      <div className="pl-8 sm:pl-0">
        <ItemActions jobId={jobId} item={item} jobStatus={jobStatus} renderEnabled={renderEnabled} />
      </div>
    </li>
  );
}

export default async function CourseStudioJobPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN");
  const { id } = await params;
  const [job, settings] = await Promise.all([
    apiFetchOrNotFound<StudioJobDetail>(`/api/admin/course-studio/jobs/${id}`),
    apiFetch<StudioSettings>("/api/admin/course-studio/settings"),
  ]);

  const meta = JOB_STATUS[job.status] ?? JOB_STATUS.failed;
  const title = job.course_title || job.outline?.title || job.topic;
  const items = [...job.items].sort((a, b) => a.section_index - b.section_index || a.position - b.position);
  const sections = new Map<number, StudioItem[]>();
  for (const item of items) sections.set(item.section_index, [...(sections.get(item.section_index) ?? []), item]);
  const renderable = renderableItems(items).length;
  const renderingNow = items.some((i) => i.render_status === "queued" || i.render_status === "rendering");
  const level = LEVELS.find((l) => l.value === job.level)?.label;
  const showBuild = items.length > 0 && job.status !== "outline_ready" && job.status !== "outlining";

  return (
    <AdminPage
      tabs={<AdminPageTabs tabs={COURSE_STUDIO_TABS} />}
      title={<span className="break-words">{title}</span>}
      description={
        <div className="flex flex-col gap-2">
          <nav aria-label="Breadcrumb">
            <Link href="/admin/course-studio" className="text-accent hover:text-accent-hover">
              ← All studio courses
            </Link>
          </nav>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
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
      actions={
        <JobControls
          jobId={job.id}
          status={job.status}
          renderable={renderable}
          renderEnabled={settings.render_enabled}
          approved={items.length > 0}
        />
      }
    >
      <AutoRefresh active={isLive(job.status) || renderingNow} />

      {job.status === "paused" && (
        <Banner tone="warning">
          <strong className="font-semibold">
            {job.pause_reason
              ? /^paused/i.test(job.pause_reason)
                ? job.pause_reason
                : `Paused: ${job.pause_reason}`
              : "Paused."}
          </strong>{" "}
          Nothing is lost; press Resume to carry on from the next step.
          {/limit/i.test(job.pause_reason ?? "") && (
            <>
              {" "}A job over a limit pauses again until the limit resets or you raise it in{" "}
              <Link href="/admin/course-studio/settings" className="font-medium underline">
                Studio settings
              </Link>
              .
            </>
          )}
        </Banner>
      )}
      {job.error && (job.status === "failed" || job.status === "cancelled") && (
        <Banner tone="danger">
          <strong className="font-semibold">{job.status === "failed" ? "This job failed." : "Cancelled."}</strong> {job.error}
        </Banner>
      )}
      {!settings.enabled && job.status !== "done" && job.status !== "cancelled" && (
        <Banner tone="warning">
          The studio is switched off, so this job waits.{" "}
          <Link href="/admin/course-studio/settings" className="font-medium underline">
            Turn it on in Studio settings
          </Link>
          .
        </Banner>
      )}

      {job.status === "outlining" && (
        <div className={`${CARD} flex flex-col gap-4`}>
          <div className="flex items-center gap-3">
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
              Edit anything, then Approve and build. Lessons are only written after you approve, and the course stays a draft
              until you publish it.
            </span>
          </Banner>
          <OutlineEditor jobId={job.id} outline={job.outline} estimate={estimateBuildCost(job.outline, settings)} />
        </>
      )}

      {showBuild && (
        <>
          <section className={`${CARD} flex flex-col gap-3`} aria-labelledby="progress-title">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="progress-title" className="text-base font-semibold">
                {job.status === "done" ? "All items written" : job.status === "building" ? "Writing the course…" : "Progress"}
              </h2>
              <span className="text-sm tabular-nums text-muted">
                {job.items_done} of {job.items_total} done
                {job.items_failed > 0 && <span className="text-danger"> · {job.items_failed} failed</span>}
              </span>
            </div>
            <ProgressBar
              value={job.items_done}
              max={job.items_total}
              tone={job.status === "done" ? "success" : job.status === "paused" ? "warning" : "accent"}
              label="Items written"
            />
            <div className="flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <p className="text-muted">
                {job.status === "building"
                  ? "One step at a time; this page updates itself. Failed items can be retried once the rest are done."
                  : job.status === "done"
                    ? "Review the lessons, render the videos, then publish the course from the course editor when you're happy."
                    : "Open any item to read what the AI wrote."}
              </p>
              {job.course_id && (
                <Link
                  href={`/instructor/courses/${job.course_id}/edit`}
                  className="inline-flex items-center gap-1.5 font-medium text-accent hover:text-accent-hover"
                >
                  Open the draft course <ExternalLinkIcon className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            {!settings.render_enabled && renderable > 0 && (
              <p className="text-xs text-muted">
                Video rendering is off.{" "}
                <Link href="/admin/course-studio/settings#render" className="text-accent underline hover:text-accent-hover">
                  Set it up in Studio settings
                </Link>{" "}
                to turn scripts into narrated videos.
              </p>
            )}
          </section>

          {[...sections.entries()].map(([sectionIndex, sectionItems]) => (
            <section key={sectionIndex} aria-labelledby={`section-${sectionIndex}`} className="flex min-w-0 flex-col gap-2">
              <h2 id={`section-${sectionIndex}`} className="text-sm font-semibold">
                <span className="text-muted">Section {sectionIndex + 1}</span>
                {job.outline?.sections?.[sectionIndex]?.title && <> · {job.outline.sections[sectionIndex].title}</>}
              </h2>
              <ol className="overflow-hidden rounded-xl border border-border bg-surface">
                {sectionItems.map((item) => (
                  <ItemRow
                    key={item.id}
                    jobId={job.id}
                    item={item}
                    index={items.indexOf(item) + 1}
                    jobStatus={job.status}
                    renderEnabled={settings.render_enabled}
                  />
                ))}
              </ol>
            </section>
          ))}
        </>
      )}

      {job.status === "cancelled" && items.length === 0 && (
        <p className="text-sm text-muted">This job was cancelled before any lessons were written.</p>
      )}
      {job.status === "failed" && items.length === 0 && (
        <p className="text-sm text-muted">
          No lessons were written. Write the outline again, or delete this job and start afresh from the{" "}
          <Link href="/admin/course-studio#new" className="text-accent underline hover:text-accent-hover">
            studio
          </Link>{" "}
          with a clearer topic or notes.
        </p>
      )}
    </AdminPage>
  );
}
