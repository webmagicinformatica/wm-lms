# Test report: P4-01 onboarding fields and P4-02 Career home

Branch `wip/p4-onboarding-career-home` (from `1151ee8`), 29 Nov 2026. Tested on a scratch copy of the dev
database (`pg_dump` of `lms` restored into a throwaway DB, dropped afterwards), backend on :8411 and Next dev
server on :4411 from this worktree.

## What changed

- **P4-01**: new onboarding answers (`career_profiles.answers` JSON, no schema change): `current_ctc_lpa`,
  `expected_ctc_lpa`, `skill_ratings` (1-5), `weak_areas`, `whatsapp` (E.164, stored only), `education_degree`,
  `education_field`, `education_institution`, `graduation_year`, `last_step` (resume). `job_alerts` reads/writes
  the P2-23 settings. Wizard is now one topic per step (8 steps; 4 optional with **Skip this step**), resumes at
  `last_step`; `?extras=1` shows only the 4 new steps; one-time **Complete your profile** card; editable in
  Profile → Career profile → **Job search details**. Feeds: job ranking demotes listed pay below expected CTC
  and jobs asking for far more experience (fit notes shown on Career home), weak areas go into the AI
  interviewer / coach context, education fills an empty CV.
- **P4-02**: `GET /api/career/home` + `/student/career/home`, first Career sidebar item; landing after
  onboarding and linked from the welcome email; free learners see the locked Career snapshot preview.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on every changed/new frontend file | Pass |
| Backend `python -c "import app.main"` | Pass |
| Migrations | None added (answers are JSON keys). `alembic heads` = `e4b8c2d6f1a9` (unchanged), so no up/down needed |
| Pure-function checks (`job_fit_notes`, `weak_area_list`, `describe`, `extras_needed`, `clean_answers`) | Pass: pay below expected flagged, 1-3 yrs vs "3+ years" not flagged, WhatsApp never in `describe()` |

## API checks (curl)

| Request | Expected | Result |
|---|---|---|
| `PUT /api/premium/onboarding` `whatsapp: "12345"` | 422 "Enter the WhatsApp number with its country code…" | Pass |
| … `current_ctc_lpa: "abc"` / `graduation_year: 1900` / `job_alerts: "bogus"` | 422 with a plain message; nothing saved | Pass |
| … full P4-01 payload, `job_alerts: "weekly"` | 200; CTC 6.45 → 6.5, rating 9 dropped, `98765 43210` → `+919876543210`; `users.premium_value_alerts=false`, `job_alert_prefs.enabled=true` | Pass |
| Wizard Finish with **As soon as…** | both settings on | Pass |
| `GET /api/premium` for a member who completed before P4-01 | `onboarding_extras_needed: true`; false after filling or dismissing | Pass |
| `POST /api/premium/onboarding/extras/dismiss` (free) | 402 | Pass |
| `GET /api/career/home` member / admin / free / signed out | 200 / 200 / 402 / 401 | Pass |
| Career home: follow-ups | application APPLIED 9 days ago listed with `days: 9` | Pass |
| Career home: readiness | latest graded mock attempt with pass mark and weakest domain | Pass |
| Career home: interview focus | weak area ("Terraform", `weak_area`), else top job's first missing skill (`missing`) | Pass |
| `GET /api/career/matches` with a job listing ₹4-6 LPA vs expected 12 | `fit_notes: ["Listed pay is below your expected CTC"]`, ranked lower (still above non-target jobs here) | Pass |
| `GET /api/cv` (no saved CV) after onboarding education | starter CV has `MCA, Pune University, 2019` | Pass |
| Welcome email first steps | ends with Career home link; all-done button "Open your Career home" | Pass |

## Browser checks (Playwright, 1280 and 390 px, light and dark)

Screenshots in `docs/screenshots/p4-onboarding-career-home/`. No horizontal scroll on any page
(`scrollWidth - innerWidth = 0`) and no page errors. The only console message is the existing dev-only
root-layout hydration warning (`data-theme`), tracked as P5-10.

- `home-*`: Career home for a Premium member (top matches with target-role and fit badges, CV score with next
  fix, interview to continue/practise, applications by stage with follow-ups due, exam readiness).
- `home-free-*`: free learner sees the blurred Career snapshot with one Get Premium button.
- `extras-*`, `wizard-skills-*`, `wizard-education-*`, `wizard-alerts-error-*`, `home-updated-*`: the
  Complete-your-profile flow end to end (pay → skills rating + weak area → education → alerts with a bad
  WhatsApp number showing the server message → fixed → lands on Career home with the "profile updated" banner;
  the card is gone afterwards). Answers verified in the DB.
