"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";

import {
  applyImproveProposalAction,
  discardPathProposalAction,
  startPathProposalAction,
} from "@/app/admin/learning-paths/ai-actions";
import { AutoRefresh } from "@/components/admin/course-studio/auto-refresh";
import { ConfirmDialog } from "@/components/admin/course-studio/confirm-dialog";
import { MarkdownView } from "@/components/admin/course-studio/markdown-view";
import { BTN_PRIMARY, BTN_SECONDARY, CARD } from "@/components/admin/course-studio/ui";
import { Banner, FIELD, PanelHeader, PausedBanner, ProposalChip, ProposalMeta, WorkingCard } from "@/components/admin/path-ai/parts";
import { SparkleIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/course-studio";
import {
  IMPROVE_FIELDS,
  KIND_META,
  isPaused,
  isProposalLive,
  suggestedFields,
  type Faq,
  type ImproveField,
  type ImproveFields,
  type ImproveProposal,
  type PathKind,
  type Proposal,
} from "@/lib/path-ai";

export type CurrentCopy = Required<{ [K in ImproveField]: ImproveFields[K] }>;
export type CurrentCourse = { course_id: string; title: string; stage: string | null };

function Empty() {
  return <p className="text-sm italic text-muted">Empty</p>;
}

/** A saved description (sanitised HTML) as plain text, for side-by-side reading. */
function htmlToText(html: string): string {
  return html
    .replace(/<(br|\/p|\/li|\/h[1-6]|\/tr|\/blockquote)\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * One field's value, as text, a bullet list or question/answer pairs. The
 * description is stored as HTML ("now") and suggested as Markdown, so each
 * side is shown readably rather than as raw markup.
 */
function FieldValue({
  field,
  value,
  side,
}: {
  field: ImproveField;
  value: ImproveFields[ImproveField] | undefined;
  side: "now" | "suggested";
}) {
  if (value === null || value === undefined || (Array.isArray(value) && value.length === 0) || value === "") return <Empty />;
  if (field === "description" && typeof value === "string") {
    if (side === "suggested") return <MarkdownView source={value} />;
    const text = htmlToText(value);
    return text ? <p className="whitespace-pre-line break-words text-sm">{text}</p> : <Empty />;
  }
  if (field === "faqs") {
    return (
      <dl className="flex flex-col gap-2 text-sm">
        {(value as Faq[]).map((f, i) => (
          <div key={i}>
            <dt className="font-medium">{f.question}</dt>
            <dd className="text-muted">{f.answer}</dd>
          </div>
        ))}
      </dl>
    );
  }
  if (Array.isArray(value)) {
    return (
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
        {(value as string[]).map((v, i) => (
          <li key={i}>{v}</li>
        ))}
      </ul>
    );
  }
  return <p className="whitespace-pre-line break-words text-sm">{String(value)}</p>;
}

function OrderList({ rows, highlight }: { rows: CurrentCourse[]; highlight?: (row: CurrentCourse, i: number) => boolean }) {
  if (rows.length === 0) return <Empty />;
  return (
    <ol className="flex flex-col gap-1.5">
      {rows.map((r, i) => {
        const moved = highlight?.(r, i) ?? false;
        return (
          <li
            key={`${r.course_id}-${i}`}
            className={`flex min-w-0 items-start gap-2 rounded-md px-2 py-1.5 text-sm ${moved ? "bg-accent/10" : ""}`}
          >
            <span className="w-5 shrink-0 text-right text-xs tabular-nums text-muted">{i + 1}.</span>
            <span className="min-w-0">
              <span className="block break-words">{r.title}</span>
              {r.stage && <span className="block text-xs text-muted">{r.stage}</span>}
            </span>
            {moved && <span className="sr-only">(changed)</span>}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * "Improve with AI" on an existing learning path or certification: current
 * vs suggested per field with Keep, the suggested order and the gaps. Only
 * kept fields (and the order, when ticked) are saved. Render it with
 * key={`${latest?.id}:${latest?.status}`} so the ticks reset for a new proposal.
 */
export function ImprovePanel({
  kind,
  targetId,
  latest,
  current,
  currentOrder,
  fields,
}: {
  kind: PathKind;
  targetId: string;
  latest: Proposal<ImproveProposal> | null;
  current: Partial<CurrentCopy>;
  currentOrder: CurrentCourse[];
  /** Copy fields this kind has (certifications have no audience, prerequisites or outcomes). */
  fields: ImproveField[];
}) {
  const router = useRouter();
  const toast = useToast();
  const uid = useId();
  const meta = KIND_META[kind];
  const ready = latest?.status === "ready" && latest.proposal ? latest.proposal : null;
  const shown = suggestedFields(ready?.fields).filter((f) => fields.includes(f));
  const hasOrder = (ready?.order ?? []).length > 0;

  const [keep, setKeep] = useState<Set<ImproveField>>(() => new Set(shown));
  const [useOrder, setUseOrder] = useState(hasOrder);
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState<"start" | "apply" | "discard" | null>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  async function start() {
    setBusy("start");
    const r = await startPathProposalAction({ kind, action: "improve", target_id: targetId, goal: focus });
    setBusy(null);
    if (!toast.fromResult(r, "Asked the AI for suggestions.")) return;
    setFocus("");
    router.refresh();
  }

  async function apply() {
    if (!latest) return;
    setBusy("apply");
    const r = await applyImproveProposalAction(latest.id, kind, targetId, { keep: [...keep], order: hasOrder && useOrder });
    setBusy(null);
    if (!toast.fromResult(r, "Suggestions saved.")) return;
    router.refresh();
  }

  async function discard() {
    if (!latest) return;
    setBusy("discard");
    const r = await discardPathProposalAction(latest.id, kind, targetId);
    setBusy(null);
    setDiscardOpen(false);
    if (!toast.fromResult(r, "Suggestions discarded.")) return;
    router.refresh();
  }

  const live = latest ? isProposalLive(latest.status) : false;
  const keptCount = keep.size + (hasOrder && useOrder ? 1 : 0);
  const currentIndex = new Map(currentOrder.map((c, i) => [c.course_id, i]));

  const startForm = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        <span className="font-medium">Anything to focus on? (optional)</span>
        <input
          className={FIELD}
          value={focus}
          maxLength={300}
          onChange={(e) => setFocus(e.target.value)}
          placeholder={kind === "certification" ? "e.g. Line up with the 2025 exam guide" : "e.g. Make it friendlier for freshers"}
        />
      </label>
      <button type="button" onClick={start} disabled={busy !== null} className={`${BTN_PRIMARY} sm:w-fit`}>
        <SparkleIcon className="h-4 w-4" />
        {busy === "start" ? "Starting…" : "Suggest improvements"}
      </button>
    </div>
  );

  return (
    <section aria-labelledby={`${uid}-title`} className="flex min-w-0 flex-col gap-4">
      <AutoRefresh active={live} intervalMs={4000} />
      <div className={`${CARD} flex flex-col gap-4`}>
        <PanelHeader
          id={`${uid}-title`}
          icon={<SparkleIcon className="h-5 w-5" />}
          title="Improve with AI"
          aside={latest && <ProposalChip proposal={latest} />}
        >
          The AI reads this {meta.noun} and its courses, then suggests better copy, a clearer order and the gaps. You pick
          what to keep; nothing changes until you apply.
        </PanelHeader>
        {latest && <ProposalMeta proposal={latest} />}
        {(!latest || latest.status === "applied" || latest.status === "discarded" || latest.status === "failed") && (
          <>
            {latest?.status === "applied" && (
              <p className="text-sm text-muted">Last suggestions applied ({formatDate(latest.created_at, true)}).</p>
            )}
            {latest?.status === "failed" && (
              <Banner tone="danger">
                <strong className="font-semibold">The AI couldn&apos;t finish.</strong> {latest.error ?? "Please try again."}
              </Banner>
            )}
            {startForm}
          </>
        )}
      </div>

      {latest && <PausedBanner proposal={latest} />}
      {live && !isPaused(latest) && <WorkingCard title="The AI is reviewing this page and its courses…" />}

      {latest?.status === "ready" && ready && (
        <>
          {shown.length === 0 && !hasOrder && (ready.gaps ?? []).length === 0 && (
            <Banner tone="info">The AI had nothing to change. You can discard this.</Banner>
          )}

          {shown.map((field) => {
            const label = IMPROVE_FIELDS.find((f) => f.key === field)?.label ?? field;
            const kept = keep.has(field);
            return (
              <article
                key={field}
                aria-labelledby={`${uid}-${field}`}
                className={`${CARD} flex min-w-0 flex-col gap-3 transition-colors ${kept ? "border-accent/50" : ""}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id={`${uid}-${field}`} className="text-sm font-semibold">
                    {label}
                  </h3>
                  <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-background">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[var(--accent)]"
                      checked={kept}
                      onChange={(e) =>
                        setKeep((prev) => {
                          const next = new Set(prev);
                          if (e.target.checked) next.add(field);
                          else next.delete(field);
                          return next;
                        })
                      }
                    />
                    Keep
                    <span className="sr-only"> the suggested {label}</span>
                  </label>
                </div>
                <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="min-w-0 rounded-lg border border-border bg-background p-3">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Now</p>
                    <FieldValue field={field} value={current[field]} side="now" />
                  </div>
                  <div className={`min-w-0 rounded-lg border p-3 ${kept ? "border-accent/40 bg-accent/5" : "border-border bg-background opacity-70"}`}>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-accent">Suggested</p>
                    <FieldValue field={field} value={ready.fields[field]} side="suggested" />
                  </div>
                </div>
              </article>
            );
          })}

          {hasOrder && (
            <article aria-labelledby={`${uid}-order`} className={`${CARD} flex min-w-0 flex-col gap-3 ${useOrder ? "border-accent/50" : ""}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id={`${uid}-order`} className="text-sm font-semibold">
                  Course order and {kind === "certification" ? "steps" : "stages"}
                </h3>
                <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-background">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--accent)]"
                    checked={useOrder}
                    onChange={(e) => setUseOrder(e.target.checked)}
                  />
                  Use this order
                </label>
              </div>
              <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
                <div className="min-w-0 rounded-lg border border-border bg-background p-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Now</p>
                  <OrderList rows={currentOrder} />
                </div>
                <div className={`min-w-0 rounded-lg border p-3 ${useOrder ? "border-accent/40 bg-accent/5" : "border-border bg-background opacity-70"}`}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-accent">Suggested</p>
                  <OrderList
                    rows={ready.order}
                    highlight={(r, i) => {
                      const was = currentIndex.get(r.course_id);
                      return was !== i || (currentOrder[was]?.stage ?? null) !== (r.stage ?? null);
                    }}
                  />
                </div>
              </div>
              <p className="text-xs text-muted">Highlighted rows move or get a new label.</p>
            </article>
          )}

          {(ready.gaps ?? []).length > 0 && (
            <article aria-labelledby={`${uid}-gaps`} className={`${CARD} flex min-w-0 flex-col gap-3`}>
              <h3 id={`${uid}-gaps`} className="text-sm font-semibold">
                Gaps the AI found
              </h3>
              <ul className="flex flex-col gap-2">
                {ready.gaps.map((g, i) => (
                  <li key={i} className="rounded-lg border border-warning/30 bg-warning/5 p-3">
                    <p className="break-words text-sm font-medium">{g.title}</p>
                    {g.reason && <p className="mt-0.5 text-sm text-muted">{g.reason}</p>}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted">
                Gaps aren&apos;t saved. To fill one,{" "}
                <Link href="/instructor/courses/new?ai=1" className="text-accent underline hover:text-accent-hover">
                  start a new course with AI
                </Link>{" "}
                and add it on the Courses tab once it&apos;s approved.
              </p>
            </article>
          )}

          <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:flex-row sm:items-center sm:px-8">
            <p className="min-w-0 flex-1 text-sm text-muted" aria-live="polite">
              {keptCount === 0 ? "Nothing ticked to keep." : `${keptCount} ${keptCount === 1 ? "change" : "changes"} will be saved.`}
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
                disabled={busy !== null || keptCount === 0}
              >
                {busy === "apply" ? "Applying…" : "Apply kept changes"}
              </button>
            </div>
          </div>
        </>
      )}

      <ConfirmDialog
        open={discardOpen}
        title="Discard these suggestions?"
        confirmLabel="Discard"
        pendingLabel="Discarding…"
        tone="danger"
        pending={busy === "discard"}
        onConfirm={discard}
        onCancel={() => setDiscardOpen(false)}
      >
        <p>Nothing on the {meta.noun} changes. You can ask for new suggestions any time.</p>
      </ConfirmDialog>
    </section>
  );
}
