/**
 * AI for learning paths and certification tracks (Phase 8c,
 * docs/course-studio.md "Paths and certifications (8c)"): the proposal shapes
 * the admin pages read from /api/admin/course-studio/paths, plus labels,
 * links and small helpers shared by the server pages and client components.
 * Plain module (no "use client").
 */
import { JOB_STATUS, NEUTRAL_CHIP, type JobLevel, type Money } from "@/lib/course-studio";

export const PATH_AI_API = "/api/admin/course-studio/paths";

export type PathKind = "path" | "certification";
export type ProposalAction = "build" | "improve" | "domains";
export type ProposalStatus = "queued" | "running" | "ready" | "failed" | "applied" | "discarded";

export type Faq = { question: string; answer: string };

/** Weights come back as numbers, numeric strings or null. */
export type Weight = number | string | null;

export type BuildCourse = { course_id: string; title: string; stage: string | null; reason: string | null };
export type MissingCourse = {
  title: string;
  reason: string | null;
  stage: string | null;
  level: string | null;
  after_course_id: string | null;
  job_id: string | null;
  /** Set once that course's studio job is approved and its draft course joined the path. */
  course_id?: string | null;
};
export type ExamFacts = {
  exam_duration: string | null;
  exam_questions: string | null;
  exam_fee: string | null;
  exam_delivery: string | null;
  official_url: string | null;
  exam_domains: { name: string; weight: Weight }[];
};

export type BuildProposal = {
  title: string;
  description: string | null;
  audience: string | null;
  prerequisites: string | null;
  outcomes: string[];
  faqs: Faq[];
  courses: BuildCourse[];
  missing: MissingCourse[];
  certification?: ExamFacts | null;
};

export type ImproveFields = {
  description?: string | null;
  audience?: string | null;
  prerequisites?: string | null;
  outcomes?: string[] | null;
  faqs?: Faq[] | null;
};
export type ImproveField = keyof ImproveFields;
export type ImproveProposal = {
  fields: ImproveFields;
  order: { course_id: string; title: string; stage: string | null }[];
  gaps: { title: string; reason: string | null }[];
};

export type DomainCover = {
  course_id: string;
  course_title: string;
  lesson_id: string | null;
  lesson_title: string | null;
};
export type MappedDomain = { name: string; weight: Weight; covered_by: DomainCover[]; uncovered: boolean };
export type DomainsProposal = { source_url: string | null; domains: MappedDomain[] };

export type Proposal<P = BuildProposal | ImproveProposal | DomainsProposal> = {
  id: string;
  kind: PathKind;
  action: ProposalAction;
  target_id: string | null;
  goal: string | null;
  status: ProposalStatus;
  error: string | null;
  cost_inr: Money;
  created_at: string;
  proposal: P | null;
};

export type StartProposalInput = {
  kind: PathKind;
  action: ProposalAction;
  goal?: string;
  audience?: string;
  level?: JobLevel;
  target_id?: string;
};

/** Build only: the review screen's edits; given values replace the proposal's. */
export type ApplyCopy = {
  title?: string;
  description?: string;
  audience?: string;
  prerequisites?: string;
  outcomes?: string[];
  faqs?: Faq[];
  certification?: Partial<Omit<ExamFacts, "exam_domains">> & { exam_domains?: { name: string; weight: number | null }[] };
  /** course id → stage label */
  stages?: Record<string, string | null>;
};

export type ApplyBody = { keep?: string[]; order?: boolean; course_ids?: string[]; copy?: ApplyCopy };

// Chip styles come from the studio's own status chips so both look the same.
const CHIP = {
  info: JOB_STATUS.building.className,
  warn: JOB_STATUS.outline_ready.className,
  good: JOB_STATUS.done.className,
  bad: JOB_STATUS.failed.className,
  neutral: NEUTRAL_CHIP,
};

export const PROPOSAL_STATUS: Record<ProposalStatus, { label: string; className: string; live?: boolean }> = {
  queued: { label: "Waiting to start", className: CHIP.info, live: true },
  running: { label: "AI is working", className: CHIP.info, live: true },
  ready: { label: "Ready to review", className: CHIP.warn },
  failed: { label: "Failed", className: CHIP.bad },
  applied: { label: "Applied", className: CHIP.good },
  discarded: { label: "Discarded", className: CHIP.neutral },
};
export const CHIP_CLASS = CHIP;

