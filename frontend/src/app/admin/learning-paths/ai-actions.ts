"use server";

/**
 * Server Actions for AI on learning paths and certification tracks (Phase 8c).
 * Shared by both editors (each takes the kind); the certification-only domain
 * map lives in app/admin/certifications/ai-actions.ts.
 */
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { actionErrorMessage, handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import {
  KIND_META,
  PATH_AI_API,
  blankToNull,
  weightNumber,
  type ApplyBody,
  type BuildProposal,
  type Faq,
  type ImproveField,
  type PathKind,
  type Proposal,
  type StartProposalInput,
} from "@/lib/path-ai";

type EntityItem = { id: string; course_id: string; order: number; stage?: string | null };

function refresh(kind: PathKind, targetId?: string | null) {
  revalidatePath(KIND_META[kind].adminBase, "layout");
  if (targetId) revalidatePath(`${KIND_META[kind].adminBase}/${targetId}/edit`);
}

async function post<T = unknown>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(`${PATH_AI_API}${path}`, {
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

export async function startPathProposalAction(input: StartProposalInput): Promise<ActionResult<{ id: string }>> {
  const body: StartProposalInput = {
    kind: input.kind,
    action: input.action,
    ...(blankToNull(input.goal) ? { goal: blankToNull(input.goal)! } : {}),
    ...(blankToNull(input.audience) ? { audience: blankToNull(input.audience)! } : {}),
    ...(input.level ? { level: input.level } : {}),
    ...(input.target_id ? { target_id: input.target_id } : {}),
  };
  if (body.action === "build" && !body.goal) return { ok: false, error: "Describe the goal first." };
  try {
    const p = await post<Proposal>("/proposals", body);
    refresh(input.kind, input.target_id);
    return { ok: true, data: { id: p.id } };
  } catch (err) {
    return handleActionError(err, "Couldn't start the AI. Please try again.");
  }
}

export async function discardPathProposalAction(
  id: string,
  kind: PathKind,
  targetId?: string | null,
): Promise<ActionResult> {
  try {
    await post(`/proposals/${id}/discard`);
    refresh(kind, targetId);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't discard the suggestion.");
  }
}

/** "Create with AI" on a missing course: starts a course studio job linked to the path. */
export async function createMissingCourseAction(id: string, index: number): Promise<ActionResult<{ job_id: string }>> {
  try {
    const r = await post<{ job_id: string }>(`/proposals/${id}/missing/${index}/course`);
    return { ok: true, data: { job_id: r.job_id } };
  } catch (err) {
    return handleActionError(err, "Couldn't start the course.");
  }
}

/** The copy the admin can edit on the build review, as sent from the page. */
export type BuildEdits = {
  title: string;
  description: string;
  audience: string;
  prerequisites: string;
  outcomes: string[];
  faqs: Faq[];
  /** Certification only. */
  facts?: {
    exam_duration: string;
    exam_questions: string;
    exam_fee: string;
    exam_delivery: string;
    official_url: string;
  };
  domains?: { name: string; weight: string }[];
  /** Included courses, in the chosen order, with their (possibly edited) stages. */
  courses: { course_id: string; stage: string }[];
};

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const cleanFaqs = (faqs: Faq[] | null | undefined) =>
  (faqs ?? [])
    .map((f) => ({ question: (f.question ?? "").trim(), answer: (f.answer ?? "").trim() }))
    .filter((f) => f.question && f.answer);
const cleanLines = (lines: string[] | null | undefined) => (lines ?? []).map((l) => l.trim()).filter(Boolean);

/**
 * The contract's build apply body ({ keep, order, course_ids }) can't carry
 * edited copy or stages. So: apply (creates the draft with the AI's copy and
 * the chosen courses in order), then save whatever the admin changed through
 * the entity's normal PATCH endpoints, then fix order and stages if they
 * differ. If the follow-up fails, the draft still exists: the result carries
 * a warning and the editor shows it.
 */
export async function applyBuildProposalAction(
  id: string,
  kind: PathKind,
  edits: BuildEdits,
): Promise<ActionResult<{ target_id: string; warning: string | null }>> {
  const api = KIND_META[kind].entityApi;
  if (!edits.title.trim()) return { ok: false, error: "Give it a title first." };

  let proposal: Proposal<BuildProposal>;
  let targetId: string;
  try {
    proposal = await apiFetch<Proposal<BuildProposal>>(`${PATH_AI_API}/proposals/${id}`);
    if (proposal.action !== "build" || proposal.kind !== kind) return { ok: false, error: "This isn't a build proposal." };
    const applied = await post<{ kind: PathKind; target_id: string }>(`/proposals/${id}/apply`, {
      course_ids: edits.courses.map((c) => c.course_id),
    } satisfies ApplyBody);
    targetId = applied.target_id;
  } catch (err) {
    return handleActionError(err, `Couldn't create the ${KIND_META[kind].noun}.`);
  }

  const ai = proposal.proposal;
  try {
    // 1. Copy the admin edited.
    const patch: Record<string, unknown> = {};
    const title = edits.title.trim();
    if (title !== (ai?.title ?? "").trim()) patch.title = title;
    const desc = blankToNull(edits.description);
    if (desc !== blankToNull(ai?.description)) patch.description = desc;
    const faqs = cleanFaqs(edits.faqs);
    if (!sameJson(faqs, cleanFaqs(ai?.faqs))) patch.faqs = faqs;
    if (kind === "path") {
      const audience = blankToNull(edits.audience);
      if (audience !== blankToNull(ai?.audience)) patch.audience = audience;
      const prereq = blankToNull(edits.prerequisites);
      if (prereq !== blankToNull(ai?.prerequisites)) patch.prerequisites = prereq;
      const outcomes = cleanLines(edits.outcomes);
      if (!sameJson(outcomes, cleanLines(ai?.outcomes))) patch.outcomes = outcomes;
    } else {
      const facts = ai?.certification;
      if (edits.facts) {
        for (const key of ["exam_duration", "exam_questions", "exam_fee", "exam_delivery", "official_url"] as const) {
          const v = blankToNull(edits.facts[key]);
          if (v !== blankToNull(facts?.[key])) patch[key] = v;
        }
      }
      if (edits.domains) {
        const domains = edits.domains
          .map((d) => ({ name: d.name.trim(), weight_percent: weightNumber(d.weight) }))
          .filter((d) => d.name);
        const aiDomains = (facts?.exam_domains ?? [])
          .map((d) => ({ name: (d.name ?? "").trim(), weight_percent: weightNumber(d.weight) }))
          .filter((d) => d.name);
        if (!sameJson(domains, aiDomains)) {
          patch.exam_domains = domains.map((d) => ({
            ...d,
            weight_percent: d.weight_percent === null ? null : Math.round(Math.min(100, Math.max(0, d.weight_percent))),
            course_id: null,
          }));
        }
      }
    }
    if (Object.keys(patch).length > 0) {
      await apiFetch(`${api}/${targetId}`, { method: "PATCH", body: JSON.stringify(patch) });
    }

    // 2. Order and stages, checked against what was actually saved.
    const saved = await apiFetch<{ items: EntityItem[] }>(`${api}/${targetId}`);
    const items = [...saved.items].sort((a, b) => a.order - b.order);
    const byCourse = new Map(items.map((i) => [i.course_id, i]));
    const wanted = edits.courses.filter((c) => byCourse.has(c.course_id));
    const currentOrder = items.map((i) => i.course_id).filter((cid) => wanted.some((w) => w.course_id === cid));
    if (!sameJson(currentOrder, wanted.map((w) => w.course_id))) {
      const rest = items.filter((i) => !wanted.some((w) => w.course_id === i.course_id));
      const ordered = [...wanted.map((w) => byCourse.get(w.course_id)!), ...rest];
      await apiFetch(`${api}/${targetId}/items/reorder`, {
        method: "PATCH",
        body: JSON.stringify(ordered.map((item, i) => ({ id: item.id, order: i }))),
      });
    }
    for (const w of wanted) {
      const item = byCourse.get(w.course_id)!;
      const stage = blankToNull(w.stage);
      if (stage !== blankToNull(item.stage)) {
        await apiFetch(`${api}/${targetId}/items/${item.id}`, { method: "PATCH", body: JSON.stringify({ stage }) });
      }
    }
  } catch (err) {
    refresh(kind, targetId);
    return {
      ok: true,
      data: {
        target_id: targetId,
        warning: `The draft was created, but some of your edits weren't saved (${actionErrorMessage(err)}). Check the tabs below.`,
      },
    };
  }

  refresh(kind, targetId);
  return { ok: true, data: { target_id: targetId, warning: null } };
}

/** Improve: saves only the kept fields, and the suggested order when asked. */
export async function applyImproveProposalAction(
  id: string,
  kind: PathKind,
  targetId: string,
  input: { keep: ImproveField[]; order: boolean },
): Promise<ActionResult> {
  if (input.keep.length === 0 && !input.order) return { ok: false, error: "Tick at least one suggestion to keep." };
  try {
    await post(`/proposals/${id}/apply`, { keep: input.keep, order: input.order } satisfies ApplyBody);
    refresh(kind, targetId);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err, "Couldn't apply the suggestions.");
  }
}
