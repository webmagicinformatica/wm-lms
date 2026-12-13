"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { approveJobAction, regenerateOutlineAction, saveOutlineAction } from "@/app/admin/course-studio/actions";
import { ChevronDownIcon, ChevronUpIcon, PlusIcon, SparkleIcon, TrashIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { countItems, inr, type ItemKind, type Outline, type OutlineItem } from "@/lib/course-studio";

import { ConfirmDialog } from "./confirm-dialog";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, INPUT } from "./ui";

const ICON_BTN =
  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-30";

const ITEM_ICON_BTN = ICON_BTN.replace("w-9", "w-8");

/** Lines of a textarea ↔ a list of strings (blank lines dropped on save). */
const toLines = (list: string[] | undefined) => (list ?? []).join("\n");
const fromLines = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

function normalise(o: Outline): Outline {
  return {
    title: o.title ?? "",
    subtitle: o.subtitle ?? "",
    description: o.description ?? "",
    who_this_is_for: o.who_this_is_for ?? [],
    prerequisites: o.prerequisites ?? [],
    learning_outcomes: o.learning_outcomes ?? [],
    sections: (o.sections ?? []).map((s) => ({
      title: s.title ?? "",
      items: (s.items ?? []).map((i) => ({
        kind: i.kind === "lab" ? "lab" : "lesson",
        title: i.title ?? "",
        goals: i.goals ?? [],
        minutes: Number(i.minutes) || 8,
      })),
    })),
  };
}

/** Lists are edited as text so typing a newline doesn't lose the cursor; they're split on save. */
type Draft = Omit<Outline, "who_this_is_for" | "prerequisites" | "learning_outcomes" | "sections"> & {
  who_this_is_for: string;
  prerequisites: string;
  learning_outcomes: string;
  sections: { key: number; title: string; items: (Omit<OutlineItem, "goals"> & { key: number; goals: string })[] }[];
};

let nextKey = 1;
const key = () => nextKey++;

function toDraft(o: Outline): Draft {
  const n = normalise(o);
  return {
    ...n,
    who_this_is_for: toLines(n.who_this_is_for),
    prerequisites: toLines(n.prerequisites),
    learning_outcomes: toLines(n.learning_outcomes),
    sections: n.sections.map((s) => ({
      key: key(),
      title: s.title,
      items: s.items.map((i) => ({ ...i, key: key(), goals: toLines(i.goals) })),
    })),
  };
}

function fromDraft(d: Draft): Outline {
  return {
    title: d.title.trim(),
    subtitle: d.subtitle.trim(),
    description: d.description.trim(),
    who_this_is_for: fromLines(d.who_this_is_for),
    prerequisites: fromLines(d.prerequisites),
    learning_outcomes: fromLines(d.learning_outcomes),
    sections: d.sections.map((s) => ({
      title: s.title.trim(),
      items: s.items.map((i) => ({
        kind: i.kind,
        title: i.title.trim(),
        goals: fromLines(i.goals),
        minutes: Math.min(120, Math.max(1, Math.round(Number(i.minutes) || 8))),
      })),
    })),
  };
}

