"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

import {
  applyBuildProposalAction,
  createMissingCourseAction,
  discardPathProposalAction,
} from "@/app/admin/learning-paths/ai-actions";
import { ConfirmDialog } from "@/components/admin/course-studio/confirm-dialog";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT } from "@/components/admin/course-studio/ui";
import { FIELD } from "@/components/admin/path-ai/parts";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ExternalLinkIcon,
  PlusIcon,
  SparkleIcon,
  TrashIcon,
} from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import {
  CHIP_CLASS,
  KIND_META,
  editHref,
  newHref,
  studioJobHref,
  weightNumber,
  type BuildProposal,
  type Faq,
  type PathKind,
} from "@/lib/path-ai";

const ICON_BTN =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-muted hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent aria-disabled:pointer-events-none aria-disabled:opacity-30";

type Row = { course_id: string; title: string; stage: string; reason: string; include: boolean };

const FACT_FIELDS = [
  { key: "exam_duration", label: "Duration", placeholder: "e.g. 130 minutes", max: 100 },
  { key: "exam_questions", label: "Questions", placeholder: "e.g. 65 multiple choice", max: 150 },
  { key: "exam_fee", label: "Exam fee", placeholder: "e.g. US$150 + tax", max: 100 },
  { key: "exam_delivery", label: "Delivery", placeholder: "e.g. Online proctored or test centre", max: 150 },
] as const;

