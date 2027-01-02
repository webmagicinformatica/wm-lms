# Handoff: WebMagic LMS (webmagicinformatica.com)

Everything someone (or a new Claude session on another account) needs to carry on.
Read this first, then `docs/BLUEPRINT.md` (the plan and how we work), `docs/TRACKER.md` (what's done, in progress, next, and what needs the owner)
and `CLAUDE.md` (the owner's working rules).

Last updated: 22 Dec 2026.

---

## 1. Working rules (from the owner, mandatory)

1. **Before starting any task, update `docs/TRACKER.md` first** (put it under "In progress now"), then do the work.
2. **Update the necessary files in the same change**: docs, the tracker, admin help text.
3. When something ships, move it to "Shipped" with its PR number; anything that needs the owner goes under "Needs you".
4. **Only build what is sold now**: self-paced courses, mock tests and the **Premium** plan (which includes every course marked "Included in Premium"). Live classes,
   classrooms, events, advisors and the older monthly subscription plans (Trial/Standard) are switched off. Don't add
   features or admin surface for them unless asked.
5. The owner has authorised: open PRs, merge them and deploy without asking each time.
6. Never put secrets in code, commits, chat or plain-text env files. API keys go in Admin → AI Models (encrypted) or
   GitHub secrets.

## 2. Stack and layout

| Part | Tech | Where |
|---|---|---|
| Backend | FastAPI, async SQLAlchemy, Alembic, Postgres 16, Python 3.13 | `backend/` (`app/api/routes`, `app/models`, `app/services`, `app/scripts`, `alembic/versions`) |
| Frontend | Next.js 16 (App Router, `proxy.ts`, Server Actions), React, Tailwind v4 | `frontend/` (`src/app`, `src/components`, `src/lib`). **Read `frontend/AGENTS.md`: this Next.js version differs from older docs; check `node_modules/next/dist/docs/`.** |
| Hosting | One Azure VM running Docker Compose (Postgres, backend, frontend, Caddy) at `/opt/wm-lms` | `docker-compose.prod.yml`, `Caddyfile` |
| Images | GitHub Container Registry `ghcr.io/webmagicinformatica/wm-lms-{backend,frontend}` | built by `deploy.yml` |
| Files | Azure Blob Storage (`webmagicprodobject`, container `lms-files`) | |
| Email | Azure Communication Services (ACS). Resolution (`services/azure_email.py` `resolve_config`, used by `services/mailer.py` `_resolve_channel` for every send): the admin row `acs_email_settings` when switched on and complete → env `ACS_EMAIL_ENDPOINT`/`ACS_EMAIL_SENDER` (managed identity) → Gmail OAuth → SMTP row. Admin → Email sending top card edits it (endpoint, sender, managed identity or access key; Test with unsaved values; "Use server settings" switches the admin row off). The SMTP form there is only a backup; its Notify email (saved from the Azure card) is the reply-to. See "Azure email settings" below | env: managed identity, no key |
| Payments | Razorpay (one-time orders; Premium passes; mock-test packs; Premium monthly auto-pay subscriptions, see "Premium monthly auto-pay") | |
| AI | Admin → AI Models: Anthropic, Azure OpenAI, or any OpenAI-compatible provider (`app/services/ai_providers.py`) | currently **Azure OpenAI `webmagic-ai` / `gpt-4.1-mini`** |
| CDN / protection | Cloudflare in front of the site. **Scripted (non-browser) logins to the site are blocked (error 1010)**, so admin changes from automation must go through server scripts (section 6), not the admin API. | |

Migrations run automatically when the backend container starts (`alembic upgrade head`).

## 3. Deploying

- **Merge to `main` = deploy.** `.github/workflows/deploy.yml` builds both images, copies compose files to the VM,
  upserts the VM `.env` from GitHub secrets and restarts the containers (~7 minutes).
- **Only website code deploys** (P10-11): a `paths` filter runs it for `backend/**` (not `backend/tests/**`),
  `frontend/**`, `docker-compose.prod.yml`, `Caddyfile` and the workflow itself. Docs and backend tests don't
  deploy; course content isn't in this repo (it's in wm-content). To deploy anyway: Actions → **Build and deploy** → **Run workflow** (`workflow_dispatch`).
- **The deploy checks itself** (20 Dec): it prunes unused images, stops with an error if the VM disk has under
  1.5 GB free, and fails unless the backend and frontend containers run the images it just pulled. (Before this a
  full disk let the restart fail while the job still showed success.) Actions → **Server diagnostics** shows free
  disk and the biggest folders. The VM disk (29 GB) is shared with personal work in the login user's home folder.
- Branches: work on a feature branch, open a PR, merge. "Automatically delete head branches" is on in repo settings.
- **GitHub secrets used** (names only): `VM_HOST`, `VM_USER`, `VM_SSH_PRIVATE_KEY`, `ANTHROPIC_API_KEY` (optional
  fallback), `GOOGLE_CALENDAR_CLIENT_ID/SECRET`, `GOOGLE_CONTACTS_CLIENT_ID/SECRET`, `GOOGLE_GMAIL_CLIENT_ID/SECRET`,
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (PAY-04: a fixed key so Server Action ids,
  and with them Buy/verify on pages open during a deploy, survive deploys; passed to the frontend build as a BuildKit
  secret; rotating it breaks open pages once, like a deploy did before). Other production settings live in the VM's `/opt/wm-lms/.env` (DATABASE/POSTGRES_*,
  JWT_SECRET_KEY, RAZORPAY_*, AZURE_STORAGE_*, ACS_EMAIL_*, GOOGLE_*, YOUTUBE_API_KEY, SITE_URL, FRONTEND_BASE_URL).
- Moving to another GitHub account/org: transfer or fork the repo, re-add the secrets above, make sure the new
  account can push to GHCR (the compose file pulls `ghcr.io/webmagicinformatica/...`; update the image names if the
  org changes) and that the VM can pull from it.

## 3b. PR checks (P6-01)

`.github/workflows/pr-checks.yml` runs on every pull request to `main` (a new push cancels the older run). Two jobs
run side by side, each about 3-5 minutes with warm caches (npm, pip and the Next.js build cache are cached):

| Job | Step | What a failure means |
|---|---|---|
| Frontend | Typecheck | `tsc --noEmit` found a type error: the log lists `file:line`. |
| Frontend | Lint | `eslint src` (whole `src`, not only changed files) found a problem. Fix it, or for a rule that can't apply add a one-line `eslint-disable-next-line <rule>` with the reason. |
| Frontend | Production build (no API) | `next build` with `API_URL` pointing at a closed port, like the deploy image. Usually a page that calls the API while being prerendered: it must render per request (the root layout's `await connection()` does this; don't remove it). |
| Backend | Import the app | `python -c "import app.main"` failed: a syntax error, a bad import or a missing package in `requirements.txt`. |
| Backend | One migration head | Two branches each added a migration on the same parent. Set the newer migration's `down_revision` to the other's `revision` (the error names the heads). |
| Backend | Migrations up, down one, up again | On an empty Postgres 16: `alembic upgrade head`, `downgrade -1`, `upgrade head`. A failure in the middle step means the newest migration's `downgrade()` is broken. |
| Backend | Validate mock-test packs | A JSON file in `backend/app/scripts/data/mock_tests/` breaks the format (`docs/mock-tests.md`); each problem is listed as an error. |
| Backend | Tests (unit and database) | `pytest` in `backend/tests` against the job's Postgres (`TEST_DATABASE_URL`, migrated by the step above; P10-03). The step also fails if any database test skipped. pytest and httpx are in `backend/requirements-dev.txt`, not in the production image. |

Open the PR's **Checks** tab → **PR checks** → the red job → the red step; errors are also shown as annotations on
the summary page. Merges should wait for both jobs to be green. To make it required, the owner can add both checks
("Frontend", "Backend") under repo **Settings → Branches → Branch protection rule for `main` → Require status checks**.

## 3c. Runtime and dependencies (P6-02, 30 Nov 2026)

- **Frontend image:** `node:22-alpine` (Node 22 LTS; Node 20 is end of life). PR checks build with Node 22 too.
- **Next.js 16.2.10 → 16.4.6** (and `eslint-config-next` to match): fixes the critical/high Next.js advisories
  (image optimizer and `use cache` RCEs, Server Action DoS/SSRF, middleware bypass). Build and the standalone
  server were checked locally on Node 22. The newer lint rules flagged three files, fixed in the same change
  (`theme-toggle.tsx` and `share-buttons.tsx` read the browser value with `useSyncExternalStore` instead of
  setting state in an effect; `google-sign-in-button.tsx` now actually cancels on unmount).
- **Tiptap 3.27 → 3.35** (fixes the `@tiptap/core` advisories) and `npm audit fix` (no `--force`) for the rest:
  48 reported issues (1 critical, 10 high) down to **2 moderate**. What remains and why:
  `postcss-selector-parser` (moderate) via `@tailwindcss/typography`; npm's only fix is downgrading typography to
  0.5.4, a breaking change. It runs only at build time on our own CSS, so it is not reachable by visitors. Recheck
  with `npm audit` when typography releases a fix.
