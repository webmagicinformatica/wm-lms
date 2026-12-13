"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import { applyDomainsProposalAction } from "@/app/admin/certifications/ai-actions";
import { discardPathProposalAction, startPathProposalAction } from "@/app/admin/learning-paths/ai-actions";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { ConfirmDialog } from "@/components/admin/course-studio/confirm-dialog";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, ProgressBar } from "@/components/admin/course-studio/ui";
import { Banner, FIELD, PanelHeader, PausedBanner, ProposalChip, ProposalMeta, WorkingCard } from "@/components/admin/path-ai/parts";
import { BookOpenIcon, ExternalLinkIcon, LayersIcon, SparkleIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import {
  CHIP_CLASS,
  aiSectionHref,
  formatWeight,
  isPaused,
  isProposalLive,
  lessonEditHref,
  weightNumber,
  type DomainsProposal,
  type MappedDomain,
  type Proposal,
} from "@/lib/path-ai";
import type { CertificationExamDomain } from "@/lib/types";

export type CourseChoice = { id: string; title: string; onTrack: boolean };

/** "Add section with AI" for an uncovered domain: pick a course, then open it in the course editor (8b). */
function AddSection({ domain, courses }: { domain: string; courses: CourseChoice[] }) {
  const router = useRouter();
  const id = useId();
  const [courseId, setCourseId] = useState(courses.find((c) => c.onTrack)?.id ?? courses[0]?.id ?? "");
  if (courses.length === 0) return null;
  const track = courses.filter((c) => c.onTrack);
  const other = courses.filter((c) => !c.onTrack);
  return (
    <form
      className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center"
      onSubmit={(e) => {
        e.preventDefault();
        if (courseId) router.push(aiSectionHref(courseId));
      }}
    >
      <label htmlFor={id} className="sr-only">
        Course to add a section on “{domain}” to
      </label>
      <select id={id} className={`${FIELD} sm:max-w-64`} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
        {track.length > 0 && (
          <optgroup label="On this track">
            {track.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </optgroup>
        )}
        {other.length > 0 && (
          <optgroup label="Other courses">
            {other.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      <button type="submit" className={`${BTN_SECONDARY} shrink-0`} disabled={!courseId}>
        <SparkleIcon className="h-4 w-4" /> Add section with AI
      </button>
    </form>
  );
}

function DomainRow({ d, courses }: { d: MappedDomain; courses: CourseChoice[] }) {
  return (
    <li
      className={`grid min-w-0 grid-cols-1 gap-3 border-b border-border px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,1fr)_5rem_minmax(0,1.4fr)] md:items-start border-l-4 ${
        d.uncovered ? "border-l-warning bg-warning/5" : "border-l-transparent"
      }`}
    >
      <div className="flex min-w-0 flex-wrap items-baseline gap-2">
        <span className="min-w-0 break-words text-sm font-semibold">{d.name}</span>
        <span className="text-sm tabular-nums text-muted md:hidden">· {formatWeight(d.weight)}</span>
      </div>
      <div className="hidden text-sm tabular-nums md:block md:text-right">{formatWeight(d.weight)}</div>
      <div className="flex min-w-0 flex-col gap-2">
        {d.uncovered || d.covered_by.length === 0 ? (
          <>
            <span className={`${CHIP_CLASS.warn} w-fit`}>Not covered by any course</span>
            <AddSection domain={d.name} courses={courses} />
          </>
        ) : (
          <ul className="flex flex-col gap-1">
            {d.covered_by.map((c, i) => (
              <li key={`${c.course_id}-${c.lesson_id ?? i}`}>
                <Link
                  href={lessonEditHref(c.course_id, c.lesson_id)}
                  className="group inline-flex min-h-10 items-start gap-2 py-1 text-sm hover:text-accent md:min-h-0"
                >
                  {c.lesson_id ? (
                    <BookOpenIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
                  ) : (
                    <LayersIcon className="mt-0.5 h-4 w-4 shrink-0 text-muted group-hover:text-accent" />
                  )}
                  <span className="min-w-0 break-words">
                    <span className="font-medium underline-offset-2 group-hover:underline">{c.lesson_title ?? c.course_title}</span>
                    {c.lesson_title && <span className="block text-xs text-muted">{c.course_title}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

/**
 * Certification "Exam domains" panel: Map with AI lists the official domains
 * and weights (with the source to check), the course or lesson that covers
 * each one, and flags the uncovered ones. Save domains writes names and
 * weights to the certification. Render with key={`${latest?.id}:${latest?.status}`}.
 */
export function DomainsPanel({
  certificationId,
  latest,
  current,
  courses,
}: {
  certificationId: string;
  latest: Proposal<DomainsProposal> | null;
  current: CertificationExamDomain[];
  courses: CourseChoice[];
}) {
  const router = useRouter();
  const toast = useToast();
  const uid = useId();
  const [busy, setBusy] = useState<"start" | "apply" | "discard" | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const ready = latest?.status === "ready" && latest.proposal ? latest.proposal : null;
  const live = latest ? isProposalLive(latest.status) : false;

  async function start() {
    setBusy("start");
    const r = await startPathProposalAction({ kind: "certification", action: "domains", target_id: certificationId });
    setBusy(null);
    if (toast.fromResult(r, "Mapping the exam domains.")) router.refresh();
  }

  async function apply() {
    if (!latest) return;
    setBusy("apply");
    const r = await applyDomainsProposalAction(latest.id, certificationId);
    setBusy(null);
    if (toast.fromResult(r, "Domains saved. Set “Facts last checked on” on Exam details once you've checked them.")) router.refresh();
  }

  async function discard() {
    if (!latest) return;
    setBusy("discard");
    const r = await discardPathProposalAction(latest.id, "certification", certificationId);
    setBusy(null);
    setDiscardOpen(false);
    if (toast.fromResult(r, "Domain map discarded.")) router.refresh();
  }

  const domains = ready?.domains ?? [];
  const covered = domains.filter((d) => !d.uncovered && d.covered_by.length > 0).length;
  const total = domains.reduce((s, d) => s + (weightNumber(d.weight) ?? 0), 0);
  const titleOf = new Map(courses.map((c) => [c.id, c.title]));
  const canStart = !latest || !["queued", "running", "ready"].includes(latest.status);

  return (
    <section aria-labelledby={`${uid}-title`} className="flex min-w-0 flex-col gap-4">
      <AutoRefresh active={live} intervalMs={4000} />
      <div className={`${CARD} flex flex-col gap-4`}>
        <PanelHeader
          id={`${uid}-title`}
          icon={<SparkleIcon className="h-5 w-5" />}
          title="Exam domains"
          aside={
            <>
              {latest && <ProposalChip proposal={latest} />}
              {canStart && (
                <button type="button" onClick={start} disabled={busy !== null} className={BTN_PRIMARY}>
                  <SparkleIcon className="h-4 w-4" />
                  {busy === "start" ? "Starting…" : current.length > 0 ? "Map again with AI" : "Map with AI"}
                </button>
              )}
            </>
          }
        >
          The AI finds the official exam domains and weights, then matches each to the course or lesson that covers it,
          from real lesson titles. Uncovered domains are flagged.
        </PanelHeader>
        {latest && <ProposalMeta proposal={latest} />}
        {latest?.status === "failed" && (
          <Banner tone="danger">
            <strong className="font-semibold">The AI couldn&apos;t finish.</strong> {latest.error ?? "Please try again."}
          </Banner>
        )}

        {!ready && !live && (
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Saved now</h3>
            {current.length === 0 ? (
              <p className="text-sm text-muted">No exam domains yet.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-background">
                {current.map((d, i) => (
                  <li key={i} className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2 text-sm">
                    <span className="min-w-0 flex-1 break-words font-medium">{d.name}</span>
                    <span className="tabular-nums text-muted">{formatWeight(d.weight_percent)}</span>
                    {d.course_id && (
                      <span className="basis-full text-xs text-muted">Covered in {titleOf.get(d.course_id) ?? "a course"}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {latest && <PausedBanner proposal={latest} />}
      {live && !isPaused(latest) && <WorkingCard title="The AI is reading the exam guide and your lessons…" />}

      {ready && (
        <>
          <div className={`${CARD} flex flex-col gap-3`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm">
                <strong className="font-semibold tabular-nums">
                  {covered} of {domains.length}
                </strong>{" "}
                domains covered
              </p>
              <p className={`text-xs tabular-nums ${Math.round(total) === 100 ? "text-muted" : "text-warning"}`}>
                Weights add up to {formatWeight(total)}
              </p>
            </div>
            <ProgressBar
              value={covered}
              max={Math.max(1, domains.length)}
              tone={covered === domains.length ? "success" : "warning"}
              label={`${covered} of ${domains.length} domains covered`}
            />
            {ready.source_url ? (
              <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
                <span>Source:</span>
                <a
                  href={ready.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 min-w-0 items-center gap-1 break-all text-accent underline hover:text-accent-hover md:min-h-0"
                >
                  {ready.source_url}
                  <ExternalLinkIcon className="h-3.5 w-3.5 shrink-0" />
                </a>
              </p>
            ) : (
              <p className="text-sm text-warning">The AI gave no source. Check the domains against the official exam guide.</p>
            )}
            <p className="text-xs text-muted">
              Check names and weights against the source before saving. Saving doesn&apos;t set “Facts last checked on”; do
              that on Exam details once you have.
            </p>
          </div>

          <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-surface">
            <div className="hidden grid-cols-[minmax(0,1fr)_5rem_minmax(0,1.4fr)] gap-3 border-b border-l-4 border-border border-l-transparent bg-background px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted md:grid">
              <span>Domain</span>
              <span className="text-right">Weight</span>
              <span>Covered by</span>
            </div>
            {domains.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">The AI found no domains.</p>
            ) : (
              <ul>
                {domains.map((d, i) => (
                  <DomainRow key={`${d.name}-${i}`} d={d} courses={courses} />
                ))}
              </ul>
            )}
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:flex-row sm:items-center sm:px-8">
            <p className="min-w-0 flex-1 text-sm text-muted">
              {current.length > 0
                ? `Saving replaces the ${current.length === 1 ? "domain" : `${current.length} domains`} saved on Exam details.`
                : "Saving adds these domains to Exam details."}
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                className={`${BTN_SECONDARY} flex-1 sm:flex-none`}
                onClick={() => setDiscardOpen(true)}
                disabled={busy !== null}
              >
                Discard
              </button>
              <button
                type="button"
                className={`${BTN_PRIMARY} flex-1 sm:flex-none`}
                onClick={apply}
                disabled={busy !== null || domains.length === 0}
              >
                {busy === "apply" ? "Saving…" : "Save domains"}
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={discardOpen}
        title="Discard this domain map?"
        confirmLabel="Discard"
        pendingLabel="Discarding…"
        tone="danger"
        pending={busy === "discard"}
        onConfirm={discard}
        onCancel={() => setDiscardOpen(false)}
      >
        <p>The saved exam domains stay as they are.</p>
      </ConfirmDialog>
    </section>
  );
}
