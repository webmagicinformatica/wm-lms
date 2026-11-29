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