export function OutlineEditor({
  jobId,
  outline,
  estimate,
  flow = "course",
}: {
  jobId: string;
  outline: Outline;
  /** Rough build cost in ₹, computed from the studio's price table (null if prices are missing). */
  estimate: { low: number; high: number } | null;
  /**
   * "course": a new course (Approve then opens its course editor).
   * "section": Add section with AI in the course editor: one section, no course details,
   * and Approve stays on the page.
   */
  flow?: "course" | "section";
}) {
  const isSection = flow === "section";
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>(() => toDraft(outline));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<null | "save" | "regen" | "approve">(null);
  const [regenOpen, setRegenOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [approveOpen, setApproveOpen] = useState(false);

  const current = fromDraft(draft);
  const counts = countItems(current);
  const emptyTitles = (!isSection && !current.title) || current.sections.some((s) => !s.title || s.items.some((i) => !i.title));
  const emptySection = current.sections.length === 0 || current.sections.some((s) => s.items.length === 0);
  const noItems = counts.lessons + counts.labs === 0;

  function update(fn: (d: Draft) => Draft) {
    setDraft((d) => fn(structuredClone(d)));
    setDirty(true);
  }

  function moveItem(si: number, ii: number, dir: -1 | 1) {
    update((d) => {
      const items = d.sections[si].items;
      const target = ii + dir;
      if (target >= 0 && target < items.length) {
        [items[ii], items[target]] = [items[target], items[ii]];
      } else if (dir === -1 && si > 0) {
        // Past the top of a section: becomes the last item of the one above.
        d.sections[si - 1].items.push(items.splice(ii, 1)[0]);
      } else if (dir === 1 && si < d.sections.length - 1) {
        d.sections[si + 1].items.unshift(items.splice(ii, 1)[0]);
      }
      return d;
    });
  }

  function moveSection(si: number, dir: -1 | 1) {
    update((d) => {
      const t = si + dir;
      if (t >= 0 && t < d.sections.length) [d.sections[si], d.sections[t]] = [d.sections[t], d.sections[si]];
      return d;
    });
  }

  async function save(): Promise<boolean> {
    setBusy("save");
    const r = await saveOutlineAction(jobId, current);
    setBusy(null);
    if (!toast.fromResult(r, "Outline saved.")) return false;
    setDirty(false);
    router.refresh();
    return true;
  }

  async function regenerate() {
    setBusy("regen");
    const r = await regenerateOutlineAction(jobId, feedback);
    setBusy(null);
    if (!toast.fromResult(r, "Asked the AI for a new outline.")) return;
    setRegenOpen(false);
    setFeedback("");
    router.refresh();
  }

  async function approve() {
    setBusy("approve");
    if (dirty) {
      const saved = await saveOutlineAction(jobId, current);
      if (!saved.ok) {
        setBusy(null);
        toast.error(saved.error);
        return;
      }
    }
    const r = await approveJobAction(jobId);
    if (!toast.fromResult(r, isSection ? "Approved. Lessons appear here as each one is written." : "Approved. The build has started.")) {
      setBusy(null);
      return;
    }
    setDirty(false);
    if (!isSection && r.data.course_id) {
      // Keep the dialog busy while the course editor loads.
      router.push(`/instructor/courses/${r.data.course_id}/edit?tab=curriculum`);
      return;
    }
    setBusy(null);
    setApproveOpen(false);
    router.refresh();
  }

  const listField = (label: string, hint: string, field: "who_this_is_for" | "prerequisites" | "learning_outcomes") => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium">{label}</span>
      <textarea
        className={`${INPUT} min-h-24`}
        value={draft[field]}
        onChange={(e) => {
          const v = e.target.value;
          update((d) => ({ ...d, [field]: v }));
        }}
      />
      <span className="text-xs text-muted">{hint}</span>
    </label>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {!isSection && (
        <section className={`${CARD} flex flex-col gap-4`} aria-labelledby="course-details">
          <h2 id="course-details" className="text-base font-semibold">
            Course details
          </h2>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Title</span>
            <input className={INPUT} value={draft.title} maxLength={200} onChange={(e) => {
              const v = e.target.value;
              update((d) => ({ ...d, title: v }));
            }} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Subtitle</span>
            <input className={INPUT} value={draft.subtitle} maxLength={300} onChange={(e) => {
              const v = e.target.value;
              update((d) => ({ ...d, subtitle: v }));
            }} />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Description</span>
            <textarea className={`${INPUT} min-h-28`} value={draft.description} onChange={(e) => {
              const v = e.target.value;
              update((d) => ({ ...d, description: v }));
            }} />
          </label>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {listField("Who this is for", "One per line.", "who_this_is_for")}
            {listField("Prerequisites", "One per line.", "prerequisites")}
            {listField("What learners will be able to do", "One per line.", "learning_outcomes")}
          </div>
        </section>
      )}

      <section aria-labelledby="sections-title" className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="sections-title" className="text-base font-semibold">
            {isSection ? "The new section" : "Sections and lessons"}
          </h2>
          <p className="text-sm text-muted tabular-nums">
            {counts.lessons} lesson{counts.lessons === 1 ? "" : "s"} · {counts.labs} lab{counts.labs === 1 ? "" : "s"} · about{" "}
            {counts.minutes} min of video
          </p>
        </div>

        {draft.sections.map((section, si) => (
          <div key={section.key} className={`${CARD} flex min-w-0 flex-col gap-3`}>
            <div className="flex items-center gap-1">
              <span className="mr-1 shrink-0 text-xs font-semibold uppercase tracking-wide text-muted">
                {isSection ? "Section title" : `Section ${si + 1}`}
              </span>
              <span className="flex-1" />
              {!isSection && (
                <>
                <button type="button" className={ICON_BTN} aria-label="Move section up" disabled={si === 0} onClick={() => moveSection(si, -1)}>
                  <ChevronUpIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className={ICON_BTN}
                  aria-label="Move section down"
                  disabled={si === draft.sections.length - 1}
                  onClick={() => moveSection(si, 1)}
                >
                  <ChevronDownIcon className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  className={`${ICON_BTN} hover:text-danger`}
                  aria-label={`Remove section ${section.title || si + 1}`}
                  onClick={() => {
                    if (section.items.length === 0 || window.confirm(`Remove the section "${section.title}" and its ${section.items.length} item(s)?`)) {
                      update((d) => {
                        d.sections.splice(si, 1);
                        return d;
                      });
                    }
                  }}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
                </>
              )}
            </div>
            <input
              className={`${INPUT} font-semibold`}
              aria-label={`Section ${si + 1} title`}
              placeholder="Section title"
              value={section.title}
              onChange={(e) => {
                const v = e.target.value;
                update((d) => {
                  d.sections[si].title = v;
                  return d;
                });
              }}
            />

            <ol className="flex flex-col gap-2">
              {section.items.map((item, ii) => {
                const first = si === 0 && ii === 0;
                const last = si === draft.sections.length - 1 && ii === section.items.length - 1;
                const set = (patch: Partial<Draft["sections"][number]["items"][number]>) =>
                  update((d) => {
                    Object.assign(d.sections[si].items[ii], patch);
                    return d;
                  });
                return (
                  <li key={item.key} className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-background p-3">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <select
                        aria-label="Kind"
                        className="min-h-9 rounded-md border border-border bg-surface px-2 text-xs font-medium text-foreground focus:border-accent focus:outline-none"
                        value={item.kind}
                        onChange={(e) => set({ kind: e.target.value as ItemKind })}
                      >
                        <option value="lesson">Lesson</option>
                        <option value="lab">Lab</option>
                      </select>
                      <label className="flex items-center gap-1 text-xs text-muted">
                        <input
                          type="number"
                          min={1}
                          max={120}
                          inputMode="numeric"
                          aria-label="Minutes"
                          className="min-h-9 rounded-md border border-border bg-surface px-2 text-xs font-medium text-foreground focus:border-accent focus:outline-none w-14"
                          value={item.minutes}
                          onChange={(e) => set({ minutes: Number(e.target.value) })}
                        />
                        min
                      </label>
                      <div className="ml-auto flex shrink-0 items-center">
                        <button type="button" className={ITEM_ICON_BTN} aria-label="Move up" disabled={first} onClick={() => moveItem(si, ii, -1)}>
                          <ChevronUpIcon className="h-4 w-4" />
                        </button>
                        <button type="button" className={ITEM_ICON_BTN} aria-label="Move down" disabled={last} onClick={() => moveItem(si, ii, 1)}>
                          <ChevronDownIcon className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className={`${ITEM_ICON_BTN} hover:text-danger`}
                          aria-label={`Remove ${item.title || "item"}`}
                          onClick={() =>
                            update((d) => {
                              d.sections[si].items.splice(ii, 1);
                              return d;
                            })
                          }
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <input
                      className={INPUT}
                      aria-label="Title"
                      placeholder={item.kind === "lab" ? "Lab title" : "Lesson title"}
                      value={item.title}
                      onChange={(e) => set({ title: e.target.value })}
                    />
                    <label className="flex flex-col gap-1 text-xs text-muted">
                      Goals (one per line): what this {item.kind} must teach
                      <textarea
                        className={`${INPUT} min-h-20`}
                        value={item.goals}
                        onChange={(e) => set({ goals: e.target.value })}
                      />
                    </label>
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-wrap gap-2">
              {(["lesson", "lab"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={`${BTN_SECONDARY} min-h-9 text-xs`}
                  onClick={() =>
                    update((d) => {
                      d.sections[si].items.push({ key: key(), kind, title: "", goals: "", minutes: kind === "lab" ? 15 : 8 });
                      return d;
                    })
                  }
                >
                  <PlusIcon className="h-3.5 w-3.5" /> Add {kind}
                </button>
              ))}
            </div>
          </div>
        ))}

        {!isSection && (
          <button
            type="button"
            className={`${BTN_SECONDARY} w-full border-dashed sm:w-fit`}
            onClick={() =>
              update((d) => {
                d.sections.push({ key: key(), title: "", items: [{ key: key(), kind: "lesson", title: "", goals: "", minutes: 8 }] });
                return d;
              })
            }
          >
            <PlusIcon className="h-4 w-4" /> Add section
          </button>
        )}
      </section>

      {/* Sticky action bar: always reachable on a long outline, phone included. */}
      <div
        className={`sticky bottom-0 z-10 flex flex-col gap-2 border-border bg-surface/95 py-3 backdrop-blur ${
          isSection
            ? "rounded-xl border px-4 shadow-sm 2xl:flex-row 2xl:items-center"
            : "-mx-4 border-t px-4 sm:-mx-8 sm:px-8 md:flex-row md:items-center"
        }`}
      >
        <p className={`text-xs text-muted ${isSection ? "2xl:mr-auto" : "md:mr-auto"}`}>
          {dirty ? "You have unsaved changes." : "Saved."}
          {emptyTitles && (
            <span className="text-warning">
              {isSection ? " Give the section and every item a title." : " Give the course, every section and every item a title."}
            </span>
          )}
          {emptySection && <span className="text-warning"> Every section needs at least one lesson or lab.</span>}
        </p>
        <div className={`grid grid-cols-2 gap-2 ${isSection ? "2xl:flex" : "md:flex"}`}>
          <button type="button" className={BTN_SECONDARY} disabled={!dirty || busy !== null || emptyTitles || emptySection} onClick={save}>
            {busy === "save" ? "Saving…" : "Save outline"}
          </button>
          <button type="button" className={BTN_SECONDARY} disabled={busy !== null} onClick={() => setRegenOpen(true)}>
            <SparkleIcon className="h-4 w-4" /> Regenerate
          </button>
          <button
            type="button"
            className={`${BTN_PRIMARY} col-span-2 ${isSection ? "2xl:px-5" : "md:px-5"}`}
            disabled={busy !== null || emptyTitles || emptySection || noItems}
            onClick={() => setApproveOpen(true)}
          >
            {isSection ? "Approve and write" : "Approve and build"}
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={regenOpen}
        title="Regenerate the outline"
        confirmLabel="Write a new outline"
        pendingLabel="Asking…"
        pending={busy === "regen"}
        onConfirm={regenerate}
        onCancel={() => setRegenOpen(false)}
      >
        <p>
          The AI writes a fresh outline from the original brief plus your feedback. It replaces this one
          {dirty ? ", including your unsaved edits" : ""}. Costs a few rupees.
        </p>
        <label className="flex flex-col gap-1 text-foreground">
          <span className="font-medium">What should change? (optional)</span>
          <textarea
            className={`${INPUT} min-h-28`}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            maxLength={2000}
            placeholder="e.g. Fewer theory lessons, add a lab on Helm, finish with a capstone project."
          />
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={approveOpen}
        title={isSection ? "Approve and write this section?" : "Approve and build this course?"}
        confirmLabel={isSection ? "Approve and write" : "Approve and build"}
        pendingLabel="Starting…"
        pending={busy === "approve"}
        onConfirm={approve}
        onCancel={() => setApproveOpen(false)}
      >
        {isSection ? (
          <p>
            The AI writes {counts.lessons} lesson{counts.lessons === 1 ? "" : "s"}
            {counts.labs > 0 ? ` and ${counts.labs} lab${counts.labs === 1 ? "" : "s"}` : ""} in turn: narration script,
            review, scene plan, reading text and quiz. The section is added at the end of the course with its first lesson, and
            each lesson appears when it is written, so learners never see empty lessons.
          </p>
        ) : (
          <p>
            The studio creates a <strong className="font-medium text-foreground">draft course</strong> with{" "}
            {counts.lessons} lesson{counts.lessons === 1 ? "" : "s"} and {counts.labs} lab{counts.labs === 1 ? "" : "s"}, then
            writes each one in turn: narration script, review, scene plan, reading text and quiz (lab guides for labs).
          </p>
        )}
        {estimate && (
          <p className="rounded-md border border-border bg-background px-3 py-2 text-foreground">
            {Math.round(estimate.low) === Math.round(estimate.high) ? (
              <>
                Estimated text cost: about <strong className="tabular-nums">{inr(Math.round(estimate.high))}</strong> of Azure
                credit.
              </>
            ) : (
              <>
                Estimated text cost: <strong className="tabular-nums">{inr(Math.round(estimate.low))}</strong> to{" "}
                <strong className="tabular-nums">{inr(Math.round(estimate.high))}</strong> of Azure credit.
              </>
            )}
            <span className="block text-xs text-muted">
              A rough guide from the price table. Videos render free on GitHub Actions and are started separately.
            </span>
          </p>
        )}
        <p>
          {isSection
            ? "It pauses itself if the daily or period limit is reached. Progress shows in the banner above the curriculum."
            : "It pauses itself if the daily or period limit is reached. Nothing is published: you review the draft and publish it yourself in the course editor, which opens next."}
          {dirty ? " Your unsaved edits are saved first." : ""}
        </p>
      </ConfirmDialog>
    </div>
  );
}