- `onboarding-*`: full wizard, step 1 of 8 with progress bar.
- `profile-career-*`: Profile → Career profile with the new Job search details form.
- `dashboard-*`: dashboard; Career snapshot links to **Career home**.
- Sidebar: **Career home** is first under Career and is the only item highlighted on that page (Jobs for you is
  exact-match now).

## Review

Self-review of the diff after the build (no separate reviewer agent was available in this stream). Found and
fixed: experience estimate used the low end of the band ("1-3" → 1) and flagged "3+ years" jobs for people who
may have 3 years, now the middle of the band; applications stage tiles left an orphan on phones (now 3 columns);
duplicate copy in the Pay section of the profile form. Suggested for the merge reviewer: confirm the
`job_alerts = "weekly"` mapping (it turns off `premium_value_alerts`, which also pauses follow-up nudges and
course-skill tips; the UI says so via "Same setting as Job matches and follow-ups").

### Independent review (29 Nov) and fixes

A separate reviewer agent checked the branch and reported 4 important and 4 minor findings. All fixed and
re-checked on a fresh scratch DB (`pg_dump` of `lms`, dropped afterwards), backend :8411, frontend :4411.

| Finding | Fix | Re-check |
|---|---|---|
| **Skip this step** kept what was typed (CTC 7.5 typed, skipped, then Continue stored it) | `STEP_FIELDS` map in `premium-onboarding.tsx`; Skip resets that step's fields to the saved values (and the alert choice) before moving on | Playwright repro on `?extras=1`: type 7.5, Skip, Continue on Skills → DB `current_ctc_lpa` absent. Pass |
| New members who finished the wizard saw "Complete your profile" | `POST /onboarding/complete` writes `extras_card_dismissed: true`; pre-P4 profiles (no flag) still get the card | complete → `/api/premium` and `/api/career/home` `extras_needed: false`; same profile with the flag removed → `true`. Pass |
| CTC, self-ratings and weak areas could reach cover letters / tailored CVs | `describe()` / `career_context()` take `audience="coach" \| "employer"`; cover letter and CV tailoring use `"employer"` (target roles, notice period, education only); `COVER_SYSTEM` and `TAILOR_SYSTEM` say never mention salary, CTC or self-assessed weaknesses. Interviews, readiness and admin summary keep the full context | `describe(a, "employer")` → `Target roles…; Notice period…; Education…` only. Pass |
| "Only you and the AI coach see this" was untrue (admins, other AI tools) | Copy now "Only you, our support team and our AI tools see this; it's never shown to employers." in `career-fields.tsx`, `career-details-form.tsx`, learner guide; admin guide notes the employer-facing exclusion | Visual. Pass |
| Career home **Edit** re-ran all 8 steps and "You're all set" | `?edit=1` → mode `edit` (about + goal, Cancel link); Finish saves and goes to `?updated=1` without calling complete; a completed member in the full wizard also skips the second complete | Playwright: Finish → `/student/career/home?updated=1`, `completed_at` unchanged. Pass |
| All-0% jobs titled "Top matches for you" | Title becomes "Jobs for your target roles" (or "Latest jobs") when every shown job is 0% | Screenshot `review-home-extras-*`. Pass |
| Extras card on Jobs for you; shown to admins on Career home; "Four new questions" copy | `OnboardingNudge showExtras={false}` on `/student/career`; `career_home` returns `extras_needed=false` for admins; copy "Four short, optional steps … pay and notice period, … job alerts" | Card count on Jobs for you = 0 (4 viewports); admin `extras_needed: false` with an eligible profile. Pass |
| Ratings beyond 12 silently dropped; no un-rate | Backend 422 "Rate up to 12 skills."; UI disables rating new skills and hides "Another skill?" at 12, with a hint; **×** clears a rating | `PUT` 13 ratings → 422; 12 → saved. Pass |
| TRACKER/BLUEPRINT not updated | **Not done in this stream**: this stream was told not to edit `docs/TRACKER.md` / `docs/BLUEPRINT.md`. P4-01/P4-02 status, the PR number and a decision row confirming the `weekly` alert mapping are left for the merge step | n/a |

Checks after the fixes: `npx tsc --noEmit -p .` pass; eslint on changed files pass; `python -c "import app.main"`
pass; alembic downgrade -1 / upgrade head / current on the scratch DB (head still `e4b8c2d6f1a9`, no new
migration) pass. Screenshots `review-*` (Career home with the card, edit mode, skills step with **×**, updated
banner) at 1280 and 390, light and dark: no horizontal scroll (0 px). Console: only the existing site-wide
dev hydration warning (`data-theme`, P5-10), also on `/login`.
