/** Premium onboarding (backend app/api/routes/onboarding.py). */

export type OnboardingAnswers = {
  status?: string | null;
  current_title?: string;
  current_company?: string;
  experience_years?: string | null;
  target_roles?: string[];
  locations?: string[];
  work_modes?: string[];
  open_to_relocate?: boolean;
  timeline?: string | null;
  expected_salary_lpa?: string;
  notice_period?: string;
  weekly_hours?: number | null;
  goals?: string;
  // P4-01
  current_ctc_lpa?: number | null;
  expected_ctc_lpa?: number | null;
  skill_ratings?: Record<string, number>;
  weak_areas?: string[];
  /** E.164; stored only (no WhatsApp messages are sent). */
  whatsapp?: string;
  education_degree?: string;
  education_field?: string;
  education_institution?: string;
  graduation_year?: number | null;
  /** Wizard step to resume at. */
  last_step?: number | null;
};

/** Writes the P2-23 settings: instant = value alerts + weekly email, weekly = weekly email only, off = job alerts off. */
export type JobAlertChoice = "instant" | "weekly" | "off";

export const DEGREE_SUGGESTIONS = ["B.Tech / B.E.", "B.Sc", "BCA", "B.Com", "M.Tech / M.E.", "MCA", "M.Sc", "MBA", "Diploma"];

export type OnboardingState = {
  answers: OnboardingAnswers;
  completed: boolean;
  skipped: boolean;
  has_cv: boolean;
  cv_file_name: string | null;
  headline: string;
  linkedin_url: string;
  portfolio_url: string;
  profile_skills: string[];
  verified_skills: string[];
  /** Skills to self-rate: verified first, then what jobs for their target roles ask for. */
  skill_options: string[];
  job_alerts: JobAlertChoice;
  /** Finished onboarding before the P4-01 fields: show the one-time "Complete your profile" card. */
  extras_needed: boolean;
  choices: {
    status: Record<string, string>;
    experience_years: string[];
    timeline: Record<string, string>;
    work_modes: Record<string, string>;
    job_alerts: Record<JobAlertChoice, string>;
  };
};

export const ROLE_SUGGESTIONS = [
  "Cloud Engineer",
  "DevOps Engineer",
  "Site Reliability Engineer",
  "Platform Engineer",
  "Solutions Architect",
  "Data Engineer",
  "AI/ML Engineer",
  "Generative AI Engineer",
  "Python Developer",
  "Full Stack Developer",
  "Cloud Security Engineer",
  "Kubernetes Administrator",
];
