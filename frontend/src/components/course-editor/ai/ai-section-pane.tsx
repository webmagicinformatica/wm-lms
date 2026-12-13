import { OutlineEditor } from "@/components/admin/course-studio/outline-editor";
import { Banner, Spinner } from "@/components/admin/course-studio/ui";
import { PaneHeading } from "@/components/course-editor/pane-heading";
import { SparkleIcon } from "@/components/ui/icons";
import { JOB_STATUS, countItems, inr, num, type Money, type SectionJob } from "@/lib/course-studio";

import { SectionBriefForm, SectionJobControls } from "./section-ai-controls";

const card = "flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4 shadow-sm";

function StatusChip({ job }: { job: SectionJob }) {
  const meta = JOB_STATUS[job.status] ?? JOB_STATUS.failed;
  return (
    <span className={meta.className}>
      {meta.live && <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />}
      {meta.label}
    </span>
  );
}

function JobCard({ courseId, job, perLesson }: { courseId: string; job: SectionJob; perLesson: Money }) {
  const header = (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <StatusChip job={job} />
        {num(job.cost_inr) > 0 && <span className="text-xs tabular-nums text-muted">Spent {inr(job.cost_inr)}</span>}
      </div>
      <p className="break-words text-sm">
        <span className="text-muted">Brief: </span>
        {job.brief}
      </p>
    </div>
  );

  if (job.status === "outline_ready" && job.outline) {
    const counts = countItems(job.outline);
    const est = num(perLesson) * (counts.lessons + counts.labs);
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <div className={card}>
          {header}
          <p className="text-sm text-muted">
            Edit the section title and its lessons, then approve. Nothing is added to the course until each lesson is written.
          </p>
          <SectionJobControls courseId={courseId} jobId={job.id} canRetry={false} />
        </div>
        <OutlineEditor jobId={job.id} outline={job.outline} estimate={est > 0 ? { low: est, high: est } : null} flow="section" />
      </div>
    );
  }

  if (job.status === "outlining") {
    return (
      <div className={card}>
        <div className="flex items-center gap-3" role="status">
          <Spinner />
          <div className="min-w-0">
            <p className="text-sm font-semibold">The AI is drafting the section outline…</p>
            <p className="text-xs text-muted">Usually under a minute. This pane updates itself.</p>
          </div>
        </div>
        {header}
      </div>
    );
  }

  if (job.status === "failed" || job.status === "outline_ready") {
    return (
      <div className={card}>
        {header}
        <Banner tone="danger">{job.error || "The outline couldn't be written."}</Banner>
        <SectionJobControls courseId={courseId} jobId={job.id} canRetry />
      </div>
    );
  }

  // Approved: building or paused. Progress is in the banner above the curriculum.
  return (
    <div className={card}>
      {header}
      <p className="text-sm text-muted">
        {job.status === "paused"
          ? "Paused. A spend-limit pause resumes by itself; otherwise resume it from the AI banner above the curriculum."
          : "Approved. The section appears at the end of the curriculum with its first lesson, and each lesson appears when it is written."}
      </p>
    </div>
  );
}

/**
 * Curriculum tab, `?item=ai-section` (admin, studio on): open section jobs
 * (outline being written, outline to review and approve, or being built)
 * and the brief for a new one.
 */
export function AISectionPane({ courseId, jobs, perLesson }: { courseId: string; jobs: SectionJob[]; perLesson: Money }) {
  const waiting = jobs.some((j) => j.status === "outlining" || j.status === "outline_ready");
  return (
    <section aria-label="Add section with AI" className="flex min-w-0 flex-col gap-4">
      <div className={card}>
        <div className="flex min-w-0 items-start gap-3">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/15">
            <SparkleIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-muted">AI · new section at the end of the course</p>
            <PaneHeading itemKey="ai-section">Add section with AI</PaneHeading>
            <p className="mt-1 text-sm text-muted">
              Describe the section and how many lessons it needs. The AI drafts an outline for you to edit; once you approve, it
              writes each lesson and adds it to the course as it is done, so learners never see empty lessons.
            </p>
          </div>
        </div>
      </div>

      {jobs.map((job) => (
        <JobCard key={job.id} courseId={courseId} job={job} perLesson={perLesson} />
      ))}

      {waiting ? (
        <details className="min-w-0 rounded-lg border border-border bg-surface px-4 py-2 shadow-sm open:pb-4">
          <summary className="flex min-h-10 cursor-pointer items-center text-sm font-semibold marker:text-muted">
            Start another section with AI
          </summary>
          <div className="pt-2">
            <SectionBriefForm courseId={courseId} />
          </div>
        </details>
      ) : (
        <div className={card}>
          <h3 className="text-sm font-semibold">Describe the section</h3>
          <SectionBriefForm courseId={courseId} />
        </div>
      )}
    </section>
  );
}
