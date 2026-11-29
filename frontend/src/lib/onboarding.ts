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
};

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
  choices: {
    status: Record<string, string>;
    experience_years: string[];
    timeline: Record<string, string>;
    work_modes: Record<string, string>;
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
