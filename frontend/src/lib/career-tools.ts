export type AtsResult = {
  score: number;
  keyword_score: number;
  verdict: string;
  matched_keywords: string[];
  missing_keywords: string[];
  formatting_issues: string[];
  suggestions: string[];
};

export type ApplyKit = {
  job_id: string;
  has_cv: boolean;
  ats: AtsResult | null;
  ats_at: string | null;
  cover_letter: string | null;
  cover_tone: string | null;
  cover_at: string | null;
  application_status: AppStatus | null;
  tones: string[];
};

export type AppStatus = "SAVED" | "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED";

export const APP_STATUS: { key: AppStatus; label: string; tone: string }[] = [
  { key: "SAVED", label: "Saved", tone: "bg-background text-foreground" },
  { key: "APPLIED", label: "Applied", tone: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  { key: "INTERVIEW", label: "Interview", tone: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  { key: "OFFER", label: "Offer", tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  { key: "REJECTED", label: "Rejected", tone: "bg-red-500/10 text-red-700 dark:text-red-400" },
];

export type Application = {
  job_id: string;
  job_slug: string;
  job_title: string;
  company_name: string;
  location: string | null;
  job_open: boolean;
  status: AppStatus;
  notes: string | null;
  applied_at: string | null;
  updated_at: string;
};

export type Applications = { items: Application[]; alerts_enabled: boolean; statuses: AppStatus[] };

export type InterviewAnswer = { answer: string; score: number; feedback: string; strong_answer: string };

export type Interview = {
  id: string;
  role_title: string;
  job_slug: string | null;
  status: "in_progress" | "completed";
  questions: { skill: string; question: string; good_answer?: string }[];
  answers: InterviewAnswer[];
  overall_score: number | null;
  summary: string | null;
  strengths: string[];
  improvements: string[];
  created_at: string;
  completed_at: string | null;
};

export type InterviewListItem = {
  id: string;
  role_title: string;
  status: "in_progress" | "completed";
  answered: number;
  total: number;
  overall_score: number | null;
  created_at: string;
};

export const TONE_LABELS: Record<string, string> = {
  professional: "Professional",
  warm: "Warm",
  concise: "Short",
  fresher: "Fresher / career switch",
};