- **Backend pins bumped** (pip-audit): anyio 4.14.2, certifi 2026.10.18, cryptography 50.0.0, dnspython 2.9.2,
  pillow 13.0.0, pyasn1 0.6.5, urllib3 2.8.0. Checked: install with no conflicts on Python 3.12, app import, tests,
  Fernet, VAPID push signing, JWT, certificate PDF. Python base image stays `python:3.12-slim` (supported to 2028).
  Two advisories have no fix: `python-jose` 3.5.0 (HMAC key confusion when asymmetric keys are used; we sign only
  HS256 with a secret, so it doesn't apply) and `ecdsa` 0.19.2 (timing attack on P-256 signing; a python-jose
  dependency we don't call). Moving JWT to PyJWT would remove both; not urgent.
- **GitHub Actions** moved to releases that run on Node 24 in every workflow: `actions/checkout@v6`,
  `docker/setup-buildx-action@v4`, `docker/login-action@v4`, `docker/build-push-action@v7`,
  `actions/github-script@v8` (PR checks also use `setup-node@v6`, `setup-python@v6`, `cache@v5`). The appleboy
  SSH/SCP actions are composite/Docker actions, not Node, so they are unchanged.

## 4. Running it locally (what Claude used)

```bash
# Postgres 16 on 5433, database/user/password: lms
cd backend && python -m venv .venv && .venv/bin/pip install -r requirements.txt
export DATABASE_URL=postgresql+asyncpg://lms:lms@127.0.0.1:5433/lms
.venv/bin/alembic upgrade head
PYTHONPATH=. .venv/bin/uvicorn app.main:app --port 8000

cd frontend && npm ci
API_URL=http://localhost:8000 JWT_SECRET_KEY=dev-secret-change-me npx next dev -p 3000
```

Checks before a PR: `npx tsc --noEmit -p .` and `npx eslint src` in `frontend/`; import-check the backend
(`python -c "import app.main"`) and run its tests (`pip install -r requirements-dev.txt`, then
`python -m pytest -q tests` from `backend/`). The same checks run on every PR (section 3b). UI changes were verified
with Playwright screenshots (desktop + 390px phone, no horizontal scroll). For AI features locally, add an
"OpenAI-compatible" connection pointing at a fake server.

## 5. What the site does today (feature map)

| Area | Where (code) | Admin |
|---|---|---|
| Self-paced courses, labs, quizzes, certificates (LinkedIn share) | `routes/courses*`, `app/courses`, `components/lesson-viewer` | Learning → Courses |
| **Course progress rule** (P10-22/25/26, 20 Dec): a course's items are its distinct lessons, attached labs (sectioned or "Additional labs") and section quizzes. Done = `lesson_progress` row, `lab_progress` row (PUT `/api/labs/{id}/progress?course_id=`, "Finished this lab?" box with Complete & continue on the lab page; a lab's video ending does **not** mark it), quiz passed in a non-practice attempt. Percent, "complete", certificates, milestones, course reviews and the completion push all use `services/course_progress.py`; never write a new lesson-only count. Activity stats (lessons per day) stay lesson-based on purpose. Issued certificates are never revoked when the rule tightens. Frontend wording lives in `lib/course-items.ts` ("12 lessons · 5 labs · 3 quizzes"). `--replace` in the importer also refuses when learners marked a lab done | `services/course_progress.py`, `models/lab_progress.py`, `routes/catalog.py`, `lib/course-items.ts`, `components/lesson-viewer/complete-and-continue.tsx` | – |
| **AI course studio** (P8): topic → outline → lessons (narration script, review, scene plan, reading notes, quiz) and lab guides on Azure OpenAI (GPT-5.5 + gpt-4.1-mini, paid by the Azure credit), into a draft course; narrated videos rendered on GitHub Actions in the public repo `webmagicinformatica/wm-course-renderer`, stored in Blob with `.vtt` captions. Spend limits per billing period and day pause jobs instead of failing | `models/course_studio.py`, `services/course_studio/`, `routes/course_studio.py`, `routes/course_studio_render.py`, `app/admin/course-studio`, `components/admin/course-studio` | Course editor (Curriculum: Fill empty lessons, Add section with AI; lesson AI panel), New course → Start with AI, Paths & Certifications (Start with AI, Improve with AI, Exam domains); Settings → AI course studio. Everything: `docs/course-studio.md` |
| **Site switches** (live training OFF, subscriptions OFF, all courses free ON, lesson discussions, AI assistant, Premium on/off) | `models/site_features.py`, `services/site_features.py` | Settings → Site features |
| **Mock tests** (exam mode; included in Premium, and each pack also sold on its own at ₹199 (`sold_separately`, MT-01); free 15-question readiness check; AI tutor + study plan for members; placement cards on course/lesson/dashboard/job pages) | `models/mock_test.py`, `routes/mock_tests.py`, `routes/mock_readiness.py`, `services/mock_readiness.py`, `services/mock_import.py`, `app/mock-tests`, `components/mock-tests` | Learning → Mock Tests (stats, readiness checks, question editor, JSON import). Everything: `docs/mock-tests.md` |
| **Practice questions by topic** (P6-05, public, SEO): `/mock-tests/<slug>/practice/<domain-slug>`, 5–8 questions per domain with answers + explanations from `practice_sets()` (questions not in `readiness_questions()` or `sample_questions()`; a third of what's left, 5–8, evenly spaced; domains with < 7 (`PRACTICE_MIN_LEFT`) unused questions get no page). Quiz + BreadcrumbList JSON-LD, canonical, sitemap entries from `/api/public/sitemap-urls` (under the certifications toggle; the practice entries are cached in-process for 10 minutes and dropped when an admin edits or imports a pack or question). The closing button starts the readiness check in place (`pack_id` + `readiness` on the practice API). Pack pages target "<exam code> practice test" and list the topics (`practice_domains` on `GET /api/mock-tests/{slug}`). Adding questions to a pack can shift which questions a page shows | `services/mock_readiness.py` (`practice_sets`, `domain_slug`), `routes/mock_tests.py` (`GET /api/mock-tests/{slug}/practice/{domain}`), `routes/seo_settings.py`, `app/mock-tests/[slug]/practice/[domain]` | none (automatic per published pack) |
| **Related YouTube video** (P6-06) on lessons and blog posts: `lessons.youtube_url`, `blog_posts.youtube_url` (migration `a6e2c8f4b1d7`), validated and normalised by `services/youtube.normalize_youtube_url` (`YoutubeUrl` Pydantic type; watch, youtu.be, shorts) and by the form's `pattern` (`lib/youtube.ts` `YOUTUBE_URL_PATTERN`). Shown with `components/ui/youtube-lite.tsx` (thumbnail from i.ytimg.com; iframe from youtube-nocookie.com only on click). On the lesson page it's skipped when it's the lesson's own video; for non-enrolled visitors it's only sent for free-preview lessons, like the rest of the content | `schemas/course.py`, `schemas/blog.py`, `app/courses/[slug]/lessons/[lessonId]`, `app/blog/[slug]` | content editor (lesson) → Related YouTube video; Learning → Blog → post → Related YouTube video |
| **Premium** (₹499/month auto-pay, ₹499/30 days only when auto-pay is unavailable, ₹2,999/year; prices + feature list = the PREMIUM plan definition; includes every course with `included_in_subscription`, see "Premium includes courses") | `services/premium.py`, `services/premium_autopay.py`, `routes/premium.py`, `app/premium` | Revenue → Premium (Members, Plan & prices, Revenue; backend `routes/admin_premium.py`) |
| Premium onboarding (situation, target roles, CV, profile; P4-01 pay/CTC, skill ratings + weak areas, education, job-alert choice, WhatsApp stored only). Answers live in `career_profiles.answers` JSON (keys in `services/career_profile.py` FIELDS, no migration). `job_alerts` writes `users.premium_value_alerts` + `job_alert_prefs` (instant = both on, weekly = weekly only, off = weekly pref off). Wizard resumes at `answers.last_step`; `?extras=1` shows only the P4-01 steps; `?edit=1` shows only about + goal (Career home "Edit"; finish goes to `?updated=1`, no second complete); one-time "Complete your profile" card while `extras_needed()` (completed, none of the new fields, not dismissed; `POST /complete` sets the dismissed flag so new members never see it; never for admins). "Skip this step" resets that step's fields (`STEP_FIELDS`) to the saved values. Up to 12 skill ratings (422 beyond). Feeds: `job_fit_notes()` demotes jobs whose listed pay < expected CTC or min experience > estimate+1 (in `/api/career/matches` ranking), weak areas go into `describe()` for the AI interviewer/coach (`career_context(audience="employer")` for cover letters and CV tailoring leaves out CTC, self-ratings and weak areas), education fills an empty CV education section | `models/career_profile.py`, `routes/onboarding.py`, `app/student/onboarding`, `components/onboarding/career-fields.tsx`, Profile → Career profile (`career-details-form.tsx`) | Revenue → Premium → Members (onboarding column + summary) |
| **Career home** (P4-02, `/student/career/home`, first Career sidebar item; locked preview for free learners) | `routes/career_home.py` (`GET /api/career/home`: top 3 matches, interview suggestion, applications by stage + follow-ups due after 7 days, latest mock attempt; P6-09: with no verified skill `has_verified_skills` is false, jobs are ranked by `rank_by_fit` (target role, no pay/experience mismatch, fewest missing skills) and `skills_to_learn` lists the skills the 10 best-fitting jobs ask for most, with a course for each), CV score computed on the page from `/api/cv` with `lib/cv.ts` | none |
| Verified skills + job matching | `services/skills.py`, `routes/career.py`, `app/student/career` | Careers → Jobs (Candidates tab) |
| AI job assessments, "Am I eligible?", AI career coach | `services/job_assessments.py`, `routes/job_readiness.py`, `app/jobs/[slug]/readiness` | job page in admin shows assessment + Regenerate |
| **Job feed from company career pages** (Greenhouse, Lever, Ashby, SmartRecruiters, Workable public boards → title/location filter → dedupe → AI review → approval queue; daily after 06:00 IST from the hourly loop in `main.py`; roles that leave a board are unpublished) | `models/job_feed.py`, `services/job_feed.py`, `routes/job_feed.py`, `app/admin/job-feed` | Careers → Job Feed & Approvals (queue, Companies, Feed settings); script `fetch_jobs` |
| **Apply tools per job** (ATS score of the CV vs the job: matched/missing keywords, rule-based formatting checks, edits; AI cover letter in 4 tones, editable) on the job's "Am I eligible?" page | `models/career_tools.py`, `services/career_tools.py`, `routes/career_tools.py`, `components/career/apply-kit.tsx` | n/a |
| **Application tracker + weekly job alerts** (Saved → Applied → Interview → Offer/Rejected with notes; saving a job adds it as Saved; Monday 09:00 IST email of last week's jobs matching skills/target roles, per-learner on/off) | same files, `app/student/applications` | n/a (alert emails appear in Email → Send Logs as `job_alert`) |
| **AI mock interviews** (6 questions one at a time, each answer scored 0–10 with feedback and a model answer, overall score and summary; uses the job's ready-made interview questions when available) | same files, `app/student/interviews`, `components/career/mock-interview.tsx` | n/a |
| CV upload (AI parse) + CV builder (section editor with autosave and strength meter, 6 templates + accent colour in `data.style`, live A4 preview, PDF via print, AI improve, tailor to job) | `services/cv.py`, `routes/cv.py`, `app/student/cv`, `components/cv` | n/a |
| Jobs and CV inside learning (Phase 2c): course page "Skills you'll earn" + jobs teaser (blurred without Premium; public `GET /api/catalog/courses/{slug}/career`, also on coming-soon pages), course-complete upgrade prompt, lesson Careers tab (shows when the course lists skills or has matching jobs) "Add this course's skills to my CV" (published or coming-soon courses only) with an AI CV line (`POST /api/cv/add-course-skills`) | `routes/career.py`, `routes/cv.py`, `components/career/course-career-teaser.tsx`, `components/career/add-skills-to-cv.tsx` | n/a (shows only while Premium is on) |
| **Jobs this path prepares you for** (PATH-08/09, 24 Dec): a section on every learning path and certification page (before the FAQ, "Jobs" tab in the page nav) with admin-written roles (`job_roles`: title / summary / experience, max 6) and matching jobs from our board. Public `GET /api/catalog/learning-paths/{slug}/jobs` and `GET /api/catalog/certifications/{slug}/jobs` → `{roles, job_count, jobs: [{title, company_name, location, work_mode}] (≤3), companies (≤8)}`; published pages only (404 otherwise), no slugs, apply links or emails. A published job matches when its lowercased title contains a `job_keywords` entry, or its tags share ≥2 skill keys (`services/skills.norm`) with the page's published + coming-soon courses; title matches rank first, then overlap, then newest. While Premium is off the roles still come back, with `job_count: 0` and no jobs. Hidden when there are no roles and no jobs; a failed fetch renders nothing | `services/path_jobs.py`, `routes/career.py`, `components/career/path-jobs.tsx`, `components/admin/path-jobs-form.tsx`, migration `e9b4c2d7a1f6`, tests `tests/test_path_jobs.py` | Paths & Certifications → a path or certification → **Jobs** tab |
| AI course assistant ("Ask AI" in lessons) | `services/course_assistant.py`, `docs/course-assistant.md` | Site Features switch (currently OFF) |
| AI Models (Anthropic, Azure OpenAI, OpenAI-compatible) | `services/ai_providers.py`, `routes/ai_providers.py` | Settings → AI Models |
| Azure email settings in admin (P2-34): endpoint, sender, managed identity or access key (HMAC-signed requests), Test before saving, back to server settings | `models/email.py` `AcsEmailSettings`, `services/azure_email.py`, `routes/admin_acs.py`, `components/admin/acs-settings-card.tsx`; check `backend/scripts/verify_acs_signing.py` | Settings → Email & notifications → Email sending |
| **Course reviews** (P5-09): learners who finish every lesson, lab and quiz rate the course 1–5 with an optional short review (course page, "Rate this course" in the certificate celebration); PENDING until an admin approves; approved reviews + average + per-star bars on the course page (first name + last initial). Editing sends a review back to pending. Lesson ratings (`lesson_ratings`) still drive the catalog-card stars | `models/course_review.py`, `routes/course_reviews.py`, `components/course/course-reviews.tsx`, `components/course/course-review-prompt.tsx` | Learning → Ratings & Reviews → Course reviews (Approve / Hide / Delete; pending count in the sidebar badge and dashboard attention list) |
| **Share on WhatsApp** (P5-07): plain `wa.me` links (no WhatsApp script), course URL tagged `utm_source=whatsapp&utm_medium=share`, on the course page (Share card under the reviews), the Notify-me success box and after a learner reviews a course | `components/share/whatsapp-share.tsx`, `components/course/course-share-card.tsx` | n/a |
| **Old WordPress URLs** (P5-06): 301 to the closest live page (`/location/...` → `/courses`, old LearnPress items `/courses/<slug>/lessons|quizzes/<non-UUID>` → `/courses/<slug>`, `/course/<slug>` → `/courses/<slug>`, anything else under `/course/` → `/courses`, WordPress archives → `/blog`, `/about-us` → `/about`, ...); `utm_*` and `ref` kept. Lesson/quiz/lab pages 404 (`notFoundUnlessUuid`) on a non-UUID ID instead of showing the error page | `lib/legacy-redirects.ts`, called first in `proxy.ts` | n/a (add rules in code) |
| Referrals (2 qualified sign-ups = 1 free mock test) | `services/referrals.py` | |
| **Trust claims + brand instructor** (P5-01..05): one `homepage_settings` row holds the learner count (default 10K+), rating line, alumni logos, testimonials switch/heading and the "WebMagic Informatica team" instructor profile (bio, logo, YouTube link). Read by the homepage hero, footer stats (`{learners}`/`{rating}` placeholders only), About page stats, contact page, course page, course cards and lesson sidebar. The public GET never writes: if the row is missing it returns the defaults, and the admin PUT creates it. Staff (ADMIN/INSTRUCTOR) replies in lesson discussions show the brand name (`CommunityPostRead.from_post`; admin moderation views keep real names). Public catalog `instructor_name`/`instructor_display_name` are always the brand (no personal names). Footer topic links are kept only for categories with published courses (`GET /api/public/category-course-counts`), and internal footer links to paths the app doesn't serve are dropped (P6-09: `next.config.ts` `appRoutePatterns()` walks `src/app` at build time into `APP_ROUTE_PATTERNS`, matched by `lib/app-routes.ts` `isAppRoute`, dynamic and catch-all segments included; external links always kept); cart icon only while a cart has items; homepage hero mock-up + sample certificate use a real published course | `models/homepage_settings.py`, `routes/homepage.py` (`/api/public/homepage-settings`, `/api/admin/homepage-settings`), `lib/homepage-settings.ts`, `components/brand/instructor-card.tsx`, `components/home/hero-course-player.tsx`, `components/site-footer.tsx` | Settings → Website & SEO → Homepage |
| YouTube subscribe prompts with click tracking (`/yt?from=…`) | `routes/youtube.py`, `components/youtube-prompt.tsx` | dashboard tile |
| **Course page SEO** (SEO-01..05, 22 Dec): `pageMetadata` titles and descriptions (course editor SEO tab first); `shortenDescription` cuts descriptions over 160 characters after the last full sentence that fits if that keeps at least 80 (else at a whole word + "…"); "e.g.", "3.5", list numbers are not sentence ends; `stripHtml` closes the space `plainText` leaves before punctuation. Sitewide. Course pages render Course JSON-LD (full plain description, `image` = the generated OG image, `inLanguage` en, `offers.category` Free/Paid, `hasCourseInstance` Online + `courseWorkload` from `total_duration_seconds` as ISO 8601) and BreadcrumbList JSON-LD. **Google retired the Course info rich result in 2025**, so the Rich Results Test shows no Course result; check it with validator.schema.org. `/robots.txt` is the admin text plus `Sitemap: <SITE_URL>/sitemap.xml` when missing (`robotsWithSitemap`). **One address:** the `www.` host is a 308 redirect to `webmagicinformatica.com` in the `Caddyfile` (SEO-18). **Switched-off live-training pages** (`/classrooms`, `/events`, `/talk-to-advisor`) answer a permanent redirect to `/courses` instead of a 404 (`requireLiveTraining` in `lib/site-features.ts`, SEO-17); browsers cache that 308, so if live training is ever switched back on, change it to `redirect()` first, a few weeks ahead. **Course pages point to their topic's first course** (SEO-10): `GET /api/catalog/courses/{slug}/topic-path` (`services/topic_path.py`) gives the course's TECHNOLOGY path and its first live course; `components/course/topic-path-card.tsx` shows "Start here" on that course and "New to <topic>? Start with <first course>" on the others, with a link to the path. Reorder a path and the links follow; nothing to set in admin. **Daily search articles** (SEO-28): `backend/app/scripts/data/seo_blog_posts.json` (each post has `publish_on`), published by `app/scripts/create_seo_blog_posts.py` (due posts only, IST; an existing slug is never touched unless `--update`; dry run without `--apply`) from `.github/workflows/publish-articles.yml` at 03:30 UTC daily; the cloud scheduled task "Daily SEO article" appends the next article from `docs/seo/article-queue.md` by `docs/seo/article-brief.md` and merges its PR. PR checks validate the file. **Practice-test pages show up to 25 free questions** (SEO-27): `landing_questions` in `services/mock_readiness.py` (the 5 samples, then topic-page questions one per topic in turn; only already-public questions) fills `samples` on `GET /api/mock-tests/{slug}`; the title adds the year (December counts as next year, `examYear` in `mock-tests/[slug]/page.tsx`) and the count (dropped for long exam names). **Exam fee in rupees** (SEO-26): `withRupees` in `certifications/[slug]/page.tsx` adds "(about ₹…)" after a US-dollar fee at `USD_TO_INR` (93, checked 24 Dec 2026; refresh monthly). **Topic leaders and search phrases** for every topic: `docs/seo/keyword-map.md` (SEO-25). Topic paths whose live courses are at least 60% exam courses (by title: "Exam Prep", "Certified", an exam code) are titled "<topic> Certification Path" (`learningPathSeo`). Old `/classrooms/<slug>` pages forward to the topic path matching the slug (`liveTrainingReplacement` in `lib/site-features.ts`, SEO-24), otherwise to /courses. **Learning path pages** take their search title and description from `learningPathSeo` (SEO-22): "<title> Learning Path" (TECHNOLOGY; the leader course owns "<topic> course") or "<title> Career Path" (CAREER_TRACK); a description under 120 characters gets "<n> courses in order, starting with <first course>" when that still fits in 160. Which page targets which search: `docs/seo/keyword-map.md`. Course SEO copy lives in wm-content `courses/<slug>.yaml` (`page.seo_title`, `page.seo_description`). Search Console: full API access through the owner's OAuth sign-in (SEO-16; Google refuses new service accounts): `ops/search-console/README.md`, `connect.py` once, then `python3 -I ops/search-console/gsc.py`; client and token files in `~/.config/wmi/` on the dev VM, never in the repo | `lib/seo.tsx`, `app/courses/[slug]/page.tsx`, `app/robots.txt/route.ts` | Settings → Website & SEO → SEO; course editor → SEO |
| Push notifications, daily report email, visitor counter, blog, SEO | various | Settings → Email & notifications / Website & SEO; Learning → Blog |
| **Contact form CAPTCHA** (CF-01..03, 31 Dec): Cloudflare Turnstile on `/contact` (`components/turnstile.tsx`, explicit render, token in the `captcha_token` field, reset after a failed send, compact under 300 px). The backend checks it in `POST /api/contact` (`services/captcha.py` → siteverify with the visitor IP; blank `TURNSTILE_SECRET_KEY` = off; Cloudflare unreachable = allowed and logged). Hidden `leave_blank` trap field (a name autofill ignores): filled = fake 201, nothing saved or emailed, logged. Tokens must come from our host and the `contact` action (Cloudflare test keys skip that). If the widget can't load, the form says so and gives the email address. Keys: GitHub secrets `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (frontend build arg) and `TURNSTILE_SECRET_KEY` (written to the VM `.env` by `deploy.yml` only when set; `docker-compose.prod.yml` passes it to the backend). Set **both** secrets, then re-run the deploy (it rebuilds the frontend with the site key and writes the secret). The secret alone would refuse every message, because no widget would show. To switch the CAPTCHA off, delete the GitHub secret **and** the `TURNSTILE_SECRET_KEY` line in `/opt/wm-lms/.env`, then recreate the backend. Cloudflare test keys (always pass): site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA` | `routes/contact.py`, `services/captcha.py`, `components/contact-form.tsx`, `app/contact/actions.ts` | none (Cloudflare → Turnstile) |
| **Website traffic: people and bots** (TR-01..05, 30 Dec): every beacon visit is stored with `kind` `person`/`bot` on `site_visitors` and `site_page_views` (migration `2aaf6cab82e5`; page-view key `day, path, kind`). `bot` = `is_bot(user_agent)` or the beacon's `automated` (`navigator.webdriver`). **Likely bot** is worked out when reading (`site_visits.likely_bot()`): a person row with one page view of `/login` or `/signup` and no referrer; people's page views for a path subtract those. Helpers `visitor_counts`, `daily_counts`, `top_pages`, `landing_pages`, `referrers` take `people` / `bots` / `all`. Daily report, dashboard tiles (`bot_visitors`) and the Premium funnel count people. robots.txt always disallows `ALWAYS_DISALLOW` (`/login`, `/signup`) in every `User-agent` group (`lib/seo.tsx` `withPrivateDisallows`) on top of the admin text; learner pages stay crawlable for their `noindex`. A visitor that sends `automated` later in the day becomes `bot` for the day (its earlier page views keep their kind) | `services/site_visits.py`, `routes/admin_traffic.py` (`GET /api/admin/traffic?range=&audience=`), `app/admin/traffic`, `components/admin/traffic-chart.tsx` | Overview → Website traffic |

### Who is Premium

One rule, decided only in `backend/app/services/premium.py`: **a user is Premium if they are an admin, or hold an
ACTIVE PREMIUM subscription (a pass) whose `current_period_end` is empty or in the future.** Instructors are not
Premium by role. Expired passes stop counting at once (no cron; `core.access.not_expired_clause`). Code that needs
the pass conditions in SQL uses `and_(*premium_pass_clauses())`; never write ACTIVE + end date inline again.

| Need | Use | Who gets `True` |
|---|---|---|
| Is this user Premium (route gates: CV, career tools, onboarding, AI coach, every mock-test pack, jobs once Premium is on) | `has_premium(db, user)` | admin; live pass |
| Same, for a page of users (admin tables, CSV) | `premium_user_ids(db, ids)` | admin; live pass |
| Same, in SQL (list filters/counts) | `is_premium_clause()` on `User` | admin; live pass |
| Pass holders only (weekly job alerts) | `premium_pass_holder_ids()` | live pass (no admins) |
| API: the visitor's own status | `GET /api/premium` → `active` (frontend `getPremiumStatus()`) | admin; live pass |
| API: admin users / candidates | `is_premium` field | admin; live pass |

Separate checks that are **not** "is Premium" (kept as they were, named for what they are):

| Check | Where | Who gets `True` |
|---|---|---|
| Course content | `has_course_access` (core/access.py) | admin; the course's instructor; an owned (non-`PREMIUM`) active enrollment; any live subscription, including a Premium pass, for courses marked "included in subscription" |
| Old-plan perks: CV upload on the profile, "Ask instructor" prompt | `has_old_plan_premium_perks` (core/access.py), `GET /api/me/old-plan-perks`, frontend `hasOldPlanPremiumPerks()` | admin, instructor; **everyone while old subscriptions are switched off**; otherwise a live PREMIUM subscription (old plan or a live Premium pass) |
| Per-plan features (`job_board`, `instructor_connect`) | `has_plan_feature` / `require_plan_feature`, `GET /api/me/plan-features` | admin, instructor; `job_board` follows `has_premium` while Premium is on; everyone while old subscriptions are off; otherwise the flag of the live subscription's plan (a live Premium pass gets the PREMIUM plan's flags) |
| Mock-test packs (full exams) | `pack_access` / `user_owns_pack` (routes/mock_tests.py) | admin; a paid order for the pack (kept for good); `has_premium` while Premium is on. New pack orders answer 409 while Premium is on |
| Mock AI tutor, study plan | `_is_member` (routes/mock_readiness.py) | Premium on **and** `has_premium` (pack buyers get static explanations only) |

### Premium includes courses (P9-02)

- A course with `included_in_subscription` (course editor: "Included in Premium") is open to anyone with a live
  Premium pass, through `has_course_access`. Untick it to sell a course only on its own.
- **`PREMIUM` enrollments.** When a Premium member opens a lesson (`GET` lesson content with a course id), completes
  one, or presses Start (`POST /api/student/courses/{id}/start`), `services/enrollment.ensure_premium_enrollment`
  adds an enrollment with `source = PREMIUM` so the course is in My Learning with progress. It is a bookmark, **not
  ownership**: `core/access.owned_enrollment_clauses()` (ACTIVE and source != PREMIUM) is what "owns this course"
  means, in `has_course_access`, the payment and cart "already enrolled" checks and `GET .../enrollment` (`enrolled`
  = owned, `via_premium` = the bookmark). When the pass ends the row stays, access stops, and the course page shows
  "Your Premium has ended" with Renew and Buy.
- **Buying a course you started on Premium** upgrades the same row in place (`enroll_user` sets source, order and
  batch), so progress is kept and access no longer depends on the pass.
- **Course page buy dialog.** `components/premium/premium-choice-gate.tsx` catches the first click on Buy / Add to cart
  (sidebar and phone bar) and compares the course price against Premium (₹/month, number of included courses from
  `GET /api/premium` `course_count`). "Buy just this course" carries on with the original click; "Get Premium" goes to
  `/premium?from=course-buy-dialog`. Shown only while Premium is on sale and the course is included.
- **Premium page checkout.** When monthly auto-pay is available the 30-day pass is not offered (Monthly auto-pay and
  1-year pass only); without auto-pay keys the 30-day pass is the monthly option.
- **`/pricing` (SR-01, v58).** No longer the old Trial/Standard subscription page: it shows what's sold, from live data
  (Premium status, `/api/catalog/courses` lowest price, `/api/mock-tests` lowest on-sale pack), plus a FAQ (FAQPage
  JSON-LD). Learners on an old Trial/Standard subscription see a note pointing to their profile. It 404s only while
  the store is closed (`requireStoreOpenOrMember`), not on `subscriptions_enabled`.
- **Premium price wording (SR-02).** Always `premiumPrice(premium)` from `lib/premium-status.ts`: "₹499/month" while
  auto-pay is offered, "₹499 / 30 days" otherwise. Don't hard-code "/ 30 days" in upgrade prompts.

### Premium notifications (P2-23)

Everything lives in `backend/app/services/premium_notifications.py` (its docstring is the spec). Every message is a
row in **`premium_notices`** (user, kind, ref, channel `email`/`push`, `created_at`, `sent_at`; unique on user + kind
+ ref + channel), written *before* the send, so nothing ever goes twice. Pushes are claimed with `sent_at` already
set (the row is deleted only if no browser got it), so `sent_at` NULL always means a job alert *queued* for later, never
one in flight; a partial index (`ix_premium_notices_queued`, `created_at WHERE sent_at IS NULL`) serves the hourly scan.

| When | What | Trigger key / channel | Notes |
|---|---|---|---|
| Paid pass (`enrollment.fulfill_order`) or admin grant (`admin_premium` grant / extend) | Welcome + receipt | `premium_welcome` + push | Immediate, ignores quiet hours, preferences and the daily limit; replaces the generic `purchase_confirmation` (which stays as the fallback if the trigger is off). Admin grants use "a gift from the WebMagic team" wording with no amount (`{{receipt_lines}}`, `{{closing_note}}`); a learner with an earlier pass gets "Welcome back"; `{{first_steps}}` lists only unfinished steps (from `getting_started()`) and the push opens the first one. Paid receipts show `Order WM-XXXXXXXX` and the paid-on date. |
| Same, but the learner still had a live pass | Renewal receipt | `premium_renewed` + push | An admin extension says "Your pass has been extended" / "Good news…", not "Thank you for renewing". |
| Day 1 / 3 / 7 after the pass starts (`subscriptions.created_at`) | Tips | `premium_nudge_setup` (onboarding not completed), `premium_nudge_cv` (no `cv_profiles` row), `premium_nudge_interview` (no completed mock interview) | Each stays due 3 days, so one held back by the daily limit goes the next day. |
| Job goes live (job-feed approve, admin create/publish via `routes/jobs.py`) | New match | push, or `premium_job_match` email if no push | "Strong match": skills match >= 80%, or a target-role fit with >= 50% (`{{match_reason}}` shows the number only at 80+, else "Matches your target role"). `notify_jobs_published(job_ids)` handles a whole job-feed approval in one pass: member skills come from `skills.skills_for_users` (a few set-based queries), then career profiles, ledger rows and push subscribers in one query each. Several matches collapse into one push ("N new jobs match you" → `/student/career`) and a member gets at most one job push every 4 hours (`JOB_PUSH_GAP`); the rest queue. Email members get the best match and the rest queue for later days. At night everything queues for the hourly run after 08:00 (dropped after 3 days); a queued push that fails becomes a queued email candidate, so expiry still wins the day's email. Jobs already alerted are left out of that member's weekly job-alert email. Respects weekly job-alert "off". |
| Application at APPLIED, `updated_at` unchanged 7 days | Follow-up | `application_followup` | Once per application; only looked at for 7 more days. |
| Member finishes a course (lesson or lab progress, or a passed quiz) | "Add these skills to your CV" | push only | Once per course, links to `/student/cv`. |
| 7, 3, 1 days before `current_period_end` | Ending soon | `premium_expiring` | 30-day buyers get `{{yearly_offer}}` (1-year price and saving from `pass_price`). Ref includes the end date, so a renewal restarts the cycle. Skipped if another live pass runs longer. |
| The day it ends, and 3 days later | Ended | `premium_expired` | Different subject/heading/intro per send (`{{expired_subject}}`, `{{expired_heading}}`, `{{expired_intro}}`; the second counts new matching jobs since the end). Skipped once any live pass exists. Renew link `/premium?from=expiry-email`. |

Rules: at most **one Premium email per learner per India day** (priority expiry > welcome/renewed > job match /
follow-up > tips; the rest roll to a later day; the check and the claim run under a per-learner
`pg_advisory_xact_lock`, so the hourly run and job alerts can't both send one); the hourly run
(`run_premium_notifications`, called from the `main.py` loop, guarded by a Postgres advisory lock) does nothing
**21:00-08:00 IST**, and job alerts re-check quiet hours for each member; nothing goes to admins; member
messages need a live pass; everything stops while Premium is switched off in Site features. Learner switches on
`users`: `premium_tips_email`, `premium_value_alerts`, `premium_expiry_reminders` (default on; My Profile →
Notifications, shown to members and past members; `GET/PUT /api/me/notification-preferences`). Emails go through `trigger_email(..., html_keys=HTML_KEYS)`: the subject gets plain values, the body gets every value
HTML-escaped (quotes too) except the markup keys (`features_list`, `yearly_offer`, `receipt_lines`, `first_steps`). The
nine triggers (eight `premium_…` plus `application_followup`) are seeded by migration `e4b8c2d6f1a9` (only where missing) and are editable in Settings → Email & notifications → Email
triggers; each trigger's description lists its variables, and "Send test" fills realistic samples.

Dashboard **Getting started** card (`components/student/dashboard/getting-started-card.tsx`): `GET
/api/premium/getting-started` returns five steps computed from real data (onboarding completed, CV saved, an ATS check
run, a mock interview completed, an application past Saved) and `show` false for non-members, admins, when all done, or
after `POST /api/premium/getting-started/dismiss` (stored in `users.premium_checklist_dismissed_at`). The daily admin
report has a **Premium passes (N)** section (`new_members_between`: paid passes and admin grants, with name, plan,
amount and a New / Renewal / Granted tag, plus the split under the heading). The dashboard hides the "Finish setting up
Premium" banner while the Getting started card is showing.

Student dashboard: the sidebar is kept short (Dashboard; Learn: My Learning, Certificates, Browse Catalog; Career: Career & Jobs, Premium; Community). Rewards and Refer Friends have no sidebar entry; they open from the dashboard's Rewards strip (P2-18). Related pages are hubs with tabs (`components/student/hub-tabs.tsx`): **My Learning** = Courses / Paths & tracks / Bookmarks, **Career & Jobs** = Jobs for you / CV Builder / Applications / Mock interviews, **Rewards** = Milestones / Achievements / Leaderboard. "Paths & tracks" (`/student/my-courses/tracks`, API `GET /api/student/tracks`) returns `following` (tracks the learner started with **Start this track**, stored in `track_enrollments`), `touched` (not started, but the learner takes some of their courses) and `recommended` (ranked by shared tags), each with per-course progress (P2-19). The dashboard home (`app/student/page.tsx`, P2-17) has no hub tabs: it is built from `components/student/dashboard/*` (Continue card or new-learner welcome, Today panel, Career snapshot, two track slots filled from following then touched then recommended, keep learning, rewards strip with Refer a friend, saved lessons/live sessions), with every read done in parallel by `lib/student-dashboard.ts` so one failing endpoint only hides its own card. Its Career snapshot's locked state is the page's only upgrade prompt.

Site header (P2-22): `components/site-nav.tsx` renders **Learn ▾** as a mega menu (disclosure button, hover
intent, Escape closes) fed by `GET /api/public/nav-catalog` (`routes/nav_catalog.py`, cached 120 s in the API
and 300 s in Next's data cache via `lib/nav-catalog.ts`), then Jobs, Premium (visitors/free only) and the admin
Site Menu's top links. How admin items map to the top bar or the footer is in `lib/site-menu.ts`
(`splitSiteMenu`, also used by the footer and the admin Site Menu page). Phones get the same groups as an
accordion. Certification vendors are shared with `/certifications` via `lib/cert-vendors.ts`.

Admin menu groups (P3-03, `components/admin/admin-nav.ts`): Overview (Dashboard, Analytics) · Learning (Courses,
Mock Tests, Paths & Certifications, Blog, Ratings & Reviews, Certificates & Records, Gamification) · Learners (Users,
Enrollments, Community, Newsletter, Course Waitlist) · Revenue (Premium, Orders) · Careers (Jobs, Job Feed & Approvals)
· Settings (one item opening the **Settings hub** at `/admin/settings`). The hub's cards and links are defined once in
`components/admin/admin-settings-hub.ts` (Site & features incl. Courses per page, AI models, Website & SEO, Email &
notifications incl. Push notifications, Integrations, System: Backups, Error log); the sidebar's Settings item lights up
for every one of those pages and the command palette lists each page once. Tab sets in `admin-page-tabs.tsx` only
group pages of one area. Items for switched-off areas (live training: Classrooms & Events, Enquiries & Leads) are hidden
from the sidebar and palette.

### Two-step sign-in and new-device alerts (P6-07)

Admins and instructors only. Spec and security model: the docstring of `backend/app/services/two_factor.py`.

- **Storage** (migration `a6c3e9f1b7d4`): `users.totp_secret` / `totp_pending_secret` (encrypted with
  `core/crypto.encrypt_secret`, the same Fernet key as AI keys, derived from `JWT_SECRET_KEY`; rotating that secret
  makes every TOTP secret unreadable, so every 2FA admin and instructor is locked out together until reset with the
  `reset_two_factor` script, one account at a time: see `docs/admin-scripts.md`), `totp_enabled_at`, `totp_last_step` (replay
  guard: a step is accepted once), `totp_backup_codes` (JSON list of HMAC-SHA256 hashes; a used code is removed),
  `totp_failed_count` / `totp_locked_until` (wrong codes in a row; 10 lock code entry for 15 minutes, emails the
  account via trigger `two_step_failures`, and survive restarts; a correct code resets the count).
  TOTP is RFC 6238 in `core/totp.py` (stdlib; ±1 step drift); the setup QR is drawn from reportlab's QR encoder as
  one SVG path (no new dependency).
- **Flow**: `POST /api/auth/login`, `/api/auth/google` and `/api/auth/reset-password` end in
  `auth.complete_first_step`: with 2FA on they return `{mfa_required, mfa_token}` (JWT type `mfa_challenge`, 5
  minutes, bound to the password hash) instead of tokens. `POST /api/auth/2fa/verify {mfa_token, code}` returns the
  token pair. Next keeps the challenge in an httpOnly `mfa_pending` cookie (path `/api/auth`, SameSite strict)
  and shows `/login/verify`; `lib/auth-flow.ts` is shared by the auth route handlers.
- **The `mfa` claim**: tokens minted after the second step carry `"mfa": true`. For accounts with 2FA on,
  `core/deps.token_satisfies_mfa` (in `get_current_user` and the optional variant) and `/api/auth/refresh` refuse
  tokens without it, so tokens from before 2FA was switched on, and challenge tokens, grant nothing. Such tokens
  also carry `mfa_at` (when the second step passed, kept unchanged by refreshes) and count only while
  `mfa_at >= totp_enabled_at`; `totp_enabled_at` is set again on every enrolment and on "move to a new phone", so
  sessions from an earlier authenticator (or from before an admin reset) stop working. Reissues inside a session
  (phone update) keep the claim. A password reset still doesn't end other sessions (older behaviour). Never mint tokens anywhere else without going through
  `complete_first_step` or `_issue_token_pair(mfa=...)` deliberately.
- **Rate limits**: per account 6 code attempts / 5 min and 20 / hour (`two_factor._limit_attempts`, also on
  setup/confirm/regenerate/disable), plus per IP 30 / 5 min on verify. In-memory like the other limits; the
  database lock above is what survives deploys.
- **Endpoints**: `GET /api/auth/2fa` (status), `POST /api/auth/2fa/setup` (needs a current code when replacing),
  `/enable`, `/backup-codes`, `/disable` (instructors only), `GET /api/auth/devices`,
  `POST /api/admin/users/{id}/reset-2fa` (not yourself). Frontend: `/admin/security`, `/instructor/security`
  (`components/security/*`, actions in `app/actions/security.ts`), banner `components/admin/two-factor-banner.tsx`
  (sessionStorage dismissal), Users → user page "Two-step sign-in" card.
- **Locked-out admin, no other admin to reset it** (lost phone and backup codes, or `JWT_SECRET_KEY` rotated): run
  Actions → Run a course setup script → `reset_two_factor` with the account's full email as args
  (`backend/app/scripts/reset_two_factor.py`, calls `services/two_factor.clear_two_factor` and logs it). They sign
  in with the password and set it up again.
- **New device**: completed admin/instructor sign-ins call `two_factor.note_signin`: the signed `wm_device` cookie
  (random id + HMAC, 400 days, httpOnly) is looked up in `user_devices` (hash of the id); unknown → row + email via
  trigger `new_device_signin` (variables in its description). The Next auth routes forward `X-Client-UA`,
  `X-Device-Token` and, when Cloudflare sent one, `X-Client-Country` (from `CF-IPCountry`); there is no IP
  geolocation. A browser without the cookie (first sign-in after this release, cleared cookies) counts as new.
  Rows not seen for 400 days are deleted when a new one is added; the email is sent at most once per 10 minutes per
  account for the same browser label.
- **Trusted headers**: `X-Client-Country`, `X-Client-UA`, `X-Device-Token` and `X-Anon-Id` are only trusted because
  Next calls `backend:8000` directly. The `api.webmagicinformatica.com` block of the `Caddyfile` strips them
  (`request_header -...`), so nobody can forge a familiar country/browser on a new-device alert by calling the public
  API, or rotate anonymous ids to get round the click limit. Keep that list in step if a new such header is added.

### Premium funnel (P6-03)

- `premium_clicks` (source, path, `user_id` if signed in, else `anon_hash` = sha256 of secret + a random `wm_aid`
  cookie id; no IP or user agent). Written by `POST /api/public/premium-click {from, path}` (60/hour per IP, 20/hour
  per person; bots skipped by `site_visits.is_bot`), fed by `components/premium-click-beacon.tsx` (one document
  click listener in the root layout: any link to `/premium`, and elements with `data-premium-click`) via the Next
  route `/api/premium-click`.
- `services/premium_funnel.py` builds `GET /api/admin/analytics/premium-funnel?days=7|30|90` (India days): steps from
  `site_visitors`, `users`, `mock_readiness_attempts`, `premium_clicks` and paid Premium orders; per-source rows with
  last-click attribution (30 days). Counting is like-for-like: visitors and clicks are both distinct (India day,
  person); readiness steps are restricted to sign-ups in the window; Paid = distinct buyers (passes split new /
  renewal), its % = buyers with a tracked click / people who clicked; all % are capped at 100 and each step says
  whether its base is the step above (`adjacent`) and whether it is a strict subset (`subset`). The Next route
  always sends the `wm_aid` id, so a click with an expired session still counts anonymously. `from=` tags are normalised against `KNOWN_SOURCES` / `KNOWN_PREFIXES`
  (`mock-`, `mock-result-`, `mock-email-`); anything else becomes `other`. **When you add a new Get Premium link,
  give it a `?from=` tag and add the tag (and a label) there.**

### Premium monthly auto-pay (P7)

`/premium` offers **Monthly auto-pay** (the PREMIUM plan's `price`, per month; highlighted, "Cancel anytime"), the
**30-day pass** and the **1-year pass**. Spec in the docstring of `services/premium_autopay.py`.

- **Model.** An auto-pay is a PREMIUM `subscriptions` row with `razorpay_subscription_id` and `autopay_state`
  (`created` → `active` → `pending`/`halted` → `cancelled`/`completed`; `abandoned` for an unpaid checkout that was
  replaced; `replaced` for a halted auto-pay swapped for a new one, or a second mandate that was stopped; `replaced`
  rows keep their paid time and are not counted as cancellations). It grants Premium exactly like a pass (status ACTIVE, `current_period_end` ahead), so the "Who is
  Premium" rule is unchanged. `current_period_end` is the **paid-until** date and only a payment moves it; a failed,
  halted or cancelled auto-pay keeps status ACTIVE, so the member keeps the time paid for.
  `autopay_next_charge_at` is Razorpay's next debit ("renews on"). `held_premium_clause()` (services/premium.py)
  leaves unpaid checkouts out of "had a pass before" checks and Admin Members; `core.access.get_live_subscription`
  ignores auto-pay rows (old-plan logic).
- **Razorpay plan (P7-01).** `subscription_plan_definitions.autopay_razorpay_plan_id` / `autopay_plan_amount` on the
  PREMIUM row (separate from the old-plan `razorpay_plan_id`). `ensure_autopay_plan` creates a monthly plan on the
  first sign-up, reuses it while the price is unchanged (a plain read, no lock), and makes a new one after a price
  change in a short transaction of its own (row lock, re-check, create, commit) that ends before the sign-up takes
  any other lock or creates the subscription; existing subscribers keep their plan and price.
- **Checkout (P7-02).** `POST /api/premium/autopay` → Razorpay subscription (`total_count` 120, notes `user_id`,
  `kind=premium_autopay`) + local CREATED row, all under a per-learner advisory lock (`pg_advisory_xact_lock`,
  namespace "APPY"), so a double click or two tabs are serialised → `{subscription_id, key_id, amount, currency, name}`; the browser opens
  Razorpay Checkout with `subscription_id`; `POST /api/premium/autopay/verify` checks the signature
  (`razorpay_payment_id|razorpay_subscription_id`, key secret) and applies the first payment at once. Refused (409)
  while an auto-pay is `active`/`pending`, or for open-ended Premium; a `halted` one or an unpaid checkout is
  cancelled at Razorpay **strictly** and replaced, which is also how a member changes payment method. Strict means
  the cancel must succeed or Razorpay must report the subscription already cancelled/completed/expired; otherwise
  nothing new is started (502, "we didn't start a new one"), so a learner never holds two mandates.
  Every checkout is created with `expire_by` = now + 1 hour, so an unpaid one lapses at Razorpay. When replacing an
  unpaid checkout that Razorpay won't cancel, a fetch showing `status: created`, `paid_count: 0` and `expire_by`
  passed or within the hour counts as replaceable (it can't charge by itself; if it is paid in that last stretch
  anyway, the second-mandate rule below stops it).
- **One mandate per learner.** If a first payment still lands on a second auto-pay while another has a mandate
  (e.g. paid in another tab), `apply_charge` keeps the month paid for, cancels that subscription at Razorpay at once,
  marks it `replaced` and logs an error in Settings → System → Error log (if Razorpay refuses that cancel too, the row
  stays `created`/`abandoned` with status ACTIVE and still counts as a mandate: `mandate_clause()` includes such paid
  rows, so the learner and admins see it, can't start a third, and Cancel auto-pay stops it) (`premium_autopay` / `second_mandate`) so an admin can decide
  on a refund. `cancel_autopay` cancels every mandate the learner has; My Profile / Admin show the live one.
- **Razorpay calls** run in a worker thread (`asyncio.to_thread`) with a `(5, 20)` second connect/read timeout on
  every request (`razorpay_client._TimeoutSession`, the SDK sets none), since some run while database locks are held;
  SDK, network and timeout errors become a 502 with a plain message, never a raw 500. `GET /api/premium` adds
  `autopay_available` and `autopay {state, amount, currency, paid_until, next_charge_at}`.
- **Pass + auto-pay overlap: extend, not start later.** The first auto-pay month starts at the later of now and the
  end of any other live pass (+1 month +1 day of grace), so nothing paid for is lost; a pass bought while auto-pay
  is on extends the latest-ending row (which may be the auto-pay row) through `grant_premium_days`.
- **Period math.** First payment: `add_months(max(now, pass end)) + 1 day`. Renewal: `add_months(max(now, paid-until))`.
  Both floored at Razorpay's next debit (`charge_at` from the webhook) + 1 day, so month ends (sign-up on the 30th →
  debits 28 Feb, 30 Mar) never leave a gap. Unit tests in `backend/tests/test_premium_autopay.py`.
- **Webhooks (P7-03).** Same endpoint as the old plans: `POST /api/subscriptions/webhook` (signature
  `X-Razorpay-Signature`, HMAC-SHA256 with `RAZORPAY_WEBHOOK_SECRET`; bad → 400). A row with `autopay_state` set
  goes to `premium_autopay.handle_webhook`; old-plan rows keep the old behaviour; unknown subscriptions/events →
  200 `ignored`. `activated`/`charged` with a payment → `apply_charge`; `pending`/`halted` → state + one
  `premium_autopay_failed` email per billing month (ledger ref = subscription + `paid_count`; `{{retry_line}}` differs:
  pending "Razorpay will try again", halted "Razorpay has stopped trying"). A late pending/halted about a month that
  has since been paid (Razorpay's `paid_count` below the charges applied, or without it an event older than the
  last charge) is ignored (`{"status": "stale"}`); `cancelled`/`completed`
  → no more renewals, access runs to paid-until. **Idempotent**: `apply_charge` locks the subscription row
  (`FOR UPDATE`, fresh values) and inserts the payment id into `premium_autopay_charges` (unique
  `razorpay_payment_id`) in the same transaction as the extension; a payment already there changes nothing
  (`{"status": "duplicate"}`, still taking the event's `charge_at` as the next debit), so the checkout return and any number of webhook replays count once. Each payment
  also writes a PAID `Order` (`premium_days`=30) linked from the charge row, so Orders, Premium revenue, the funnel and
  the daily report see the money.
- **Cancel (P7-04).** `POST /api/premium/autopay/cancel` (My Profile → Account & security → Premium) and
  `POST /api/admin/premium/members/{subscription_id}/cancel-autopay` (Admin → Premium → Members → Manage). Razorpay
  is called first (`cancel_at_cycle_end=0`: the mandate stops now; our access is tracked locally, so cycle-end
  cancellation would only leave a window for one more debit); if Razorpay fails nothing changes locally (502).
  The member keeps Premium to paid-until. The old `POST /api/subscriptions/{id}/cancel` routes auto-pay rows here.
  Admin "Cancel pass" (`/api/admin/subscriptions/{id}/cancel`) still ends access at once and marks auto-pay cancelled.
  **A payment always buys its month**: if Razorpay still takes a payment after an admin "Cancel pass" (or any
  cancel), `apply_charge` sets the row ACTIVE again and extends it, restoring access; refund in Razorpay if that
  wasn't wanted. `grant_premium_days` and admin Extend lock the row (`FOR UPDATE`, fresh values) like
  `apply_charge`, so a pass bought or an extension made during a renewal can't overwrite it.
- **Emails (P7-05).** Triggers `premium_autopay_started`, `premium_autopay_renewed`, `premium_autopay_failed`,
  `premium_autopay_cancelled` (migration `b7d3f9a1c5e8`, seeded only where missing; the seed copy, including the
  `{{retry_line}}` in `premium_autopay_failed`, was edited inside that migration before it shipped, so it reaches
  only databases that hadn't run `b7d3f9a1c5e8` yet. Production hadn't. A local or test database that ran an earlier
  copy keeps the old wording until the trigger is edited in Settings or the rows are deleted and the migration
  re-run), sent at once through the
  `premium_notices` ledger (kinds `autopay_*`, so each goes once; they don't use up the one-a-day Premium email).
  Expiry reminders (`premium_expiring`/`premium_expired`) skip members whose auto-pay is `active`. Pre-debit notices
  are sent by Razorpay/NPCI, not by us.
- **Downgrade** of `b7d3f9a1c5e8` first closes unpaid auto-pay rows (CREATED or no end date → CANCELLED), so they
  can't read as live old-style subscriptions once `autopay_state` is gone.
- **Reports (P7-06).** `autopay_counts_between` (starts = first payments, renewals, cancellations; `replaced` rows
  aren't cancellations): a line in the
  daily report's Premium section and the funnel's Paid hint (`autopay` in the API). Auto-pay orders are tagged
  "Monthly auto-pay" New/Renewal in the report and "auto-pay" in the Revenue mix; Members shows an Auto-pay badge and
  the next charge date.
- **Availability.** Auto-pay is offered only when Premium is on **and** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
  and `RAZORPAY_WEBHOOK_SECRET` are all set (without the webhook secret renewals could never be recorded); otherwise
  `/premium` shows the two passes and `POST /api/premium/autopay` answers 503.
- **Razorpay test mode, before launch** (we couldn't call Razorpay from here): (a) a checkout opens and is paid with a
  test card / UPI, Premium starts, a `subscription.charged` webhook arrives and is a `duplicate`; (b) `expire_by` is
  accepted on `subscription.create` and an unpaid subscription shows `expired` after the hour; (c) cancelling a
  never-authorised (`created`) subscription: does Razorpay allow it, or return an error (then the fetch fallback
  above applies)? (d) cancel of an active one stops the next charge; (e) a failed test charge sends
  `subscription.pending` with `paid_count`, and `halted` after the retries; (f) a renewal charge's webhook carries
  `charge_at` for the next debit.
- **Razorpay dashboard (owner).** (1) Enable **Subscriptions** and **UPI AutoPay** (and e-mandate / card recurring)
  on the account. (2) **Settings → Webhooks**: a webhook to
  `https://api.webmagicinformatica.com/api/subscriptions/webhook` with the events `subscription.activated`,
  `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled`,
  `subscription.completed`, and the same secret as `RAZORPAY_WEBHOOK_SECRET` in the VM `.env` (the Caddyfile sends
  `api.webmagicinformatica.com` to the backend, whose routes are under `/api`). The payment webhook
  (`/api/payments/webhook`, `payment.captured`/`payment.failed`) stays as it is; it ignores subscription payments.
- **Tests.** `tests/test_premium_autopay.py` (period math, signatures; no DB) and `tests/test_premium_autopay_db.py`
  (end to end over the API with signed webhooks, Razorpay mocked; runs only with `TEST_DATABASE_URL` pointing at a
  disposable migrated database, so CI skips it; it creates the site-features / PREMIUM plan rows if missing and
  removes them again). Report: `docs/testing/p7-autopay.md`.

### AI course studio (P8, 13 Dec)

Spec, data model, prompts and render API: `docs/course-studio.md`. In short:

- **Worker.** `services/course_studio/worker.py` runs inside the API process (started from `main.py`'s lifespan),
  one step at a time. It holds a Postgres advisory lock (`STUDIO_LOCK_KEY`) while it works, so extra uvicorn
  workers would just wait. Before each step, `sweep()` re-queues items left `running` (by a crash or restart) and
  fails renders that haven't reported back within 150 minutes.
- **Admin actions** (approve, pause, resume, cancel, regenerate, render…) lock the job row (`_job(..., lock=True)`),
  so a double click can't build a course twice. Lessons are only added to **draft** courses.
- **Lesson text.** The model writes Markdown. `course_studio/html.py` renders it with raw HTML off, then cleans it
  with nh3, before it goes into `lessons.body_content` (shown as HTML to learners).
- **Steps.** A lesson goes script → review_fix → scene_plan → body_md → quiz → write; a lab goes lab_md → review →
  write. Each step gets up to 3 attempts, and every model output is checked by pydantic in `outputs.py` (scene plans
  are normalised to the renderer's format). Each call goes to `ai_usage_log` with tokens and ₹ cost.
- **Spending stop.** `costs.over_cap_reason` checks the period (from the credit renewal day) and day (IST) totals
  before each call. Over a limit, the job is paused with a reason and resumes by itself.
- **Models.** These use the Azure key saved in Admin → AI Models (encrypted). The deployment names are set in Studio
  settings (`gpt-5-5`, `gpt-4.1-mini`). `ai_providers.complete_with` sends `reasoning_effort` only to gpt-5*/o* models.
- **Rendering.**
  - **Render videos** dispatches `render.yml` in `wm-course-renderer` (`workflow_dispatch`, input `render_id`) with
    the GitHub token from Studio settings.
  - The runner calls `GET /api/course-studio/render/{id}/job` and `POST …/callback` on
    **api.webmagicinformatica.com** (the website host doesn't proxy `/api`). Both are signed with HMAC-SHA256:
    `X-Render-Timestamp`, and `X-Render-Signature` = hex HMAC(secret, `METHOD\nrender_id\njob|callback\nts\nsha256(body)`),
    valid for 10 minutes. The secret is shared with the repo secret `RENDER_SHARED_SECRET`.
  - The job response carries 6-hour write-only SAS URLs for `course-studio/<job>/<item>.mp4` and `.vtt`.
  - On success, the lesson becomes a video lesson. The player plays the MP4 through a read SAS
    (`storage.playable_video_url`) with captions from `playable_captions_url`. Only blobs named
    `course-studio/<uuid>/<uuid>/<uuid>.mp4` are ever signed; backups and certificates share the container.
  - The `<video>` uses `crossOrigin="anonymous"` (for the captions track), which needs the Blob CORS rule allowing
    GET/HEAD from the site origins. It was checked on 13 Dec. Don't remove it.
  - The site's own player (`components/lesson-viewer/video-player/`, Phase 8e) plays these files: chapters come from
    `<same name>.chapters.vtt` (`playable_chapters_url`, `chapters_url` in lesson content; the video pipeline's
    upload returns `chapters_put_url`), fetched by the browser, so the same CORS rule covers it. Resume and shortcuts: see "Video player (8e)" in `docs/course-studio.md`.
  - Regenerating a rendered lesson marks its video **outdated** (the old one keeps playing until a re-render).
- **Renderer** (public repo): Puppeteer frames from an HTML scene engine, Kokoro `am_fenrir` voice, ffmpeg. It runs
  about 1.5× real time on a 4-CPU runner. It never logs URLs (`::add-mask::`). Local test:
  `node src/cli.js render --job examples/sample-job.json --out out/`.
- **Measured** (13 Dec, real GPT-5.5; a 6 min 50 s lesson rendered in 4.5 minutes on 4 CPUs): outline ₹3, a 6-minute lesson ₹26, a lab ₹17, about 1 minute per item.
- **Tests:** `tests/test_course_studio.py` (unit) and `tests/test_course_studio_db.py` (needs `TEST_DATABASE_URL`), plus `test_course_ai_db.py` (8b) and `test_path_ai_db.py`
  (8c). They wipe the studio tables, so don't run two suites at once on the same database.
- **In the editors (8b, 13 Dec).**
  - `routes/course_studio_editor.py` serves the course editor. Each course has one hidden `editor` job; each
    lesson has at most one AI item, reused by every action on that lesson.
  - Item modes are `create`, `fill`, `video` and `improve`. Add section uses `section` jobs, whose Section and
    Lesson rows are created only when a lesson is written (safe on published courses).
  - The worker drops a step's result if the item was changed while the model was working.
  - "Empty" means no video and under 200 characters of text, with no images, embeds, code or tables.
  - Improve is refused for lessons with media or over 6,000 words.
- **Paths and certifications (8c).**
  - `services/course_studio/paths.py` and `routes/course_studio_paths.py`, with proposals in `ai_path_proposals`,
    run by the same worker and spend limits.
  - Model course ids are checked against the catalog.
  - Descriptions arrive as Markdown and are converted to safe HTML. `core/rich_text.clean_rich_html` also cleans
    path and certification descriptions on every admin create and PATCH.
  - "Create with AI" on a missing course links the studio job (`course_gen_jobs.link`); on approve the new course
    is appended to the path.

### Video pipeline and our own player (8d + 8e, 13 Dec)

**How course videos get made, with no Azure credit and no YouTube.** Claude writes the lessons and scripts, GitHub
renders them for free in the public repo `webmagicinformatica/wm-course-renderer`, the videos go into our Blob
storage, and they play in the site's own player. Specs: `docs/course-studio.md` ("Video pipeline" and "Video player
(8e)"), BLUEPRINT "Phase 8d" and "Phase 8e". Test reports: `docs/testing/p8d-video-pipeline.md` and
`docs/testing/p8e-video-player.md`.

- **The flow:**
  1. Lesson text goes into the course. For an empty course, `POST /api/video-pipeline/courses/{id}/outline`
     creates sections and lessons with their Markdown text.
  2. Lessons are claimed (`POST /api/video-pipeline/claim`, which holds a lesson for 7 days). **A lesson must be
     claimed before its video can upload.**
  3. A job file per lesson is committed to the renderer: `jobs/<course-slug>/<nnn>-<lesson_id>.json`, with the
     format in that repo's `docs/script-guide.md`, and the course slug is in `jobs/order.txt`. `node src/cli.js
     validate-jobs --strict` must pass. **Since P10-13 (20 Dec) nobody writes these by hand:** wm-content's
     workflow **Sync to renderer** writes them from the library's scripts (below) and opens one renderer PR;
     merging it queues the jobs.
  4. The renderer's **daily** workflow runs at 01:17 UTC (6:47 am IST). It can also be started by hand from
     Actions → daily → Run workflow, with an optional `limit`.
  5. For each job, the daily run:
     - picks the next pending jobs (30 a day by default; the repo variable `VIDEOS_PER_DAY` changes it);
     - renders the video (Kokoro `am_fenrir` voice, 1080p, about 5 minutes for 5 minutes of video);
     - asks the LMS for upload links, uploads the `.mp4`, `.vtt` captions and `.chapters.vtt`;
     - attaches the video to the lesson;
     - records the result in `state/published.json`. A lesson in that file is never redone. To re-render one,
       delete its entry.
- **Where the videos are:** Azure Blob account `webmagicprodobject`, container `lms-files`, folder
  `video-pipeline/<lesson>/<upload>.mp4` (plus `.vtt` and `.chapters.vtt`). The container is private. The site
  signs a 6-hour read link each time a lesson opens (`storage.playable_*_url`). Blob CORS allows GET/HEAD from the
  site origin, which the captions and chapters need. Checked 13 Dec.
- **Secrets**, never in code or chat:
  - **GitHub secret in `wm-course-renderer`:** `LMS_PIPELINE_TOKEN`. The LMS stores only its sha256.
    - To replace it: Settings → AI course studio → Video pipeline → **Generate token** (the old one stops working),
      then update the GitHub secret.
  - **`YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`:** left from the YouTube trial. They are unused now
    and can be deleted (Y-27).
- **Hindi videos (9c, P9-04):** a Hindi script file next to the job (`<nnn>-<lesson_id>.hi.json`: captions in
  Hinglish with English terms in English letters, the voice text all in Devanagari, voice Kokoro `hm_psi`). The daily
  run makes it after the lesson's English video is in Blob and uploads it to the lesson's Hindi track
  (`lesson_video_tracks`, `…/tracks/hi/upload|attach`). Recorded as `state/published.json[<id>].hi`. Samples:
  Actions → daily → Run workflow with `only` = the file path and `dry_run` ticked (artifact, nothing uploaded).
  The player shows an **EN / हि** button on lessons with Hindi. Details: `docs/course-studio.md` "Other languages".
- **Lab walkthrough videos (P9-30, 15 Dec):** labs get videos the same way, with no claim: the pipeline names the
  lab by id. `POST /api/video-pipeline/labs/{lab_id}/upload|attach` (English) and `…/labs/{lab_id}/tracks/hi/upload|attach`
  (Hindi, after the English one). Blob folder `video-pipeline/labs/<lab>/<upload>.mp4` (+ `.vtt`, `.chapters.vtt`).
  Only labs attached to coming-soon/draft/published courses (and no other), with no video or with their own pipeline
  video attached in the last 3 days; anything else is a 409. Tables `video_pipeline_labs` and `lab_video_tracks`
  (migration `d8b3f6a2c9e4`). The lab page plays it in the site's player with captions, chapters and EN / हि, behind
  the same access check as the lab text. In the lab editor the URL field gets a note; saving with the URL unchanged
  keeps the video. Details: `docs/course-studio.md` "Lab videos (P9-30)".
- **Lab recordings (P9-31, 19 Dec): recorded on a VM, rendered in Actions.** Scripted sign-ins from GitHub Actions
  kept breaking on Microsoft screens (decoy boxes, "Stay signed in?", "Let's keep your account secure"), so the
  owner moved recording to a **lab VM** running a Claude Code session (tmux + Remote Control) that works
  interactively: act, screenshot, look, then the next step. Start there with `docs/azure-lab-recording-handover.md`.
  - **Where:** the owner signed in to the portal once on the VM and chose the production subscription
    **"Visual Studio 1"**. Labs create and delete only resource groups named `rg-azlab*`; every other group is
    blurred in the recording.
  - **Flow:** VM records the portal → blurs identity and crops → frame-checks → uploads only the blurred proxy and the
    scripts to the private Blob container `lab-recordings/<course>/<lab>/` → renderer workflow **`lab-render`**
    (inputs `lab`, `langs` = `en hi`, optional `lab_id`) makes the voices (Kokoro from our Blob, never Hugging Face),
    title/recap cards (`labs/<course>/<lab>/cards.js`), the edit and captions into `lab-recordings/review/<lab>/run-<n>/`;
    given `lab_id` it attaches English as the lab's video and Hindi as its track. **`lab-publish`** attaches an
    earlier review run. Secrets: `LAB_REC_SAS`, `LMS_PIPELINE_TOKEN` (renderer repo). No artifacts: the repo is public.
  - **Approval:** owner, 19 Dec: no per-lab approval wait once the samples are approved; the VM frame-checks the
    blurred proxy before upload.
  - **Guide fixes** found while recording go into wm-content (`labs/azure-foundation.<key>/guide.html`); a merge
    there updates the site. The list so far is in TRACKER P9-31.
  - The earlier `lab-check` workflow and the `AZ_LAB_*` secrets (sign-in from Actions) are no longer used.
- **Captions are never drawn into the picture** (owner, 13 Dec): the player reads the `.vtt` and starts with CC off.
- **YouTube is off** (owner, 13 Dec): `daily.yml` sets `HAS_YT: 'false'`. The YouTube code is still in the repo but
  never runs.
- **The player:** `frontend/src/components/lesson-viewer/video-player/`. `VideoEmbed` picks it for our own
  `https://…mp4|webm` URLs and keeps the iframe for YouTube links.
  - Features: custom controls, speed, captions overlay, chapters, resume (localStorage), and shortcuts that work
    only while the player has focus.
  - Phones: double-tap to skip, picture-in-picture, Media Session.
  - When a link expires, it shows "link expired → Reload" and restores the position.
  - **No watermark** (built, then removed at the owner's request).
- **Azure Foundation** (`1fddc355-…`), the first course made this way:
  - 42 lessons in 15 sections, imported 13 Dec, still **coming soon**. The brief and outline are in the renderer
    repo, in `docs/writer-brief.md` and `docs/outlines/azure-foundation.json`.
  - 13 Dec: all 42 videos re-made without burned-in captions and in Blob (run 49091956407). Lesson 001 has a
    Hindi script (sample, waiting on the owner).
  - 13 Dec: course page completed (P9-15): `update_azure_foundation` adds the copy, tools with Azure icons, cover,
    free first lesson, 15 section quizzes (10 questions each) and guided labs in the learner's own Azure account.
    Since 19 Dec they're edited in wm-content (`courses/azure-foundation.yaml`, its labs and quizzes); a merge there
    updates the live course in place.
- **Still to do** (TRACKER): P8-21, the daily scheduled Claude session that writes the next empty course; P8-26,
  delete the 9 YouTube copies; P8-27, move the 4 older courses' YouTube videos to Blob, after the owner's Google
  Takeout export (Y-26); P8-28, docs and review.
- **YouTube lab videos off the site (P8-40, 24 Dec):** `clear_youtube_lab_videos` (run-course-script) clears every
  lab's YouTube walkthrough (old dabeer.ai branding) and keeps its id in `video_pipeline_labs.youtube_id`;
  `restore_youtube_lab_videos` puts one back if the lab still has no video. A cleared lab is fillable by the pipeline
  like any lab with no video. Details: `admin-scripts.md`.
- **Gotchas:**
  - Cloudflare blocks Python's default user agent on the API (error 1010). Use `curl` or set a User-Agent.
  - A 409 "Claim this lesson first" means the claim lapsed. Claim again and the next run picks the lesson up.
  - Job files written by the renderer sync (and, before it, `tools.curriculum assign-ids`) are not claimed: run the
    admin script `claim_video_lessons <slug> …` (Actions → run-course-script) before the daily run, and again if a
    claim lapses. The sync's PR text names the courses that need it. P10-20 drops claims for uploads.
  - The renderer treats only "already has a video" as a skip.

**Next item from the player (VP-01, 22 Dec):** lesson and lab pages pass `next={playerNext(slug, nextItem, wholeCourseUnlocked)}`
to `VideoEmbed`; the player shows Next (bar / phone pill / Shift+N) and an "Up next" card, and carries full screen
to the next page through `sessionStorage["wm-player-next"]` (spec: `docs/course-studio.md` "Video player (8e)").
iPhone has only Apple's native video full screen: no site controls there, so the player exits it at the end.

### Renderer sync: scripts reach the renderer by themselves (P10-13, 20 Dec)

wm-content's workflow **Sync to renderer** (`.github/workflows/renderer-sync.yml`, tool `tools/renderer_sync.py`)
turns `lessons/<key>/video.json` and `video.hi.json` into renderer job files and opens or updates **one PR** in
`wm-course-renderer` (branch `content-sync/…`). Plan: BLUEPRINT 10e "Improved before building (P10-13, v28)".
Report: `docs/testing/p10-13-renderer-sync.md`.

- **When:** after each successful "Import to the site" run on wm-content `main` (every course), when the sync
  itself changes on `main`, or by hand (Actions → Sync to renderer: `courses`, and `hold` to hold new jobs).
- **Layout (unchanged renderer):** `jobs/<slug>/<nnn>-<lesson_id>.json` (English, `jobfile.retarget()` of
  `video.json` with the course's fields and the lesson id) and `<nnn>-<lesson_id>.hi.json` (the Hindi script with
  the lesson id). `<nnn>` is the lesson's place in the course; a reorder renames the files. The course slug is
  appended to `jobs/order.txt` with its first job.
- **Ids and what is missing:** `GET /api/content-library/courses/{slug}/ids` (content token) gives the course
  `status` and, per lesson key, `videos: {video, pipeline, hi, claimed}`: an English video (any source), whether
  it is the pipeline's own Blob upload, an attached Hindi track, a live pipeline claim. The sync writes both files
  for a lesson with no video, only the Hindi file for a pipeline video without a Hindi track (when the renderer's
  state already has that English video, so the planner skips English), and nothing for a lesson that has its
  videos. Archived courses and courses the site doesn't have are skipped. The 145 two-video copies (Y-35) come out
  right on their own: ids are per course.
- **One job per lesson id** in the whole `jobs/` tree (`validate-jobs` refuses two): a shared lesson already
  queued in another course's folder stays there and gets its Hindi file next to it.
- **Safe to re-run:** files are written only when their bytes change, so unchanged scripts mean no PR; `hold` in an
  existing file is kept; an open sync PR is merged up to `main` and updated, never force-pushed. `validate-jobs`
  runs on the whole tree and `--strict` on the files written; a problem fails the run and nothing is pushed.
- **Secrets (wm-content Actions):** `LMS_CONTENT_TOKEN` (ids) and `RENDERER_TOKEN` (fine-grained, contents and pull
  requests read/write on the renderer only). The renderer checkout keeps no credentials, its code (validate-jobs)
  runs without either secret, and job files and PR text carry only lesson content, keys, ids and counts.
- **After merging the renderer PR:** claim the new lessons (`claim_video_lessons <slug>`, until P10-20); the daily
  run then renders 30 a day, English first, then Hindi once the English video is in Blob.
- **No video names a course (owner, 22 Dec, P10-41):** the renderer ignores `course_title` (its title card has no
  course line and the video closes with "See you in the next lesson"), and the sync writes it empty. One lesson's
  video plays in every course that lists it; the lesson page shows the course.
- **Replacing a lab's video after 3 days (LV-15):** `rerender_video_labs <lab_id> …` or `--key <lab key> …`
  (Actions → run-course-script; dry run, then add `--apply`) sets `video_pipeline_labs.rerender_until` 7 days ahead
  for labs whose video is the pipeline's own attached Blob upload, with no other upload under way, used only in
  coming-soon, draft or published courses. The live video stays until `lab-render` (or `lab-publish`) attaches the new
  one; the attach deletes the old files and clears the window. The attach also drops the lab's other-language tracks
  (made for the old video); a new `hi` in the same `lab-render` run attaches after the English one and stays. While the window is open, track uploads answer 409
  (the English video comes first), so a Hindi-only run can't go live next to the old video and then be lost. An upload left unattached for over 2 hours no longer blocks the claim
  (its files are deleted with `--apply`). Brief for the ShopKart re-recording:
  [`shopkart-recording-brief.md`](shopkart-recording-brief.md).
- **Re-rendering a lesson that has its video (P10-41):** edit its job file in the renderer, then run
  `rerender_video_lessons <lesson_id> …` (Actions → run-course-script; dry run, then add `--apply`). It takes only
  lessons whose video is the pipeline's own attached Blob upload, with no other upload under way, and sets
  `video_pipeline_lessons.rerender_until` 7 days ahead (the row stays `blob`, so release, counts and the YouTube
  switch are unchanged). The live video stays until the new one is attached; the attach deletes the old files and
  clears `rerender_until`. Then run the renderer's **daily** workflow with `only` set to each job file, one run at a
  time (the `daily` concurrency group keeps a single queued run); an `only` run renders even a published lesson again.
  For many lessons, claim by course (`--course <slug>`, repeatable) or `--all`, and set the renderer's
  `state/rerender.json` `{"before": "<ISO time>"}`: every Blob video (English and other languages) published before
  it is pending again, so the scheduled and manual daily runs (limit up to 100) make them all again, in
  `jobs/order.txt` order. Re-run the claim if it lapses (7 days) before they're done.
- Not here: deleting job files of lessons that got their video another way (they are left; the daily run records
  them as skipped).
- **Workflow shape (security):** three jobs. `ids` holds `LMS_CONTENT_TOKEN`, finds the open sync PR and packs only
  what the sync reads; `sync` runs the renderer's code (`validate-jobs`) with `permissions: {}`, no secrets, plain
  clones and no caches; `publish` holds `RENDERER_TOKEN`, runs no renderer code or git hooks, and copies only job
  files and `jobs/order.txt` into a fresh clone. Keys with no keyed lesson under a course (Azure Foundation's
  lessons, the 145 Y-35 copies) are counted in one note per course; they all have their videos.
- **First run (20 Dec):** renderer #42 queued Linux: Zero to Pro (37 English, 37 Hindi, and the Hindi job of the
  shared `core-security.01` next to its job in the DevSecOps folder); 37 lessons claimed; re-runs open no PR.

### Tool logos on the site (TL-01..05, 24 Dec)

Tool and certification logos are `tools.icon_url`: Simple Icons auto-match on create, an admin upload, or
`set_tool_icons` (`backend/app/scripts/data/tool_icons/`: manifest with the source of every file, README with the
terms). To give a tool a logo: put the official file (or a Simple Icons URL) in the manifest and run the script, dry
run first. Official files only (P10-46); where a product has no mark of its own, its parent's or vendor's mark,
noted in the entry. `--missing` lists tools still without one. Report: `docs/testing/tool-logos-audit.md`.

### Tool logos in both themes (UI-01..05, 24 Dec)

Owner, 24 Dec: black logos vanished in the dark theme. Report: `docs/testing/ui-icon-themes.md`.

- **Pipeline:** tool and certification logos are `tools.icon_url` (Simple Icons CDN from the auto-match, or an
  official file in blob storage). `app/services/icon_tone.py` renders the file once (SVG with `resvg-py`, bitmaps
  with Pillow), composites it on the light card (`#ffffff`) and the dark card (`#131b2e`), measures how much of it
  melts into each (under 1.8:1 contrast and connected to the open page, so fills inside an outline don't count) and stores
  `tools.icon_tone` = `dark` / `light` / `ok` with `tools.icon_tone_url` (the URL it measured). The API serves
  `icon_tone` only while `icon_tone_url == icon_url`, so a changed logo is never shown with an old tone.
- **When it runs:** on admin create/update and on `get_or_create_tools` (inline, at most 3 s), and in
  `_icon_tone_loop` (`app/main.py`, every 10 minutes, 50 logos per pass) for anything else, scripts and SQL
  included. The sweep fetches with no transaction open and writes a tone only if the logo is unchanged. A logo that
  can't be fetched is retried on the next pass; one that can't be decoded is `ok` (left alone).
- **Safety:** fetches are https only, redirects followed by hand (max 3) to public addresses only, 2 MB and 8 s in
  total; SVGs with `image`/`feImage` elements or entity declarations aren't rendered; bitmaps over 4096×4096 aren't
  decoded.
- **Frontend:** `toolIconToneClass` in `components/ui/tool-icon.tsx`: `dark` → `dark:invert dark:hue-rotate-180`,
  `light` → flipped in the light theme; the home rail's always-white tiles flip only `light` logos. All tool
  logos go through `ToolAvatar` or that tile, so a new surface should use `ToolAvatar`. Tuning: `MIN_CONTRAST`
  (1.8), `POOR_ON_DARK` (0.45), `POOR_ON_LIGHT` (0.3), `GOOD_SHARE` and `SELF_CONTAINED_COVERAGE` at the top of
  `icon_tone.py`; changing them
  needs `UPDATE tools SET icon_tone_url = NULL` so the sweep re-measures.

### Product logos in lesson videos (P10-45, 23 Dec)

Owner, 22 Dec: "use actual icons of the products … Don't draw product logo." The renderer
(`wm-course-renderer`, PR #86) has a logo library and matches product names in scene plans automatically.
Report: `docs/testing/p10-45-product-logos.md`.

- **Library:** `assets/logos/<key>.svg` (430 files), `assets/logos/index.json` (key, name, aliases, source URL and
  file, kind; `misses` lists products with no official file) and `assets/logos/LICENSES.md` (sources and terms).
  Sources: AWS Architecture Icons, Azure Public Service Icons, Google Cloud icons, CNCF artwork, Simple Icons (CC0),
  devicon (MIT). Files are copied unmodified. To add a product: add a line to `tools/logos/spec.py` pointing at an
  official file, download the packages named in `spec.SOURCES`, run `python3 -I tools/logos/build.py <dir>`.
  Never add a drawn, traced or AI-made file.
- **Matching** (`src/logos.js`): aliases as whole words, case-insensitive, longest first; exact case for names that
  are ordinary words; short names shared between clouds (`IAM`, `Cloud Run`, `AKS`) only in that cloud's lessons
  (cloud from the course slug, else the title, else the narration). Logos go on title cards, bullets that start
  with or bold a product, diagram boxes and compare headings; never on quiz, code or recap scenes.
- **Writers:** `"icon": "<key>"` on a scene or the job, `[icon:<key>]` in an item, `"none"` to turn one off; an
  unknown key fails `validate-jobs`. Guide: renderer `docs/script-guide.md` "Product logos"; wm-content's writing
  guide points to it.
- **Existing videos** are not re-rendered for logos on purpose; any video re-rendered after 23 Dec (P10-43 included)
  gets them.

### Lesson, lab and course HTML is cleaned on save (P10-01, 19 Dec)

Lesson bodies, lab instructions and course descriptions are shown as HTML, so every write is cleaned by
SQLAlchemy validators on the models (`Lesson.body_content`, `Lab.description`, `Course.description`) with one nh3
allowlist, `clean_content_html` in `backend/app/core/rich_text.py`: what the editor and the Markdown importer make
(headings, lists, code, tables, links, colour/alignment, pictures with their size, centring and border styles,
`<details>`), plus iframes whose whole `src` is a
YouTube `/embed/<id>` or Vimeo `player.vimeo.com/video/<n>` URL (no `allow` attribute). Course descriptions, which
also show inside catalog cards, use the narrower `clean_rich_html` (no pictures or embeds). Scripts, event handlers, other styles, `javascript:` links and other embeds are removed. Routes,
importers and scripts are all covered because the model does it; a bulk `update(...)` statement skips validators,
so don't write these columns that way. Rows saved before 19 Dec, and after any database restore (a restore
skips the validators): run `clean_content_html` (dry run, then `--apply`). Plain-text views use `stripHtml` in `frontend/src/lib/seo.tsx`, which decodes `&amp;` and friends.

### Free previews (FP-01, 23 Dec)

- Owner rule: **lesson 1 and lab 1 of every course are free previews** (`Lesson.is_preview`, `Lab.is_preview`).
  One implementation: `backend/app/services/free_previews.py` (`first_items`, `ensure_free_previews`,
  `ensure_free_previews_for`). Lesson 1 = sections by `order`, then `SectionLesson.order`; lab 1 = the attachment's
  section position, then `CourseLabAttachment.order`, labs without a section last. Flags are only switched on.
- Called by: `import_course_outline.import_outline` after every import (so the content library API and wm-content
  merges set it; the stat is "free previews set"), `set_course_price_and_publish` for every listed course, and the
  `set_free_previews` admin script (all Published and Coming-soon courses, or named slugs).
- Access (`core/access.py`): the preview carve-out in `authorize_lesson_access` / `authorize_lab_access` applies only
  when a **Published** course links the lesson or lab, so Coming-soon previews stay closed even by id (the catalog
  detail already hid them). Preview quizzes (`catalog._authorize_quiz_access`) follow the same rule, except a quiz in no
  course at all, which stays open. Importer runs log a note when the preview row is shared with other courses.
- The flag is on the shared row: a shared lesson that is lesson 1 somewhere is a preview in every course using it.
- Paid-course wording: `remove_free_wording` (dry run; `--site` for the welcome and launch emails and the
  new-course push) removes claims that a course is free. The email footer, the push default, the push opt-in,
  the Notify-me box, the mock-test "Courses that prepare you" cards, the PWA manifest and the LinkedIn share text no
  longer call courses free.

### Content library import (P10-11, 19 Dec)

The private repo `webmagicinformatica/wm-content` loads courses into the site through an API, so course content
is no longer baked into the backend image (the copies in wm-lms were removed on 19 Dec; the command-line importer
takes a bundle file).

- **Token.** Its own machine token, scope `content`, in the `service_tokens` table (migration `f6b2d8a4c1e7`;
  model `app/models/service_token.py`, logic `app/services/service_tokens.py`). One token per scope; only the
  sha256 and the last 4 characters are kept; tokens start `wmc_`. Admin → Settings → Integrations → **Content
  import** (`/admin/integrations`) makes, replaces and revokes it and shows created / by / last used. Admin API
  (admin role): `GET /api/admin/service-tokens`, `POST /api/admin/service-tokens/content` (returns `token` once),
  `DELETE /api/admin/service-tokens/content`. It lives in `wm-content`'s Actions secrets as
  **`LMS_CONTENT_TOKEN`**. It is deliberately **not** the video pipeline token, which sits in the public
  renderer repo's secrets: that token gets 401 on every content route (and the content token gets 401 on the
  pipeline). The table is built so the pipeline token can move here later as its own scope (it still lives on
  the course-studio settings row, which P10-30 retires).
- **Endpoints** (`app/api/routes/content_library.py`), header `X-Content-Token`, 401 `Bad content token` when
  missing, wrong or revoked (checked on every request, so a revoke works at once); `last_used_at` is updated on
  every accepted call. Rate limits: 600 calls an hour per IP for the router (before the token check), 120 imports.
  - `POST /api/content-library/courses/{slug}/import`, body `{bundle, dry_run=true, replace=false,
    clear_progress=false}`: the same importer as `import_course_outline` (`import_outline`, same matching by key,
    same `--replace` backup to Blob and refusals), with one extra rule (owner 19 Dec, "safe auto-update"): a new or
    **Coming soon** course may be changed in any way; a **Published** one only updated in place (`replace` is
    refused, so nothing is removed and learner records stay; surplus quiz questions are kept, and a quiz that
    learners have attempted keeps its questions unless only the explanations change, since questions are matched
    by position and a changed one would regrade a learner mid-quiz: change those by hand; `write_questions`); a **Draft or Archived** one gets 409 and is left as it is (the importer would turn it Coming soon).
    **Azure Foundation** (`azure-foundation`) takes a different bundle: `{"page.json", "labs.json",
    "quizzes.json"}` exactly as wm-content's `build-azure` makes them, checked by
    `update_azure_foundation.check` (422 on problems) and applied by `update_azure(delete_missing=False,
    media=False, library_only=True)`: page copy, tools, labs (by key, then title) and quizzes are added and updated;
    labs missing from the files stay (after the listed labs, before the quiz); which labs are free previews isn't
    changed; icons and the cover aren't touched; `replace` is a 409; page copy must be complete (no empty text,
    lists or tools: 422). Both paths share the advisory lock `import_course_outline:<slug>`. Wrong
    types in the bundle are a 422 before anything runs. Dry run is the default and changes nothing (a failing dry
    run isn't written to the error log either). 200 `{ok, dry_run,
    created, stats, log, mapping: {lesson key: lesson_id}}`; 422 `{detail: {message, problems: [...]}}` when
    `check_bundle` fails (including a bundle slug that isn't the path slug, or `clear_progress` without
    `replace`); 409 `{detail: {message, log}}` when the importer refuses (published course with `replace`,
    learner records on what `replace` would remove, a draft or archived course); 500 `{detail: {message, log}}` on any other failure (one
    transaction: nothing changed; the error is in /admin/errors). Imports of a course run one at a time (a Postgres
    advisory lock, shared with the admin script). Cloudflare answers 524 after 100 s while a long real import goes
    on and commits: the caller must re-check (`/ids`), not assume nothing happened. A dry run's `mapping` holds ids
    that were rolled back: never store it.
  - `GET /api/content-library/courses/{slug}/ids` → `{slug, status, lessons: {key: lesson_id}, labs: {key: lab_id},
    videos: {key: {video, pipeline, hi, claimed}}, lab_videos: {lab key: {video, pipeline, hi}}}` (keyed rows linked
    to that course; lab keys in their global form `<slug>.lab-<key>`) for the renderer sync (P10-13, section "Renderer
    sync" above; `lab_videos` since LV-04, for lab walkthrough jobs). 404 for an unknown course.
  - `GET /api/content-library/courses` → `[{slug, title, status, sections, lessons, keyed_lessons, labs}]` for
    courses that have at least one keyed lesson.
- **How wm-content calls it**: its workflow builds the bundle from `courses/<slug>.yaml`, posts it with
  `dry_run: true`, shows the log, then posts again with `dry_run: false` (on merge or a manual run), e.g.
  `curl -fsS -H "X-Content-Token: $LMS_CONTENT_TOKEN" -H 'Content-Type: application/json'
  --data @bundle.json https://api.webmagicinformatica.com/api/content-library/courses/<slug>/import`.
- Tests: `backend/tests/test_content_library_db.py`; report `docs/testing/p10-11-content-import.md`. Shared
  lessons (P10-12): `backend/tests/test_shared_lessons_db.py`; report `docs/testing/p10-12-shared-lessons.md`.
- **Body size** (P10-07): Caddy caps request bodies on `api.*` at 10 MB, and at 25 MB for `/api/content-library/*`
  (course bundles are about 1 MB); bigger bodies get 413 before the backend reads them. Uploads go to Blob through
  signed links, so they aren't affected.

### Courses written with the Claude API (P9-21, 13 Dec; moved to wm-content 19 Dec)

**Course content and the course generator live in the private repo `webmagicinformatica/wm-content`** (P10-10,
P10-11): outlines, lessons (`lessons/<key>/`: notes, English and Hindi video scripts, meta), labs, quizzes, the
generator `tools/curriculum`, its tests and the "Import to the site" workflow. Its README is the guide. wm-lms keeps
no course content: `curriculum/`, `tools/`, `curriculum.yml`, `backend/app/scripts/data/outlines/` and
`data/azure_foundation/` were removed (P10-11), so a content change never rebuilds or redeploys the site.

- **Loading:** a merge in wm-content imports every course through `/api/content-library` ("Content library import"
  above): dry run on PRs, import on merge, manual runs. New courses arrive as Coming soon; published ones are only
  added to and edited (owner, 19 Dec). **Replace** (wm-content #6, CB1-07) is a manual run only: the workflow's
  `replace` input (and `clear_progress`, which needs it), one Coming-soon course per run, never `all`; dry run it
  first, since the summary lists what would be removed and any learner records that block it, and a refused
  replace fails the run. `clear_progress` deletes learner lesson progress, bookmarks and community posts on removed lessons and quiz
  attempts on removed quizzes (after a backup, saved in it; quiz attempts since 23 Dec, CB27; community posts since
  24 Dec, CB39: each post with its replies, upvotes, reports and tag links): ask the owner. First
  used for Linux: Zero to Pro on 19 Dec (6 old sections, 25 placeholder lessons and 1 quiz removed; backup
  `course-backups/linux-for-beginners-20261219T220233Z-….json`).
- **Rebuilding an old Published course in place** (OC3, owner 24 Dec: the 5 old YouTube courses): the import body
  (and the importer's `--rebuild-published`) takes `rebuild_published: true`, only with `replace` (422/`BundleError`
  without). The replace then runs on a **Published** course, and lessons and labs whose only video is a YouTube link
  (`content_keys.youtube_only_lessons`/`youtube_only_labs`: a YouTube `video_url`, no other-language track, no
  pipeline row with a Blob upload or an attach time) are deleted after the Blob backup, which adds
  `youtube_lessons`, `youtube_labs`, `video_pipeline_lessons` and `video_pipeline_labs` (the YouTube ids the
  P8-27 claims kept); those claims go with their lessons. Lessons with any other video are still only unlinked; a
  lesson or lab still linked from another course stays. Status, price and enrolments are not touched. Use with
  `clear_progress` (backed up) and a dry run first. Without the flag every guard is unchanged (wm-content's import
  workflow passes it from its `rebuild_published` input).
- **The importer** (`app/scripts/import_course_outline.py`, `import_outline`) is what the API runs:
  - Creates the course as **COMING_SOON**; a PUBLISHED one keeps its status. Page copy, tools, sections, lessons
    (notes as HTML, or an outline summary until written), labs and the section quiz (once its 10 questions exist).
    Order in a section: lessons, labs, quiz.
  - Lessons and labs are matched by stable **key** first (P10-02: `lessons.key` = library key such as
    `core-git.01`, `labs.key` = `<slug>.lab-<key>`), then by title (a title match is given the key). Sections and
    quizzes by title, questions by position; ids stay, so progress and videos stay.
  - **One lesson, many courses** (P10-12, owner 19 Dec): a lesson key is one `Lesson` row, linked (`SectionLesson`)
    from every course whose bundle lists it: one video, one Hindi track, one fix. A key another course's lesson
    holds is linked, not copied (stat `lessons shared with another course (by key)`). Keyless copies made before
    this (same section and title, no key) are merged first by `merge_copies`: the row with a video is kept (the
    keyed one when neither has; if only the copy has one, the copy takes the key and every link to the keyed row
    moves to it, with its resources); both with a video → both kept, warning; the row that would go has learner
    records (`learner_refs`: progress, bookmarks, notes, ratings, community posts, pipeline rows, tracks), the copy
    is also linked from another course, or the two differ in free preview → not merged, note; on a Published course through the content library the copy is relinked only when it has no
    video and no learner records and is kept unlinked, and through the API no row a Published course links is
    deleted. Rows are row-locked before the checks; all outline imports also share one advisory lock
    (`import_course_outline:shared-lessons`) because a merge moves other courses' links. Dry runs report the merge
    stats (`lesson copies merged ...`, `merged rows removed`, `merged rows kept unlinked (published course)`,
    `lesson copies not merged (...)`) and change nothing. Labs are per course (`<slug>.lab-...`), so not shared.
  - **Editing:** a keyed lesson is the library's, the same in every bundle, so any course's bundle updates it
    (notes only when it has a video). Lessons linked by `reuse_from`, and keyless lessons another course also uses,
    are never edited from here (and such a lesson isn't given a key: `shared lessons left without a key`); shared
    labs aren't either. A shared lesson's length is its library `meta.json` minutes (wm-content ignores per-course
    overrides and its validator warns about them).
  - **A lesson or lab with a video is never deleted** (`app/services/content_keys.py`).
  - `replace` (Coming-soon courses only) removes what isn't in the bundle after a JSON backup to Blob
    `course-backups/`, and refuses when learner records point at it.
  - By hand (rare): `python -m app.scripts.import_course_outline <slug> --bundle=PATH [--dry-run] [--replace]`
    with a file built in wm-content (`python3 -m tools.curriculum build-bundle <slug>`). It's not in the
    "Run a course setup script" list any more: the files aren't in this repo.
- **Writing a course with the Claude API** (P10-09, CB2, 22 Dec): wm-content Actions → **Curriculum** (`.github/workflows/curriculum.yml`),
  inputs `course`, `stage` (`content`/`outline`/`check`), `mode` (`dry-run` first: it prints the calls and the cost;
  then `write`), `batch` (Batch API, half price), `only`, `force`. The key is only the wm-content Actions secret
  `ANTHROPIC_API_KEY`, set only in write mode. A write run commits to `curriculum/<slug>` and opens a PR (or adds to
  an open one); the import dry run on that PR shows what the site gets. An exam course can carry the official guide,
  transcribed, in `generator/inputs/exam-guides/<slug>.md`: the writer sees it in its cached context. A hand-planned
  outline lives in `generator/inputs/outlines/<slug>.py`. Then: independent review → fix → merge (import) → the
  renderer sync PR → merge it → claim the lessons (`claim_video_lessons <slug>`). First used for Google Cloud
  Professional Agentic Architect: 73 items, US$11.52 (report `docs/testing/cb2-gcp-agentic-architect.md`).
  Stage **`mock`** writes a certification's mock-test pack (wm-lms format) from a hand-written spec
  `generator/inputs/mock-tests/<course-slug>.json`: live calls per section and exam, each finished part saved under
  `mock-tests/parts/` (a re-run never pays for it twice), checks, link checks, `mock-tests/<cert-slug>.json`. Copy
  it to `backend/app/scripts/data/mock_tests/` after an independent review and run `import_mock_tests`.
- **Writing a course without the API** (CB7, 23 Dec; owner: "use Claude Code usage"): run the generator's free dry
  run (`content <slug> --dry-run --batch`, and `mock --dry-run`) for the prompts in `courses/<slug>/_dry-run/`, write each
  answer in a Claude Code session in the prompt's JSON or Markdown format to `courses/<slug>/_answers/` (git-ignored:
  `lesson_<key>.json`, `quiz_NN.json`, `lab_NN-K.md`), then `python3 tools/ingest_answers.py <slug> [items] [--force]`
  runs the same checks and save path as the content stage, with no API client (`--check-only` to check; `--mock` saves
  the mock parts and, once all exist, assembles the pack and its report). First used for Prometheus PCA (wm-content #31).
- **Azure Foundation** goes through the same API with its `build-azure` files (`update_azure_foundation.update_azure`).
  The by-hand script takes a folder: `python -m app.scripts.update_azure_foundation <folder>`.
- **Cover (CI, 23 Dec): make the cover with render.js and run set_course_images before publishing.** Add one
  `COURSES` entry to `docs/design/course-images/render.js` (centre: the main product's mark; 6 tiles: the tools the
  course teaches, Simple Icons marks in `icons/` or the generic glyphs in the file, never a hand-drawn logo), run
  `node render.js <slug>` from that folder (writes `backend/app/scripts/data/course_images/<slug>.jpg`, 1280x720),
  look at it, merge, then run `set_course_images <slug>` (skips a course that already has a cover unless
  `--replace`). The share image `/courses/<slug>/opengraph-image` uses the cover. `set_course_images --missing` lists
  courses still without one. AWS service marks come from Simple Icons 13 (later releases dropped them); Microsoft
  marks aren't in Simple Icons, so Azure covers use the generic glyphs.
- **Videos:** the renderer sync from wm-content (P10-13) replaces `assign-ids`.
- **Tests:** `backend/tests/test_import_course_outline_db.py`, `test_import_course_outline_bundle.py`,
  `test_content_library_db.py`, `test_content_keys_db.py`, `test_shared_lessons_db.py`; the generator's tests run
  in wm-content's CI.

## 6. Admin scripts (no admin login needed)

**Actions → Run a course setup script → Run workflow**, pick the script, fill `args` if it takes any.
Full list and arguments: `docs/admin-scripts.md`. Most useful:

- `grant_premium` (args `dab8106` or `someone@example.com 30`): give a learner Premium without payment.
- `generate_job_assessments`: AI assessments for all published jobs.
- `import_mock_tests`: load question banks from `backend/app/scripts/data/mock_tests/`.
- `clear_error_logs` (args `--before 2026-11-30`, then add `--apply`): delete Error log rows from before a day
  (India time); dry run first. Use it for the 29 Nov reminder-burst rows once the P2-29 resend is done.
- `merge_certification` (args `old-slug main-slug [--skip-cert] --apply`): fold a duplicate certification page into
  the one with the mock pack (steps, track followers, tags, badge if none, empty fields; old page to Draft; refuses an
  unpublished main page); add the old slug to `RETIRED_CERTIFICATIONS` in `frontend/next.config.ts` (AUD-06).

To add a script: put it in `backend/app/scripts/`, add its name to the `options` list **and** the `case` line in
`.github/workflows/run-course-script.yml`, document it in `docs/admin-scripts.md`.

### Email sending limit (P6-15)

Azure Communication Services caps emails **per hour for the whole subscription** (30 Nov: a 429
`PerSubscriptionPerHourLimitExceeded` after roughly 120 sends in an hour). While the cap is used up, *every* email fails,
password resets and receipts included. So come-back reminders (`run_inactivity_reminders`) go out in hourly batches from
04:00 to 15:59 UTC, at most `BULK_EMAILS_PER_HOUR` (env, default 40) per hour; anyone left over stays due and goes in the
next batch. `resend_failed_reminders` only re-queues failed reminders for those batches. Never send bulk email in a loop
from a script. After Azure raises the quota (owner item Y-16), raise `BULK_EMAILS_PER_HOUR` in the server `.env`.

### Azure email settings (P2-34)

- **Where settings come from**: `azure_email.resolve_config(db)`: the single `acs_email_settings` row if
  `is_enabled` and complete (endpoint, sender, and in access-key mode a key that decrypts) → the
  `ACS_EMAIL_ENDPOINT`/`ACS_EMAIL_SENDER` env vars (always managed identity) → none (Gmail, then SMTP).
  An admin row that is incomplete never breaks mail: sending falls back to the env settings.
- **Managed identity** (recommended): token from IMDS for `https://communication.azure.com`; request shape
  unchanged from before P2-34. Only works on the Azure VM.
- **Access key**: Key 1/2 from the Azure portal, stored Fernet-encrypted (`core/crypto.py`), write-only (API
  returns only `key_hint`, the last 4 non-`=` characters). Every request (send + status poll) is signed with ACS
  HMAC-SHA256: string-to-sign `VERB\npath_and_query\n<x-ms-date>;<host>;<x-ms-content-sha256>`, key =
  base64-decoded access key, header `Authorization: HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=…`.
  The body is sent as the exact bytes that were hashed. Saving in managed-identity mode deletes a saved key.
  A blank key in `PUT`/`test` reuses the saved key only when the saved row is in access-key mode with the
  same endpoint; otherwise 422 "Paste the access key for this resource" (keys are per resource). The
  key is Fernet-derived from `JWT_SECRET_KEY`, so rotating that secret makes the row incomplete: mail
  falls back and the admin card shows a warning (API field `complete`).
- **Status poll**: 401/403 on the signed GET raises "Azure refused the status check"; any other non-200 or
  unreadable JSON stops polling and counts as accepted (the 202 already happened).
- **One row**: column `singleton` (always TRUE, unique + check constraint); `PUT` creates it with
  `INSERT … ON CONFLICT DO NOTHING` and then locks it (`SELECT … FOR UPDATE`), so concurrent first saves
  can't create two rows.
- **Unverified saves**: the server saves without a test (spec unchanged); the form asks to confirm when the
  values haven't passed a Test, and the card then offers "Send a test now".
- **Admin API** (admin only, `routes/admin_acs.py`): `GET /api/admin/mail/acs` (source `admin`|`server`|`none`,
  active, admin row with key hint, server values), `PUT` (save + switch on), `POST /test` (sends a test with the
  form's unsaved values; blank key = saved key; logged as `acs_test`), `POST /disable` ("Use server
  settings"). These routes validate the JSON themselves so a 422 never echoes the pasted key.
  `GET /api/admin/mail/provider` now also returns `source`.
- **Validation**: endpoint must be `https://<name>.<…>.communication.azure.com` (no path, port, query or
  credentials; normalised to `https://host`); sender must be an email. The status poll only follows an
  `operation-location` on the same host.
- **Switching endpoint**: Admin → Email sending → Edit settings → new endpoint/sender (and key, if using a
  key on another resource) → Test → Save. To go back to the env settings: "Use server settings". With
  managed identity on a new resource, give the VM's identity the "Communication and Email Service Owner"
  role on it first.
- **Check**: `cd backend && PYTHONPATH=. .venv/bin/python scripts/verify_acs_signing.py` (offline: signer vs
  an openssl-derived vector, access-key and managed-identity request shapes, endpoint validation, key never
  in repr/errors, status-poll handling, key hint).

## 7. Azure (owner's "Visual Studio 1" subscription, MSDN offer, spending limit ON)

**This subscription also runs the live site** (resource groups `webmagic-prod`, `webmagic`, `shared-hosting`).
If the credit runs out, Azure stops everything, including the website.

**Lab recordings also run here** (owner's choice, 19 Dec): only resource groups named `rg-azlab*` may be created
or deleted by the lab VM, and each is deleted once no later lab needs it. Keep an eye on the budget alerts while
labs are being recorded.

| Resource | Details |
|---|---|
| Azure OpenAI | resource `webmagic-ai`, group `wm-lms-ai`, South India; endpoint `https://webmagic-ai.openai.azure.com/`; deployment `gpt-4.1-mini` (Global Standard, pay per token, no idle cost, 50K tokens/min). Key is only in the site (Admin → AI Models, encrypted) and the Azure portal.. **Second deployment `gpt-5-5`** (13 Dec, for the AI course studio, Phase 8): model `gpt-5.5` v2026-04-24, Global Standard, 100K tokens/min, 100 requests/min, content filter DefaultV2, sold direct by Azure (paid by the credit). Price per 1M tokens: $5 in, $0.50 cached in, $30 out. Responses API at `https://webmagic-ai.openai.azure.com/`. |
| Budgets | `monthly-subscription-budget` **₹11,000**/month (whole subscription) and `monthly-ai-budget` **₹5,500**/month (`wm-lms-ai`), both changed 13 Dec; reset on the 1st of the calendar month (Azure doesn't offer billing-month reset here); alerts at actual 50/80/(90)/100% and forecast 100% to dab8106@gmail.com; no action groups (nothing is stopped automatically) |
| Credit | Monthly Visual Studio credit about ₹12,460; billing period runs from the 10th (e.g. 10 Dec – 9 Jan). Claude models in Foundry are **not** payable by the credit ("Usage will be billed to the credit card"), so they're not used |
| Spend | ~₹4,317 for 1–29 Nov (~₹150/day) before AI usage; 10–13 Dec: ₹300.85 (webmagic-prod ₹229.95, shared-hosting ₹56.42, webmagic ₹14.48), forecast ₹4,478 for the billing month |

Claude accessed Azure only through device-code sign-ins by the owner and signed out after each task.

## 8. Open items (also in TRACKER.md)

- **Done:** test user `dab8106` has Premium Career until 29 Nov 2027.
- **Next, in order:**
  1. ~~Jobs from company career pages~~ shipped (see TRACKER).
  2. ~~ATS check + AI cover letter~~, ~~application tracker + weekly alerts~~, ~~AI mock interview~~ shipped (see TRACKER).
  3. Web search for jobs beyond the company list (Azure "Grounding with Bing").
- **Needs the owner:** confirm the monthly Visual Studio credit (to tune the ₹8,000 budget); decide on the 4 sample
  jobs (Acme Corp, CloudNine Systems, PixelForge, NeuralWorks AI); optionally switch on the AI course assistant;
  turn Premium on when ready to sell; for monthly auto-pay, enable Razorpay Subscriptions + UPI AutoPay and add the
  subscription webhook events (section "Premium monthly auto-pay"). The site shows no ads (owner, 24 Dec, SR-03): AdSense was removed.
- **Security:** the website admin password was shared in chat; it must be changed (and 2-step sign-in turned on for
  the Microsoft/Azure account if it uses the same password).
- **Security (Dec):** these were also pasted in chat and must be revoked or changed: an Anthropic `sk-ant-usr-…` key
  (revoke in the Anthropic console), an Azure Foundry key (regenerate Key 1), and the lab VM's SSH password (change
  with `passwd`; prefer SSH keys).

## 8b. Docs map

| File | What |
|---|---|
| `docs/BLUEPRINT.md` | Plan, roadmap by phase, decisions agreed, how we work |
| `docs/TRACKER.md` | Every work item (ID, status, owner) and what's waiting on the owner |
| `docs/azure-lab-recording-handover.md` | Recording the Azure Foundation labs on the lab VM (P9-31) |
| `docs/CHANGELOG.md` | What shipped, by date, with PRs |
| `docs/guides/learner-guide.md`, `docs/guides/admin-guide.md` | User guides |
| `docs/testing/` | Test reports per phase; screenshots in `docs/screenshots/` |
| `docs/marketing/whatsapp-status/` | Premium WhatsApp Status video (30 s, 15 s, poster), suggested captions and the source to re-render it (Playwright frames + ffmpeg, Kokoro `am_fenrir` voice); see its README |
| `docs/marketing/ai-builder-flyer/` | AI Builder WhatsApp Status flyer (PNG), caption and the HTML source to re-render it; see its README |
| `webmagicinformatica/wm-marketing` (private repo) | Marketing rules, captions and image sources; CI renders and uploads to the Blob container `marketing` (secret `MARKETING_BLOB_SAS_URL`, tracker MK-xx). New marketing work goes there |

## 9. Known gotchas

- **Razorpay calls (checkout ReadTimeout, 14-23 Dec; RZ-01).** `services/razorpay_client.py`: every call has a
  `(4, 6)` s (connect, read) timeout, and a pooled connection idle over 60 s is dropped before the next call (likely
  cause: cloud NAT forgets idle TCP flows and a request on such a socket hangs to the read timeout). `create_order` retries only
  timeouts and connection errors, up to 3 attempts within ~24 s; before a retry it looks the order up by `receipt`
  (our order / cart checkout id) and reuses it, because Razorpay doesn't refuse a second order with the same
  receipt. Async routes call `create_order_async` (the SDK blocks; inline it froze the worker). When every attempt
  fails it raises `RazorpayUnavailable`: `main.py` answers 503 `{detail: "Payment service is slow, please try
  again.", code: "payment_provider_slow"}`, logs it (source `razorpay`), and the checkout buttons show that text
  (`frontend/src/lib/payment-errors.ts`). The SDK's own retry stays off (it retries POSTs blindly). Read-only check
  for paid-but-not-fulfilled: admin script `payment_reconcile_check`.
- **Whole career paths (CP-xx, 2 Jan 2027).** `services/path_purchase.py`. A path purchase is one `Order` with
  `learning_path_id`, settled by `settle_order` like the rest. Written at checkout: `order_courses` (the courses it
  gives, with each one's share of the payment) and `order_credits` (which earlier orders its discount came from).
  `path_offer` works out price, credit and state (`buy`, `claim` at ₹0, `owned`); `credit_sources` counts an order only
  while the enrolment it gave is active. `grant_path_order` enrols in every course, coming soon included, in one
  commit with the PAID mark, and writes `orders.note` when the payment no longer adds up (paid twice, bought a course
  meanwhile). `undo_order` (`POST /api/admin/orders/{id}/undo`, single course or path) cancels after a refund and
  follows `order_credits`. Checkout, settlement and undo share one advisory lock per learner. Prices live in
  `learning_paths.price`, set by `update_learning_path` or the path's Price tab. Tests: `test_path_purchase_db.py`.
- **Payments settle once, from three places (PAY-01, 24 Dec; owner-approved before merge).** A one-time order
  (course, Premium pass, mock-test pack) becomes PAID through `services/payment_settlement.settle_order`: one
  conditional UPDATE (status CREATED or FAILED only, so CANCELLED never flips), so the browser's verify call, the `payment.captured` webhook and the
  reconcile loop can't fulfil it twice (before, verify + webhook arriving together could grant Premium days twice).
  `reconcile_loop` (started in `main.py`) runs every 10 minutes: orders CREATED/FAILED, 5 minutes to 48 hours old,
  whose Razorpay order has a captured payment of the exact amount are settled (nothing older is ever touched, e.g.
  the 19 Dec payments the owner left alone, RZ-04). Why: every deploy restarts the site and every frontend build
  changes Server Action ids, so a verify call can be lost after the learner has paid. The buy buttons
  (`lib/checkout-resilience.ts`) reload a stale page before checkout and retry verify for about 40 s, then say
  the payment will be confirmed automatically. Read-only check: admin script `payment_health_check`.
- **Error log and alerts (P6-08).** Every unhandled error goes through `services/error_log.py` `record_error`
  (the 500 handler in `main.py`, the background loops, mail, Google sync, Premium notifications). Each row gets a
  `fingerprint`: SHA-1 of exception type + place + top app frame. Place is the matched route template for requests
  (`GET /api/courses/{slug}`, passed as `route=` by the 500 handler; ids are stripped if it's missing) or
  `source · method` for background work (paths and ids left out on purpose, except that for `mail`,
  `google_calendar` and `google_contacts` the label before `:` in the path is added, e.g.
  `mail · trigger · password_reset`, so triggers don't merge into one kind); the top app frame is the innermost
  frame under `backend/app/` as `file:function`, no line number, so a deploy doesn't make known errors look new.
  If no row with the same fingerprint has `alerted_at` in the last 24 hours, it sets `alerted_at` on the new row and
  queues trigger `server_error_alert` to the notify address (`get_notify_email`), under a per-fingerprint Postgres
  advisory lock so a burst sends one email. The alert reuses `record_error`'s own session and is wrapped so it can
  never raise; a failure sending the alert itself is logged (source `mail`, path `server_error_alert: …`) but never
  alerts again (a context flag plus that path check). `alerted_at` is committed before the email is queued, so if
  the alert email can't be sent it shows in Send logs and the Error log and that kind isn't emailed again for a
  day. The default email has no `{{message}}` (driver messages echo bound values such as a learner's email); if an
  admin adds it, `safe_message()` cuts at `: invalid input` / `[parameters:` / `[SQL:` / `DETAIL:` and masks
  emails and long numbers. Switching the trigger off stops the emails; clearing the log also clears the 24-hour
  memory. `DELETE /api/admin/errors?before=YYYY-MM-DD` (and `GET /api/admin/errors/count`) work in India days;
  dates outside 2000-01-01..9998-12-31 are a 422 (year 1 at +05:30 is out of Postgres's range).

- Background emails (`trigger_email`) send at most 4 at a time (`MAX_CONCURRENT_BACKGROUND_EMAILS` in `services/mailer.py`); bulk sends queue rather than exhausting the DB pool (20 + 30 since P6-21; public settings reads are cached in `core/public_cache.py`).

- The job feed uses `httpx2` (bundled with the anthropic SDK), like `ai_providers.py`; plain `httpx` isn't installed.
- Job descriptions imported by the feed are sanitised with `nh3` before storage, because job pages render description HTML directly.

- Cloudflare blocks non-browser requests to the site (error 1010). Use server scripts via Actions instead.
- No ads (SR-03, 24 Dec): AdSense, `ads.txt` and its security-policy hosts were removed; don't add an ad network
  without the owner asking. Still keep inline React `<script>`s out of the root layout's `<head>`: a loader that
  injects its own script before the first one (AdSense did) breaks hydration. The theme script and the Organization
  JSON-LD open `<body>`.
- **Public data cache (P5-08).** Catalog data that's the same for every visitor is fetched with `publicFetch`
  (`lib/public-fetch.ts`): cached in Next's data cache for 5 minutes under the tag `public-data`. Header menu, footer,
  site switches, SEO head scripts, nav catalog, course/path/certification lists, Google reviews, subscription plans,
  course reviews and the course career teaser always use it; course/path/certification detail pages and
  `/api/premium` use `visitorFetch` (cached copy for logged-out visitors, live for signed-in users). Per-user calls
  (enrollment, progress, cart, `/api/auth/me`, mock tests) stay on `apiFetch`, uncached. Any successful `apiFetch`
  write to `/api/admin/*`, `/api/courses*`, `/api/sections*` or `/api/content*` expires the tag
  (`lib/public-cache.ts`), so admin edits show at once; everything else (enrollment counts, new reviews' order) can
  be up to 5 minutes old. When adding a public page, use `publicFetch` only for responses that don't depend on who
  is asking.
- `eslint src` is clean (30 Nov 2026) and PR checks keep it that way.
- Server Actions body limit is 11 MB (`next.config.ts`) for CV and question-bank uploads.
- Premium prices are on the PREMIUM row of `subscription_plan_definitions` (`price` = 30 days, `yearly_price` = 1 year),
  not in Site Features.

## Site switches added 11 Dec (P6-22..24)

`site_features.courses_visible`, `signups_enabled`, `emails_enabled` (migration `c4e8a2d6f0b3`), edited in Admin → Site Features.
- Courses hidden: catalog/path/certification/career list endpoints use `require_feature("courses")`; course detail
  (`/api/catalog/courses/{slug}`) needs `has_course_access`; free previews need access (`core/access.courses_hidden`);
  `/orders` (course) and cart add/checkout call `services/site_features.ensure_enrolment_open`; nav catalog, category
  counts, featured courses and sitemap return no course items. Frontend: `requireCoursesVisible()` on catalog pages,
  `CoursesPausedHome` on `/`, menu links dropped via `hiddenPathPrefixes`.
- Sign-ups off: `/api/auth/register` and first-time Google sign-in return 403; `/signup` layout shows a closed notice.
- Emails off: `mailer.emails_switched_off` checked in `send_email` (admin tests pass `admin_test=True`) and in every
  triggered email. The PUT accepts these three as optional, so older callers can't reset them.
- P6-26: the same switch closes the whole store: `requireStoreOpenOrMember()` (frontend) on /mock-tests, /mock-tests/[slug],
  /premium, /jobs/locked, /jobs/[slug]; `ensure_store_open_or_member` (backend) on Premium order/auto-pay and mock-pack
  orders; header hides Mock tests/Jobs/Premium (admins still see them); footer highlights empty; sitemap drops mock tests.

