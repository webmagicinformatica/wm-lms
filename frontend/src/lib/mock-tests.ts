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
  referral_credits: number;
  recent_attempts: MockAttemptSummary[];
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
};
