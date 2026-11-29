export type FeedStatus = "pending" | "approved" | "rejected" | "filtered" | "duplicate" | "closed" | "review";

export const FEED_STATUSES: { key: FeedStatus; label: string; help: string }[] = [
  { key: "pending", label: "Waiting for approval", help: "The AI says these fit our learners and are open to India. Approve to publish." },
  { key: "review", label: "Waiting for AI", help: "New roles the AI hasn't read yet (no AI model, an AI error, or over today's cap)." },
  { key: "approved", label: "Published", help: "Live on the Jobs page. Apply goes to the company's own posting." },
  { key: "filtered", label: "Filtered by AI", help: "Not relevant or not open to India, in the AI's view. You can still approve one." },
  { key: "duplicate", label: "Duplicates", help: "Same company and title as another role (another city, a re-post, or a job you posted by hand)." },
  { key: "rejected", label: "Rejected", help: "You said no. Rejecting a published role unpublishes its job." },
  { key: "closed", label: "Closed", help: "No longer on the company's board. Published ones were unpublished automatically." },
];

export type FeedCandidate = {
  id: string;
  company_name: string;
  title: string;
  location: string | null;
  is_remote: boolean;
  department: string | null;
  apply_url: string;
  posted_at: string | null;
  first_seen_at: string;
  closed_at: string | null;
  status: FeedStatus;
  ai_score: number | null;
  ai_summary: string | null;
  ai_reason: string | null;
  ai_skills: string[];
  ai_experience_min: number | null;
  ai_experience_max: number | null;
  ai_employment_type: string | null;
  ai_work_mode: string | null;
  ai_error: string | null;
  job_id: string | null;
  job_slug: string | null;
  description?: string | null;
};

export type FeedSource = {
  id: string;
  company_name: string;
  ats: string;
  board_token: string;
  board_url: string;
  logo_url: string | null;
  is_active: boolean;
  last_fetched_at: string | null;
  last_error: string | null;
  last_total: number;
  last_matched: number;
  pending: number;
  published: number;
};

export type FeedSettings = {
  enabled: boolean;
  title_keywords: string;
  locations: string;
  include_remote: boolean;
  ai_daily_cap: number;
  last_run_at: string | null;
  last_run_summary: string | null;
  counts: Record<FeedStatus, number>;
  reviewed_today: number;
  running: boolean;
};

export const ATS_LABELS: Record<string, string> = {
  greenhouse: "Greenhouse",
  lever: "Lever",
  ashby: "Ashby",
  smartrecruiters: "SmartRecruiters",
  workable: "Workable",
};
