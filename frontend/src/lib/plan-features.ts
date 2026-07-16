// Mirrors PLAN_FEATURES in backend/app/core/access.py -- the known
// togglable per-plan feature keys shown as checkboxes on the Plans tab of
// /admin/subscriptions.
export const PLAN_FEATURE_KEYS: { key: string; label: string }[] = [
  { key: "job_board", label: "Job Opportunities" },
  { key: "instructor_connect", label: "Connect with Instructor" },
];
