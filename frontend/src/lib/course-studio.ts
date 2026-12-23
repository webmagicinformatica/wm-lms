/**
 * AI course studio (docs/course-studio.md): the shapes the admin pages read
 * from /api/admin/course-studio, plus labels, colors and small helpers the
 * server pages and client components share. Plain module (no "use client").
 */

/** Rupee amounts come back as numbers or Decimal strings. */
export type Money = number | string;

export type ModelPrice = { in: number; cached_in: number; out: number };

export type StudioSettings = {
  enabled: boolean;
  provider_id: string | null;
  provider_name: string | null;
  main_model: string;
  light_model: string;
  period_cap_inr: Money;
  daily_cap_inr: Money;
  billing_day: number;
  usd_inr: Money;
  prices: Record<string, ModelPrice>;
  brand_name: string;
  style_notes: string | null;
  render_repo: string;
  render_workflow: string;
  render_enabled: boolean;
  has_github_token: boolean;
  has_render_secret: boolean;
  /** Video pipeline (8d): whether a pipeline token is set, and its last 4 characters. */
  has_pipeline_token: boolean;
  pipeline_token_hint: string | null;
  /** Courses whose lessons get videos first, in order. */
  pipeline_course_ids: string[];
};

export type StudioSettingsInput = Omit<
  StudioSettings,
  "provider_name" | "has_github_token" | "has_render_secret" | "has_pipeline_token" | "pipeline_token_hint" | "pipeline_course_ids"
> & {
  /** Write-only: omit to keep the saved token, "" to clear it. */
  github_token?: string;
  /** Omit to keep the saved priority list. */
  pipeline_course_ids?: string[];
};

export type PipelineCourse = { id: string; title: string; status: string; remaining_lessons: number };

/** GET /api/admin/course-studio/pipeline-status: the same numbers as the pipeline's /status, plus its courses. */
export type PipelineStatus = {
  claimed: number;
  attached_blob: number;
  attached_youtube: number;
  remaining_lessons: number;
  empty_courses: number;
  courses: PipelineCourse[];
};

export type StudioUsage = {
  period_start: string;
  period_end: string;
  period_spent_inr: Money;
  period_cap_inr: Money;
  today_spent_inr: Money;
  daily_cap_inr: Money;
  by_model: { model: string; calls: number; input_tokens: number; output_tokens: number; cost_inr: Money }[];
  recent: { created_at: string; purpose: string; model: string; cost_inr: Money; job_id: string | null }[];
};

export type JobStatus = "outlining" | "outline_ready" | "building" | "paused" | "done" | "failed" | "cancelled";
export type JobLevel = "beginner" | "intermediate" | "advanced";
export type ItemKind = "lesson" | "lab";
export type ItemStatus = "queued" | "running" | "done" | "failed";
export type RenderStatus = "none" | "queued" | "rendering" | "done" | "failed" | "outdated";

/** `course` from a topic, `section` from Add section with AI, `editor` holds actions started in the course editor. */
export type JobKind = "course" | "section" | "editor";

export type StudioJob = {
  id: string;
  /** Missing on jobs from before Phase 8b; treat as "course". */
  kind?: JobKind;
  topic: string;
  status: JobStatus;
  course_id: string | null;
  course_title: string | null;
  items_total: number;
  items_done: number;
  items_failed: number;
  cost_inr: Money;
  created_at: string;
  updated_at: string;
  pause_reason: string | null;
  error: string | null;
};

export type OutlineItem = { kind: ItemKind; title: string; goals: string[]; minutes: number };
export type OutlineSection = { title: string; items: OutlineItem[] };
export type Outline = {
  title: string;
  subtitle: string;
  description: string;
  who_this_is_for: string[];
  prerequisites: string[];
  learning_outcomes: string[];
  sections: OutlineSection[];
};

export type StudioItem = {
  id: string;
  section_index: number;
  position: number;
  kind: ItemKind;
  /** "create" for items an outline made; other modes come from course-editor actions. Missing on older backends. */
  mode?: ItemMode;
  title: string;
  step: string | null;
  status: ItemStatus;
  attempts: number;
  error: string | null;
  lesson_id: string | null;
  quiz_id: string | null;
  render_status: RenderStatus;
  render_error: string | null;
  video_seconds: number | null;
  cost_inr: Money;
  has_script: boolean;
  has_lab: boolean;
};