function SectionCard({ title, hint, children, id }: { title: string; hint?: React.ReactNode; children: React.ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className={`${CARD} flex min-w-0 flex-col gap-4`}>
      <div className="min-w-0">
        <h2 id={id} className="text-base font-semibold">
          {title}
        </h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

/**
 * The review of a "Start with AI" build proposal: editable copy, the course
 * list (include, order, stage, the AI's reason), missing courses with
 * "Create with AI", and Create, which saves a draft and opens the editor.
 */
export function BuildReview({
  proposalId,
  kind,
  proposal,
}: {
  proposalId: string;
  kind: PathKind;
  proposal: BuildProposal;
}) {
  const router = useRouter();
  const toast = useToast();
  const uid = useId();
  const meta = KIND_META[kind];
  const facts = proposal.certification ?? null;

  const [title, setTitle] = useState(proposal.title ?? "");
  const [description, setDescription] = useState(proposal.description ?? "");
  const [audience, setAudience] = useState(proposal.audience ?? "");
  const [prerequisites, setPrerequisites] = useState(proposal.prerequisites ?? "");
  const [outcomes, setOutcomes] = useState((proposal.outcomes ?? []).join("\n"));
  const [faqs, setFaqs] = useState<Faq[]>(proposal.faqs ?? []);
  const [examFacts, setExamFacts] = useState({
    exam_duration: facts?.exam_duration ?? "",
    exam_questions: facts?.exam_questions ?? "",
    exam_fee: facts?.exam_fee ?? "",
    exam_delivery: facts?.exam_delivery ?? "",
    official_url: facts?.official_url ?? "",
  });
  const [domains, setDomains] = useState(
    (facts?.exam_domains ?? []).map((d) => ({ name: d.name ?? "", weight: weightNumber(d.weight)?.toString() ?? "" })),
  );
  const [rows, setRows] = useState<Row[]>(
    (proposal.courses ?? []).map((c) => ({
      course_id: c.course_id,
      title: c.title,
      stage: c.stage ?? "",
      reason: c.reason ?? "",
      include: true,
    })),
  );
  const [jobs, setJobs] = useState<(string | null)[]>((proposal.missing ?? []).map((m) => m.job_id ?? null));
  const [startingMissing, setStartingMissing] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const [creating, setCreating] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const moveRefs = useRef(new Map<string, HTMLButtonElement | null>());

  const included = rows.filter((r) => r.include);
  const weightTotal = domains.reduce((s, d) => s + (weightNumber(d.weight) ?? 0), 0);

  function move(index: number, dir: -1 | 1) {
    const to = index + dir;
    if (to < 0 || to >= rows.length) return;
    const next = [...rows];
    [next[index], next[to]] = [next[to], next[index]];
    setRows(next);
    setAnnounce(`${next[to].title} moved to position ${to + 1} of ${next.length}.`);
    // Keep focus on a usable button when the row reaches either end.
    const edge = to === 0 ? "down" : to === next.length - 1 ? "up" : null;
    if (edge) requestAnimationFrame(() => moveRefs.current.get(`${next[to].course_id}:${edge}`)?.focus());
  }

  function updateRow(index: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  async function startMissing(index: number) {
    setStartingMissing(index);
    const r = await createMissingCourseAction(proposalId, index);
    setStartingMissing(null);
    if (!toast.fromResult(r, "Course started in the studio. Its outline is being drafted.")) return;
    setJobs((prev) => prev.map((j, i) => (i === index ? r.data.job_id : j)));
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    const r = await applyBuildProposalAction(proposalId, kind, {
      title,
      description,
      audience,
      prerequisites,
      outcomes: outcomes.split("\n"),
      faqs,
      ...(facts ? { facts: examFacts, domains } : {}),
      courses: included.map((row) => ({ course_id: row.course_id, stage: row.stage })),
    });
    if (!r.ok) {
      setCreating(false);
      toast.error(r.error);
      return;
    }
    toast.success(`${meta.Noun} created as a draft.`);
    router.push(editHref(kind, r.data.target_id));
  }

  async function discard() {
    setDiscarding(true);
    const r = await discardPathProposalAction(proposalId, kind);
    if (!toast.fromResult(r, "Suggestion discarded.")) {
      setDiscarding(false);
      return;
    }
    router.push(newHref(kind));
  }

  return (
    <>
    <form onSubmit={create} className="flex min-w-0 flex-col gap-6">
      <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
        {/* Copy */}
        <div className="flex min-w-0 flex-col gap-6">
          <SectionCard id={`${uid}-copy`} title="Page copy" hint="Edit anything before you create it. You can change all of it later in the editor.">
            <Field label="Title">
              <input className={FIELD} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
            </Field>
            <Field label="Description">
              <textarea className={`${INPUT} min-h-28`} value={description} maxLength={20000} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            {kind === "path" && (
              <>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field label="Who it's for">
                    <textarea className={`${INPUT} min-h-24`} value={audience} onChange={(e) => setAudience(e.target.value)} />
                  </Field>
                  <Field label="Before you start">
                    <textarea
                      className={`${INPUT} min-h-24`}
                      value={prerequisites}
                      onChange={(e) => setPrerequisites(e.target.value)}
                    />
                  </Field>
                </div>
                <Field label="What you'll be able to do" hint="One outcome per line.">
                  <textarea className={`${INPUT} min-h-32`} value={outcomes} onChange={(e) => setOutcomes(e.target.value)} />
                </Field>
              </>
            )}
          </SectionCard>

          {facts && (
            <SectionCard
              id={`${uid}-exam`}
              title="Exam facts"
              hint="Check these against the official exam guide before you publish. “Facts last checked on” stays empty until you set it."
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {FACT_FIELDS.map((f) => (
                  <Field key={f.key} label={f.label}>
                    <input
                      className={FIELD}
                      value={examFacts[f.key]}
                      maxLength={f.max}
                      placeholder={f.placeholder}
                      onChange={(e) => setExamFacts((p) => ({ ...p, [f.key]: e.target.value }))}
                    />
                  </Field>
                ))}
              </div>
              <Field label="Official exam guide link">
                <input
                  className={FIELD}
                  type="url"
                  inputMode="url"
                  value={examFacts.official_url}
                  placeholder="https://"
                  onChange={(e) => setExamFacts((p) => ({ ...p, official_url: e.target.value }))}
                />
              </Field>
              {examFacts.official_url.startsWith("http") && (
                <a
                  href={examFacts.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 w-fit items-center gap-1.5 text-sm text-accent underline hover:text-accent-hover"
                >
                  Open the official guide <ExternalLinkIcon className="h-3.5 w-3.5" />
                </a>
              )}

              <fieldset className="flex min-w-0 flex-col gap-2">
                <legend className="mb-2 flex w-full flex-wrap items-baseline justify-between gap-2 text-sm font-medium">
                  <span>Exam domains</span>
                  <span className={`text-xs font-normal tabular-nums ${weightTotal === 100 || domains.length === 0 ? "text-muted" : "text-warning"}`}>
                    Weights add up to {weightTotal}%
                  </span>
                </legend>
                {domains.length === 0 && <p className="text-sm text-muted">No domains suggested.</p>}
                <ul className="flex flex-col gap-2">
                  {domains.map((d, i) => (
                    <li key={i} className="flex min-w-0 items-center gap-2">
                      <input
                        aria-label={`Domain ${i + 1} name`}
                        className={`${FIELD} flex-1`}
                        value={d.name}
                        onChange={(e) => setDomains((p) => p.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                      />
                      <div className="relative w-20 shrink-0">
                        <input
                          aria-label={`Domain ${i + 1} weight, percent`}
                          className={`${FIELD} pr-6 text-right tabular-nums`}
                          inputMode="decimal"
                          value={d.weight}
                          onChange={(e) => setDomains((p) => p.map((x, j) => (j === i ? { ...x, weight: e.target.value } : x)))}
                        />
                        <span aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-sm text-muted">
                          %
                        </span>
                      </div>
                      <button
                        type="button"
                        className={ICON_BTN}
                        aria-label={`Remove domain ${d.name || i + 1}`}
                        onClick={() => setDomains((p) => p.filter((_, j) => j !== i))}
                      >
                        <TrashIcon className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={`${BTN_SECONDARY} w-fit`}
                  onClick={() => setDomains((p) => [...p, { name: "", weight: "" }])}
                >
                  <PlusIcon className="h-4 w-4" /> Add domain
                </button>
              </fieldset>
            </SectionCard>
          )}

          <SectionCard id={`${uid}-faqs`} title="FAQs" hint="Shown as an accordion on the public page. Empty rows are dropped.">
            {faqs.length === 0 && <p className="text-sm text-muted">No FAQs suggested.</p>}
            <ol className="flex flex-col gap-3">
              {faqs.map((f, i) => (
                <li key={i} className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-background p-3">
                  <div className="flex items-center gap-2">
                    <input
                      aria-label={`Question ${i + 1}`}
                      placeholder="Question"
                      className={`${FIELD} flex-1 font-medium`}
                      value={f.question}
                      maxLength={500}
                      onChange={(e) => setFaqs((p) => p.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))}
                    />
                    <button
                      type="button"
                      className={ICON_BTN}
                      aria-label={`Remove question ${i + 1}`}
                      onClick={() => setFaqs((p) => p.filter((_, j) => j !== i))}
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    aria-label={`Answer ${i + 1}`}
                    placeholder="Answer"
                    className={`${INPUT} min-h-20`}
                    value={f.answer}
                    maxLength={5000}
                    onChange={(e) => setFaqs((p) => p.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))}
                  />
                </li>
              ))}
            </ol>
            <button
              type="button"
              className={`${BTN_SECONDARY} w-fit`}
              onClick={() => setFaqs((p) => [...p, { question: "", answer: "" }])}
            >
              <PlusIcon className="h-4 w-4" /> Add question
            </button>
          </SectionCard>
        </div>

        {/* Courses */}
        <div className="flex min-w-0 flex-col gap-6">
          <SectionCard
            id={`${uid}-courses`}
            title={kind === "certification" ? "Prep plan courses" : "Courses"}
            hint={`${included.length} of ${rows.length} included. Untick to leave a course out; use the arrows to reorder.`}
          >
            <p className="sr-only" aria-live="polite">
              {announce}
            </p>
            {rows.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted">
                The AI found no matching courses. Add courses in the editor after you create it, or start the missing ones
                below.
              </p>
            ) : (
              <ol className="flex flex-col gap-2">
                {rows.map((row, i) => {
                  const pos = rows.slice(0, i + 1).filter((r) => r.include).length;
                  return (
                    <li
                      key={row.course_id}
                      className={`flex min-w-0 flex-col gap-2 rounded-lg border p-3 transition-colors ${
                        row.include ? "border-border bg-background" : "border-dashed border-border bg-surface opacity-70"
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <label className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-start gap-3">
                          <input
                            type="checkbox"
                            className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
                            checked={row.include}
                            onChange={(e) => updateRow(i, { include: e.target.checked })}
                          />
                          <span className="min-w-0">
                            <span className="block text-xs font-medium text-muted tabular-nums">
                              {row.include ? `Course ${pos}` : "Left out"}
                            </span>
                            <span className="block break-words text-sm font-semibold">{row.title}</span>
                          </span>
                        </label>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            ref={(el) => {
                              moveRefs.current.set(`${row.course_id}:up`, el);
                            }}
                            className={ICON_BTN}
                            aria-label={`Move ${row.title} up`}
                            aria-disabled={i === 0}
                            onClick={() => move(i, -1)}
                          >
                            <ChevronUpIcon className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            ref={(el) => {
                              moveRefs.current.set(`${row.course_id}:down`, el);
                            }}
                            className={ICON_BTN}
                            aria-label={`Move ${row.title} down`}
                            aria-disabled={i === rows.length - 1}
                            onClick={() => move(i, 1)}
                          >
                            <ChevronDownIcon className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {row.reason && <p className="text-sm text-muted">{row.reason}</p>}
                      <label className="flex min-w-0 items-center gap-2 text-xs text-muted">
                        <span className="shrink-0">{kind === "certification" ? "Step" : "Stage"}</span>
                        <input
                          className={`${INPUT} min-h-10 flex-1 py-1.5`}
                          value={row.stage}
                          placeholder={kind === "certification" ? "e.g. Foundations" : "e.g. Stage 1 · Foundations"}
                          onChange={(e) => updateRow(i, { stage: e.target.value })}
                          disabled={!row.include}
                        />
                      </label>
                    </li>
                  );
                })}
              </ol>
            )}
          </SectionCard>

          {(proposal.missing ?? []).length > 0 && (
            <SectionCard
              id={`${uid}-missing`}
              title="Missing courses"
              hint={`Courses this ${meta.noun} needs that we don't have yet. “Create with AI” starts a draft course in the studio; once you approve its outline, the new course joins this ${meta.noun} at the suggested ${kind === "certification" ? "step" : "stage"}.`}
            >
              <ul className="flex flex-col gap-2">
                {proposal.missing.map((m, i) => {
                  const job = jobs[i];
                  return (
                    <li key={i} className="flex min-w-0 flex-col gap-2 rounded-lg border border-warning/30 bg-warning/5 p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="min-w-0 break-words text-sm font-semibold">{m.title}</span>
                        {m.stage && <span className={CHIP_CLASS.neutral}>{m.stage}</span>}
                        {m.level && <span className={CHIP_CLASS.neutral}>{m.level}</span>}
                      </div>
                      {m.reason && <p className="text-sm text-muted">{m.reason}</p>}
                      {m.course_id ? (
                        <span className={`${CHIP_CLASS.good} w-fit`}>Approved: joins at the suggested place</span>
                      ) : job ? (
                        <Link href={studioJobHref(job)} target="_blank" rel="noopener" className={`${BTN_SECONDARY} w-fit`}>
                          <SparkleIcon className="h-4 w-4" /> Open the course outline
                          <span className="sr-only"> (opens in a new tab, so your edits here stay)</span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          className={`${BTN_SECONDARY} w-fit`}
                          disabled={startingMissing !== null}
                          onClick={() => startMissing(i)}
                        >
                          <SparkleIcon className="h-4 w-4" />
                          {startingMissing === i ? "Starting…" : "Create with AI"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </SectionCard>
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:flex-row sm:items-center sm:px-8">
        <p className="min-w-0 flex-1 text-sm text-muted">
          Creates a <strong className="font-medium text-foreground">draft</strong> {meta.noun} with {included.length}{" "}
          {included.length === 1 ? "course" : "courses"}. Nothing is published.
          {kind === "path" && " It starts as a Technology path; switch it to a Career Track on Details if it is one."}
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" className={`${BTN_SECONDARY} flex-1 sm:flex-none`} onClick={() => setDiscardOpen(true)} disabled={creating}>
            Discard
          </button>
          <button type="submit" className={`${BTN_PRIMARY} flex-1 sm:flex-none`} disabled={creating || !title.trim()}>
            {creating ? "Creating…" : `Create ${meta.noun}`}
          </button>
        </div>
      </div>
    </form>

      <ConfirmDialog
        open={discardOpen}
        title="Discard this suggestion?"
        confirmLabel="Discard"
        pendingLabel="Discarding…"
        tone="danger"
        pending={discarding}
        onConfirm={discard}
        onCancel={() => setDiscardOpen(false)}
      >
        <p>Nothing has been saved yet. Courses you already started with AI stay in the studio.</p>
      </ConfirmDialog>
    </>
  );
}
