"use server";

/**
 * Server Actions for AI on learning paths and certification tracks (Phase 8c).
 * Shared by both editors (each takes the kind); the certification-only domain
 * map lives in app/admin/certifications/ai-actions.ts.
 */
import { revalidatePath } from "next/cache";

import { apiFetch } from "@/lib/api-client";
import { safeApiPath } from "@/lib/safe-api-path";
import { handleActionError } from "@/lib/action-error";
import type { ActionResult } from "@/lib/action-result";
import {
  KIND_META,
  PATH_AI_API,
  blankToNull,
  weightNumber,
  type ApplyBody,
  type ApplyCopy,
  type Faq,
  type ImproveField,
  type PathKind,
  type Proposal,
  type StartProposalInput,
} from "@/lib/path-ai";

function refresh(kind: PathKind, targetId?: string | null) {
  const meta = KIND_META[kind];
  if (!meta) return; // a forged kind: the backend already refused or accepted on its own terms
  revalidatePath(meta.adminBase, "layout");
  if (targetId) revalidatePath(`${meta.adminBase}/${targetId}/edit`);
}

async function post<T = unknown>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(`${PATH_AI_API}${safeApiPath(path)}`, {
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

/** Lines and FAQ rows with blanks dropped, as the editor saves them. */
const cleanLines = (lines: string[]) => lines.map((l) => l.trim()).filter(Boolean);
const cleanFaqs = (faqs: Faq[]) =>
  faqs
    .map((f) => ({ question: (f.question ?? "").trim(), answer: (f.answer ?? "").trim() }))
    .filter((f) => f.question && f.answer);

/**
 * Create from a build proposal. The review screen's edits go in apply's
 * `copy` (they replace the proposal's values; the description is sent as
 * typed and turned into safe HTML by the backend), `course_ids` sets the
 * included courses and their order, and `copy.stages` the edited stages.
 */
export async function applyBuildProposalAction(
  id: string,
  kind: PathKind,
  edits: BuildEdits,
): Promise<ActionResult<{ target_id: string }>> {
  const title = edits.title.trim();
  if (!title) return { ok: false, error: "Give it a title first." };

  const copy: ApplyCopy = {
    title,
    description: edits.description.trim(),
    faqs: cleanFaqs(edits.faqs),
    stages: Object.fromEntries(edits.courses.map((c) => [c.course_id, blankToNull(c.stage)])),
  };
  if (kind === "path") {
    copy.audience = edits.audience.trim();
    copy.prerequisites = edits.prerequisites.trim();
    copy.outcomes = cleanLines(edits.outcomes);
  } else if (edits.facts) {
    copy.certification = {
      exam_duration: blankToNull(edits.facts.exam_duration),
      exam_questions: blankToNull(edits.facts.exam_questions),
      exam_fee: blankToNull(edits.facts.exam_fee),
      exam_delivery: blankToNull(edits.facts.exam_delivery),
      official_url: blankToNull(edits.facts.official_url),
      exam_domains: (edits.domains ?? [])
        .map((d) => {
          const w = weightNumber(d.weight);
          return { name: d.name.trim(), weight: w === null ? null : Math.round(Math.min(100, Math.max(0, w))) };
        })
        .filter((d) => d.name),
    };
  }

  try {
    const applied = await post<{ kind: PathKind; target_id: string }>(`/proposals/${id}/apply`, {
      course_ids: edits.courses.map((c) => c.course_id),
      copy,
    } satisfies ApplyBody);
    refresh(kind, applied.target_id);
    return { ok: true, data: { target_id: applied.target_id } };
  } catch (err) {
    return handleActionError(err, `Couldn't create the ${KIND_META[kind]?.noun ?? "draft"}.`);
  }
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