export type StudioJobDetail = StudioJob & {
  audience: string | null;
  level: JobLevel | null;
  target_lessons: number;
  target_minutes: number;
  notes: string | null;
  outline: Outline | null;
  items: StudioItem[];
};

export type ScriptLine = { id: string; scene: string; emo?: string | null; text: string; cap?: string | null; say?: string | null };
export type Script = { title?: string; subtitle?: string; lines: ScriptLine[] };
/** As the studio stores it (the quiz model's shape), or flat. Read with `quizQuestionsOf`. */
export type QuizQuestion = {
  prompt: string;
  type?: string;
  data?: { options?: string[]; correct_index?: number } | null;
  options?: string[];
  correct_index?: number;
  explanation?: string | null;
};

/** Questions with their options and answer flattened, whichever shape the quiz is stored in. */
export function quizQuestionsOf(
  quiz: { questions?: QuizQuestion[] } | null | undefined,
): { prompt: string; options: string[]; correct_index: number; explanation?: string | null }[] {
  const qs = Array.isArray(quiz?.questions) ? quiz.questions : [];
  return qs
    .filter((q) => q && typeof q === "object")
    .map((q) => ({
      prompt: String(q.prompt ?? ""),
      options: (Array.isArray(q.data?.options) ? q.data.options : Array.isArray(q.options) ? q.options : []).map(String),
      correct_index: q.data?.correct_index ?? q.correct_index ?? -1,
      explanation: q.explanation,
    }));
}

export type StudioItemDetail = StudioItem & {
  script: Script | null;
  scene_plan: unknown;
  body_md: string | null;
  quiz: { questions: QuizQuestion[] } | null;
  lab_md: string | null;
  review_notes: string | null;
};

export const LEVELS: { value: JobLevel; label: string }[] = [
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const CHIP = "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium";
const TONE = {
  neutral: "bg-background text-muted ring-1 ring-inset ring-border",
  info: "bg-accent/15 text-foreground",
  good: "bg-success/10 text-success",
  warn: "bg-warning/10 text-warning",
  bad: "bg-danger/10 text-danger",
} as const;

export const JOB_STATUS: Record<JobStatus, { label: string; className: string; live?: boolean }> = {
  outlining: { label: "Writing outline", className: `${CHIP} ${TONE.info}`, live: true },
  outline_ready: { label: "Outline ready", className: `${CHIP} ${TONE.warn}` },
  building: { label: "Building", className: `${CHIP} ${TONE.info}`, live: true },
  paused: { label: "Paused", className: `${CHIP} ${TONE.warn}` },
  done: { label: "Done", className: `${CHIP} ${TONE.good}` },
  failed: { label: "Failed", className: `${CHIP} ${TONE.bad}` },
  cancelled: { label: "Cancelled", className: `${CHIP} ${TONE.neutral}` },
};

export const ITEM_STATUS: Record<ItemStatus, { label: string; className: string }> = {
  queued: { label: "Queued", className: `${CHIP} ${TONE.neutral}` },
  running: { label: "Working", className: `${CHIP} ${TONE.info}` },
  done: { label: "Done", className: `${CHIP} ${TONE.good}` },
  failed: { label: "Failed", className: `${CHIP} ${TONE.bad}` },
};

export const RENDER_STATUS: Record<RenderStatus, { label: string; className: string }> = {
  none: { label: "No video", className: `${CHIP} ${TONE.neutral}` },
  queued: { label: "Video queued", className: `${CHIP} ${TONE.info}` },
  rendering: { label: "Rendering", className: `${CHIP} ${TONE.info}` },
  done: { label: "Video ready", className: `${CHIP} ${TONE.good}` },
  failed: { label: "Video failed", className: `${CHIP} ${TONE.bad}` },
  // Regenerated after rendering: the old video still plays until a new one lands.
  outdated: { label: "Video outdated", className: `${CHIP} ${TONE.warn}` },
};

export const NEUTRAL_CHIP = `${CHIP} ${TONE.neutral}`;

/** The worker's step names, as a person would say them. Unknown steps show as is. */
const STEP_LABELS: Record<string, string> = {
  script: "Narration script",
  review: "Review",
  review_fix: "Review and fix",
  scene_plan: "Scene plan",
  scenes: "Scene plan",
  reading: "Reading text",
  body: "Reading text",
  body_md: "Reading text",
  quiz: "Quiz",
  lab: "Lab guide",
  lab_md: "Lab guide",
  lab_review: "Lab review",
  write: "Saving to course",
  save: "Saving to course",
  script_from_text: "Narration script from the text",
  render: "Rendering the video",
  improve: "Improving the text",
  done: "Finished",
};

export function stepLabel(step: string | null | undefined): string | null {
  if (!step) return null;
  return STEP_LABELS[step] ?? step.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

/** Items that have a narration script and no video on the way yet. */
export function renderableItems(items: StudioItem[]): StudioItem[] {
  return items.filter(
    (i) => i.kind === "lesson" && i.status === "done" && i.has_script && (i.render_status === "none" || i.render_status === "failed"),
  );
}

/** Whether the job page should keep refreshing itself. */
export function isLive(status: JobStatus): boolean {
  return Boolean(JOB_STATUS[status]?.live);
}

/** 10 → "10th", 1 → "1st", 22 → "22nd". */
export function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}

export function num(v: Money | null | undefined): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

/** "₹1,234" for whole amounts, "₹12.40" otherwise; tiny amounts keep 2 decimals. */
export function inr(v: Money | null | undefined): string {
  const n = num(v);
  const whole = Math.abs(n - Math.round(n)) < 0.005;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatDate(iso: string, withTime = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : { year: "numeric" }),
  });
}