/** The worker holds a proposal at "queued" with the reason in `error` while a spend limit is reached. */
export function isPaused(p: Pick<Proposal, "status" | "error"> | null | undefined): boolean {
  // Matches the backend's PAUSE_PREFIX; a queued proposal with any other error is a retry after a failed attempt.
  return Boolean(p && p.status === "queued" && p.error?.startsWith("Paused"));
}

export function isProposalLive(status: ProposalStatus): boolean {
  return Boolean(PROPOSAL_STATUS[status]?.live);
}

type KindMeta = {
  /** "learning path" / "certification", for sentences. */
  noun: string;
  /** "Learning path" / "Certification", for headings. */
  Noun: string;
  adminBase: string;
  /** Existing admin CRUD API for the entity. */
  entityApi: string;
};

export const KIND_META: Record<PathKind, KindMeta> = {
  path: {
    noun: "learning path",
    Noun: "Learning path",
    adminBase: "/admin/learning-paths",
    entityApi: "/api/admin/learning-paths",
  },
  certification: {
    noun: "certification",
    Noun: "Certification",
    adminBase: "/admin/certifications",
    entityApi: "/api/admin/certifications",
  },
};

export function editHref(kind: PathKind, id: string, tab?: string): string {
  return `${KIND_META[kind].adminBase}/${id}/edit${tab ? `?tab=${tab}` : ""}`;
}

export function reviewHref(kind: PathKind, proposalId: string): string {
  return `${KIND_META[kind].adminBase}/new/ai/${proposalId}`;
}

export function newHref(kind: PathKind): string {
  return `${KIND_META[kind].adminBase}/new`;
}

/** The course studio job page for a course started from a missing-course row (8b). */
export function studioJobHref(jobId: string): string {
  return `/instructor/courses/new/ai/${jobId}`;
}

/** Course editor with a lesson selected (curriculum-model's "<kind>:<id>" item key). */
export function lessonEditHref(courseId: string, lessonId: string | null): string {
  const base = `/instructor/courses/${courseId}/edit`;
  return lessonId ? `${base}?item=${encodeURIComponent(`lesson:${lessonId}`)}` : base;
}

/** Course editor opened on "Add section with AI" (8b). */
export function aiSectionHref(courseId: string): string {
  return `/instructor/courses/${courseId}/edit?item=ai-section`;
}

export const IMPROVE_FIELDS: { key: ImproveField; label: string; list?: boolean }[] = [
  { key: "description", label: "Description" },
  { key: "audience", label: "Who it's for" },
  { key: "prerequisites", label: "Before you start" },
  { key: "outcomes", label: "What you'll be able to do", list: true },
  { key: "faqs", label: "FAQs", list: true },
];

/** Fields an improve proposal actually suggests, in display order. */
export function suggestedFields(fields: ImproveFields | null | undefined): ImproveField[] {
  if (!fields) return [];
  return IMPROVE_FIELDS.map((f) => f.key).filter((k) => fields[k] !== undefined && fields[k] !== null);
}

export function weightNumber(w: Weight | undefined): number | null {
  if (w === null || w === undefined || w === "") return null;
  const n = Number(String(w).replace("%", "").trim());
  return Number.isFinite(n) ? n : null;
}

/** "28%", or "—" when unknown. */
export function formatWeight(w: Weight | undefined): string {
  const n = weightNumber(w);
  return n === null ? "—" : `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
}

/** The newest proposal of one action from GET /proposals?target_id= (already newest first). */
export function latestOf<P>(proposals: Proposal[] | null | undefined, action: ProposalAction): Proposal<P> | null {
  return ((proposals ?? []).find((p) => p.action === action) as Proposal<P> | undefined) ?? null;
}

/** Trimmed text, or null when blank. */
export function blankToNull(v: string | null | undefined): string | null {
  const t = (v ?? "").trim();
  return t ? t : null;
}
