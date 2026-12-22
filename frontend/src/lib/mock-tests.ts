/** Types for /api/mock-tests (backend app/api/routes/mock_tests.py). */

export type MockExamSummary = {
  id: string;
  title: string;
  question_count: number;
  best_percent: number | null;
  attempts: number;
  in_progress_attempt_id: string | null;
};

export type MockAttemptSummary = {
  id: string;
  exam_id: string;
  exam_title: string;
  started_at: string;
  submitted_at: string | null;
  percent: number | null;
  passed: boolean | null;
};

export type MockReadinessStatus = {
  question_count: number;
  duration_minutes: number;
  latest: {
    id: string;
    started_at: string;
    submitted_at: string | null;
    score: number | null;
    total: number | null;
    percent: number | null;
    label: string | null;
  } | null;
  running_attempt_id: string | null;
  next_available_at: string | null;
  can_start: boolean;
};

export type MockSampleQuestion = {
  id: string;
  type: "single" | "multiple";
  choose: number;
  domain: string | null;
  prompt: string;
  options: string[];
  correct: number[];
  explanation: string | null;
  references: { title: string; url: string }[];
};

/** An exam domain with a public practice page: /mock-tests/<slug>/practice/<slug> (P6-05). */
export type MockPracticeDomain = { name: string; slug: string; weight: number; question_count: number };

/** GET /api/mock-tests/{slug}/practice/{domain}: questions outside the readiness set and samples. */
export type MockPracticePage = {
  pack_id: string;
  certification_slug: string;
  certification_title: string;
  exam_code: string;
  pass_percent: number;
  exam_count: number;
  total_questions: number;
  premium_enabled: boolean;
  domain: MockPracticeDomain;
  questions: MockSampleQuestion[];
  domains: MockPracticeDomain[];
  /** The signed-in learner's readiness check; null when signed out. */
  readiness: MockReadinessStatus | null;
};

/** How a learner has the full exams; null = no access. */
export type MockAccess = "admin" | "premium" | "purchased" | null;

export type MockPack = {
  id: string;
  certification_slug: string;
  certification_title: string;
  exam_code: string;
  price: string;
  currency: string;
  duration_minutes: number;
  pass_percent: number;
  domains: { name: string; weight: number }[];
  exams: MockExamSummary[];
  owned: boolean;
  access: MockAccess;
  /** Premium is on for the site: mock tests are part of Premium, not sold. */
  premium_enabled: boolean;
  /** This pack can be bought on its own: while Premium is off, or (Premium on) when it's sold separately (MT-01). */
  sales_open: boolean;
  referral_credits: number;
  recent_attempts: MockAttemptSummary[];
  readiness: MockReadinessStatus | null;
  certification_description: string | null;
  exam_facts: Partial<Record<"duration" | "questions" | "fee" | "delivery" | "official_url", string>>;
  faqs: { question: string; answer: string }[];
  samples: MockSampleQuestion[];
  /** Exam domains with a public practice-questions page (P6-05). */
  practice_domains: MockPracticeDomain[];
  related_courses: { slug: string; title: string; thumbnail_url: string | null; stage: string | null }[];
  match_terms: string[];
};

export type MockQuestion = {
  id: string;
  type: "single" | "multiple";
  choose: number;
  domain: string | null;
  prompt: string;
  options: string[];
};

export type MockQuestionResult = MockQuestion & {
  correct: number[];
  selected: number[];
  is_correct: boolean;
  explanation: string | null;
  references: { title: string; url: string }[];
};

export type MockAttempt = {
  id: string;
  exam_id: string;
  exam_title: string;
  exam_code: string;
  certification_slug: string;
  pass_percent: number;
  started_at: string;
  deadline_at: string;
  server_now: string;
  submitted_at: string | null;
  answers: Record<string, number[]>;
  flagged: string[];
  questions: MockQuestion[] | null;
  score: number | null;
  total: number | null;
  percent: number | null;
  scaled_score: number | null;
  passed: boolean | null;
  domain_results: { domain: string; correct: number; total: number }[] | null;
  results: MockQuestionResult[] | null;
  /** AI tutor on the review screen (Premium); null while Premium is off. */
  tutor: MockTutorState | null;
  /** Study plan: "available" (member), "locked" (no Premium), null (off). */
  study_plan: "available" | "locked" | null;
};