export function formatSeconds(s: number | null | undefined): string | null {
  if (!s) return null;
  const total = Math.round(s); // round first so 119.6 s reads "2:00", not "1:60"
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

/**
 * A rough cost range (₹) for building an approved outline, from the studio's
 * own prices. Per lesson: script, review and scene plan on the main model,
 * reading text and quiz on the light model; per lab: guide and review on the
 * main model. Token counts are deliberately generous guesses (~145 spoken
 * words a minute, prompts carrying the outline and style rules), so the real
 * spend normally lands inside the range.
 */
export function estimateBuildCost(outline: Outline, settings: StudioSettings): { low: number; high: number } | null {
  const rate = num(settings.usd_inr);
  const main = settings.prices?.[settings.main_model];
  const light = settings.prices?.[settings.light_model];
  if (!rate || !main || !light) return null;
  const cost = (p: ModelPrice, inTok: number, outTok: number) => ((inTok * p.in + outTok * p.out) / 1_000_000) * rate;
  let total = 0;
  for (const section of outline.sections) {
    for (const item of section.items) {
      const minutes = Math.max(1, Number(item.minutes) || 8);
      const scriptTokens = minutes * 145 * 1.5;
      if (item.kind === "lab") {
        total += cost(main, 4000, 3500) + cost(main, 6000, 2000);
      } else {
        total +=
          cost(main, 4000, scriptTokens) + // script
          cost(main, 4000 + scriptTokens, scriptTokens) + // review + fix
          cost(main, 3000 + scriptTokens, 2500) + // scene plan
          cost(light, 3000 + scriptTokens, 2500) + // reading text
          cost(light, 2500, 1500); // quiz
      }
    }
  }
  return { low: total * 0.6, high: total * 1.6 };
}

export function countItems(outline: Outline): { lessons: number; labs: number; minutes: number } {
  let lessons = 0;
  let labs = 0;
  let minutes = 0;
  for (const s of outline.sections) {
    for (const i of s.items) {
      if (i.kind === "lab") labs += 1;
      else lessons += 1;
      minutes += Number(i.minutes) || 0;
    }
  }
  return { lessons, labs, minutes };
}

// ---------------------------------------------------------------------------
// Course editor integration (Phase 8b): GET /courses/{id}/ai and friends.
// ---------------------------------------------------------------------------

export type ItemMode = "create" | "fill" | "video" | "improve";
export type LessonAIAction = "write" | "improve" | "video";

/** The one AI item a lesson keeps (reused for every action on it). */
export type LessonAI = {
  item_id: string;
  job_id: string;
  /** Missing from older backends; treat as "lesson". */
  kind?: ItemKind | "quiz";
  mode: ItemMode;
  /** "stopped": it was queued in a job that was cancelled, so it will never run. */
  status: ItemStatus | "stopped";
  /** "admin" or "limit" while the item's job is paused. */
  paused?: "admin" | "limit" | null;
  step: string | null;
  error: string | null;
  render_status: RenderStatus;
  render_error: string | null;
  render_run_url: string | null;
  video_seconds: number | null;
  has_proposal: boolean;
  cost_inr: Money;
  updated_at: string;
};

export type SectionJob = {
  id: string;
  status: JobStatus;
  brief: string;
  outline: Outline | null;
  error: string | null;
  cost_inr: Money;
};

export type CourseAI = {
  enabled: boolean;
  render_enabled: boolean;
  lessons: Record<string, LessonAI>;
  active: {
    items_total: number;
    items_done: number;
    items_failed: number;
    items_running: number;
    cost_inr: Money;
    paused_reason: string | null;
    job_ids: string[];
  };
  section_jobs: SectionJob[];
  empty_lesson_ids: string[];
  estimate_inr: { fill_per_lesson: Money; video_per_lesson: Money; improve_per_lesson: Money };
};

/** GET …/lessons/{id}/ai/proposal: `html` and `current_html` are both sanitised by the backend (nh3). */
export type LessonProposal = { html: string; current_html: string; notes: string | null };

/** Which action re-runs an item of this mode (Retry). */
export const MODE_ACTION: Record<ItemMode, LessonAIAction> = {
  create: "write",
  fill: "write",
  video: "video",
  improve: "improve",
};

export const MODE_LABEL: Record<ItemMode, string> = {
  create: "Writing the lesson",
  fill: "Writing the lesson",
  video: "Making the video",
  improve: "Improving the text",
};

export type LessonBadge = { label: string; short: string; className: string; live?: boolean };

/** The badge a lesson shows in the curriculum tree, or null when there is nothing to say. */
export function lessonBadge(ai: LessonAI | null | undefined): LessonBadge | null {
  if (!ai) return null;
  if (ai.has_proposal) return { label: "AI proposal ready", short: "Review", className: `${CHIP} ${TONE.warn}` };
  if (ai.status === "running") {
    const label = ai.mode === "video" ? "Making video" : ai.mode === "improve" ? "Improving" : "Writing";
    return { label: `AI: ${label.toLowerCase()}`, short: label, className: `${CHIP} ${TONE.info}`, live: true };
  }
  if (ai.status === "queued") {
    return ai.paused
      ? { label: "AI: paused", short: "Paused", className: `${CHIP} ${TONE.warn}` }
      : { label: "AI: queued", short: "Queued", className: `${CHIP} ${TONE.neutral}` };
  }
  if (ai.status === "failed") return { label: "AI failed", short: "Failed", className: `${CHIP} ${TONE.bad}` };
  if (ai.render_status === "queued" || ai.render_status === "rendering") {
    return { label: "Video rendering", short: "Rendering", className: `${CHIP} ${TONE.info}`, live: true };
  }
  if (ai.render_status === "failed") return { label: "Video failed", short: "Video failed", className: `${CHIP} ${TONE.bad}` };
  return null;
}

/** Work on this lesson that the editor should keep refreshing for. */
export function isLessonAILive(ai: LessonAI | null | undefined): boolean {
  if (!ai) return false;
  return (
    (ai.status === "queued" && !ai.paused) ||
    ai.status === "running" ||
    ai.render_status === "queued" ||
    ai.render_status === "rendering"
  );
}

/** Whether anything in the course editor's AI data is still moving. */
export function isCourseAILive(ai: CourseAI): boolean {
  return (
    ai.active.items_running > 0 ||
    (ai.active.paused_reason === null && ai.active.items_done + ai.active.items_failed < ai.active.items_total) ||
    ai.section_jobs.some((j) => j.status === "outlining") ||
    Object.values(ai.lessons).some(isLessonAILive)
  );
}

/**
 * Where a studio job is worked on now that the studio list is gone: a section
 * job in its course editor's Add section pane, an approved course job in its
 * course editor. Null while a new course's outline is still being written or
 * reviewed (that lives at /instructor/courses/new/ai/{id}).
 */
/** A new-course outline that hasn't been approved yet (lives at /instructor/courses/new/ai/{id}). */
export function isOpenOutline(job: Pick<StudioJob, "kind" | "status" | "items_total">): boolean {
  return (job.kind ?? "course") === "course" && job.items_total === 0 && !["building", "done", "cancelled"].includes(job.status);
}

export function jobHome(job: Pick<StudioJobDetail, "kind" | "course_id" | "status" | "items">): string | null {
  if (!job.course_id) return null;
  if (job.kind === "section") return `/instructor/courses/${job.course_id}/edit?tab=curriculum&item=ai-section`;
  const approved = job.kind === "editor" || job.items.length > 0 || job.status === "building" || job.status === "done";
  return approved ? `/instructor/courses/${job.course_id}/edit?tab=curriculum` : null;
}
