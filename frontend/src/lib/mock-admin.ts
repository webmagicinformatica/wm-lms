/** Admin > Mock Tests types (backend app/api/routes/mock_tests.py admin section). */

export type MockQuestionAdmin = {
  id: string;
  order: number;
  type: "single" | "multiple";
  choose: number;
  domain: string | null;
  prompt: string;
  options: string[];
  correct: number[];
  explanation: string | null;
  references: { title?: string; url: string }[];
};

export type MockQuestionInput = Omit<MockQuestionAdmin, "id" | "order" | "choose">;

type Stats = { attempts: number; completed: number; avg_percent: number | null; pass_rate: number | null };

export type MockPackDetail = {
  id: string;
  certification_title: string;
  certification_slug: string;
  exam_code: string;
  price: string;
  /** Premium on: the pack is part of Premium, and also sold on its own at `price` when `sold_separately` (MT-01). */
  premium_enabled: boolean;
  sold_separately: boolean;
  readiness: { checks: number; learners: number; avg_percent: number | null };
  duration_minutes: number;
  pass_percent: number;
  is_published: boolean;
  domains: { name: string; weight?: number; questions: number }[];
  exams: ({ id: string; title: string; question_count: number } & Stats)[];
  stats: Stats & { buyers: number; learners: number };
  recent_attempts: {
    id: string;
    user_name: string;
    user_email: string;
    exam_title: string;
    started_at: string;
    submitted_at: string | null;
    percent: number | null;
    passed: boolean | null;
  }[];
  buyers: { user_name: string; user_email: string; amount: string; via: string; date: string }[];
};

export type ImportResult = { ok: boolean; problems: string[]; log: string[] };