export type MockTutorState =
  | { status: "available"; daily_limit: number; remaining_today: number; answers: Record<string, string> }
  | { status: "locked" | "unavailable"; daily_limit: number };

export type MockStudyPlan = {
  pass_percent: number;
  domains: {
    domain: string;
    correct: number;
    total: number;
    percent: number;
    weight: number | null;
    lessons: { lesson_id: string; lesson_title: string; course_slug: string; course_title: string }[];
  }[];
  next_exam: { id: string; title: string; reason: string; in_progress_attempt_id: string | null } | null;
  matched_by: "ai" | "keywords";
};

export type ReadinessQuestionResult = MockQuestion & {
  number: number;
  correct: number[];
  selected: number[];
  is_correct: boolean;
  explanation: string | null;
  references: { title: string; url: string }[];
};

export type MockReadinessAttempt = {
  id: string;
  pack_id: string;
  exam_code: string;
  certification_slug: string;
  certification_title: string;
  pass_percent: number;
  started_at: string;
  deadline_at: string;
  server_now: string;
  submitted_at: string | null;
  answers: Record<string, number[]>;
  questions: MockQuestion[] | null;
  score: number | null;
  total: number | null;
  percent: number | null;
  label: string | null;
  weakest_domain: string | null;
  domain_results: { domain: string; correct: number; total: number }[] | null;
  reviewed: ReadinessQuestionResult[] | null;
  locked: { id: string; number: number; domain: string | null; prompt: string; outcome: "correct" | "incorrect" | "unanswered" }[] | null;
  next_available_at: string | null;
  access: MockAccess;
  premium_enabled: boolean;
  full_exam_count: number;
  first_exam_id: string | null;
  /** MT-01: also sold on its own (a secondary link to the pack page's #buy). */
  sales_open?: boolean;
  price?: string | null;
  currency?: string;
};

/** The "Practice for <exam>" card (course page, lesson Jobs tab, dashboard). */
export type MockPracticeCard = {
  /** Sold on its own too (MT-01): "or buy just this mock test for ₹199". */
  sales_open?: boolean;
  price?: string | null;
  currency?: string;
  pack_id: string;
  certification_slug: string;
  certification_title: string;
  exam_code: string;
  exam_count: number;
  question_count: number;
  pass_percent: number;
  premium_enabled: boolean;
  access: MockAccess;
  latest_percent: number | null;
  latest_label: string | null;
  latest_attempt_id: string | null;
  next_available_at: string | null;
};

export type MockPackAdmin = {
  id: string;
  certification_title: string;
  certification_slug: string;
  exam_code: string;
  price: string;
  is_published: boolean;
  exam_count: number;
  question_count: number;
  buyers: number;
  premium_enabled: boolean;
  /** Also sold on its own next to Premium (MT-01). */
  sold_separately: boolean;
};

/** "7 Dec 2026" (India time), for retake dates. */
export function indiaDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/** Colour family for a readiness / exam score against the pass mark. */
export function scoreTone(percent: number, passPercent: number): "good" | "close" | "low" {
  if (percent >= passPercent) return "good";
  if (percent >= passPercent - 15) return "close";
  return "low";
}

export const TONE_TEXT = {
  good: "text-emerald-700 dark:text-emerald-400",
  close: "text-amber-700 dark:text-amber-300",
  low: "text-red-700 dark:text-red-400",
} as const;

function normalise(text: string): string {
  return ` ${text.toLowerCase().replace(/<[^>]+>/g, " ").replace(/[^a-z0-9]+/g, " ").trim()} `;
}

/** The first pack whose exam code or certification name appears in `text`
 * (a job's title, tags and description). Names also match without
 * "Certified" ("AWS Solutions Architect Associate"). */
export function coveredCertification(text: string, packs: MockPack[]): MockPack | null {
  const hay = normalise(text);
  for (const pack of packs) {
    const terms = pack.match_terms.flatMap((t) => [t, t.replace(/\bcertified\b/i, "")]);
    if (terms.some((t) => normalise(t).trim().length >= 4 && hay.includes(normalise(t)))) return pack;
  }
  return null;
}

export const TONE_STROKE = {
  good: "stroke-emerald-500",
  close: "stroke-amber-500",
  low: "stroke-red-500",
} as const;
