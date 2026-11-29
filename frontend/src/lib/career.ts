/** Types for /api/career (backend app/api/routes/career.py). */

export type CareerSkill = {
  name: string;
  verified: boolean;
  sources: { kind: "course" | "mock_test"; title: string; url: string }[];
};

export type JobMatch = {
  job_id: string;
  slug: string;
  title: string;
  company_name: string;
  location: string | null;
  work_mode: string;
  employment_type: string;
  score: number;
  matched: string[];
  missing: string[];
  gap_courses: Record<string, { title: string; url: string }>;
};

export type CareerMatches = {
  premium: boolean;
  total_jobs: number;
  good_matches: number;
  best_score: number;
  matches: JobMatch[];
};

export type CourseCareer = { premium: boolean; job_count: number; jobs: JobMatch[] };
