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
  /** Looks like one of the learner's target roles (Premium onboarding). */
  target_fit?: boolean;
  /** Listed pay below their expected CTC / asks for more experience (P4-01). */
  fit_notes?: string[];
};

/** GET /api/career/home (backend app/api/routes/career_home.py), Premium only. */
/** A skill the jobs that fit a member ask for most (P6-09), with a course that teaches it. */
export type SkillToLearn = { name: string; jobs: number; course_title: string | null; course_url: string | null };

export type CareerHome = {
  /** False until a finished course or passed exam verifies a skill: jobs are then ranked by role fit. */
  has_verified_skills: boolean;
  skills_to_learn: SkillToLearn[];
  target_roles: string[];
  onboarding_completed: boolean;
  extras_needed: boolean;
  top_jobs: JobMatch[];
  good_matches: number;
  total_jobs: number;
  has_cv: boolean;
  interview: {
    role: string | null;
    focus: string | null;
    focus_reason: "weak_area" | "missing" | null;
    in_progress_id: string | null;
    in_progress_role: string | null;
    answered: number;
    total: number;
    latest_id: string | null;
    latest_role: string | null;
    latest_score: number | null;
    completed: number;
  };
  applications: {
    counts: Record<"SAVED" | "APPLIED" | "INTERVIEW" | "OFFER" | "REJECTED", number>;
    total: number;
    follow_ups: { job_id: string; job_slug: string; job_title: string; company_name: string; applied_at: string; days: number }[];
  };
  readiness: {
    attempt_id: string;
    certification: string;
    certification_slug: string;
    exam_title: string;
    percent: number;
    pass_percent: number;
    passed: boolean;
    weakest_domain: string | null;
    submitted_at: string;
  } | null;
};

export type CareerMatches = {
  premium: boolean;
  total_jobs: number;
  good_matches: number;
  best_score: number;
  matches: JobMatch[];
};

export type CourseCareer = {
  course_id: string;
  premium: boolean;
  job_count: number;
  /** Skills the course teaches: the lesson Careers tab shows when this or job_count > 0. */
  skill_count: number;
  jobs: JobMatch[];
};

/** Public GET /api/catalog/courses/{slug}/career: course page teaser (no slugs or apply links). */
export type PublicCourseCareer = {
  skills: string[];
  job_count: number;
  jobs: { title: string; company_name: string; location: string | null; work_mode: string }[];
};

/** POST /api/cv/add-course-skills */
export type AddCourseSkillsResult = {
  added: string[];
  already: string[];
  /** Not saved to the CV: it is at its 60-skill limit. */
  skipped: string[];
  suggestion: string | null;
};

export type Verdict = { readiness: number; label: "ready" | "almost" | "not_yet"; text: string };

export type JobReadiness = {
  premium: boolean;
  job_title: string;
  match_score: number;
  matched: string[];
  missing: string[];
  gap_courses: Record<string, { title: string; url: string }>;
  assessment_status: "none" | "pending" | "ready" | "failed";
  question_count: number;
  last_percent: number | null;
  attempts: number;
  verdict: Verdict;
  interview_questions: { skill: string; question: string; good_answer: string }[];
  prep_tips: string[];
};

export type AssessmentQuestion = { skill: string; prompt: string; options: string[] };

export type AssessmentResult = {
  score: number;
  total: number;
  percent: number;
  verdict: Verdict;
  weak_skills: string[];
  results: (AssessmentQuestion & { correct: number; selected: number | null; is_correct: boolean; explanation: string })[];
};

/** A job a learning path or certification leads to (admin-written, PATH-08). */
export type JobRole = { title: string; summary: string; experience: string };

/** GET /api/catalog/{learning-paths|certifications}/{slug}/jobs (public, no apply links). */
export type PathJobs = {
  roles: JobRole[];
  job_count: number;
  jobs: { title: string; company_name: string; location: string | null; work_mode: string }[];
  companies: string[];
};
