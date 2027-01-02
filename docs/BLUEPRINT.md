# WebMagic LMS: blueprint

The plan everything is built from. Each phase gets an **"Improved before building"** section before work
starts; the version number goes up each time the plan changes. Work items and their status live in
[`TRACKER.md`](TRACKER.md); what shipped lives in [`CHANGELOG.md`](CHANGELOG.md).

**Version 110** · 2 Jan 2027

## 1. What we're building

webmagicinformatica.com: self-paced Cloud, DevOps and AI courses (free), and **Premium Career** (₹399 / 30 days, ₹1,999 / year): everything that turns a learner into a hire —
jobs matched to their skills, readiness checks, CV builder and ATS check, cover letters, application
tracker with weekly job alerts, mock interviews, the AI course assistant and **every certification mock
test** (Premium-only since v9).

**The business goal right now: more learners buy Premium.** Free courses bring people in; Premium has to
be visible, understood and wanted at the moments learners feel its value.

Not in scope unless the owner asks: live classes, classrooms, events, advisors, the old Trial/Standard
monthly plans.

## 2. Roadmap

| Phase | Goal | Status |
|---|---|---|
| 1 | **Career engine**: jobs feed from company career pages with AI review and approval queue; ATS check, cover letter, application tracker, weekly alerts, mock interviews; student area regrouped | Done (PRs #108–#110) |
| 2 | **Premium awareness and conversion**: learners always know their plan, see what Premium adds at the right moments, and meet locked Premium value inside courses and lessons | Next |
| 2e | **Mock tests sell Premium**: mock tests become a Premium feature with a free readiness check, AI tutor and study plan, placed where learners think about certification; seven new packs | Next |
| 3 | **Admin clarity**: one Premium area instead of old/new subscriptions; one "is Premium" rule; admin menu regrouped so every setting has one home | Planned |
| 4 | **Onboarding and Career home**: Premium onboarding collects everything the career tools need; members land on a Career home | Done |
| 5 | **Trust and growth fixes** from [`growth-plan.md`](growth-plan.md): homepage honesty (one learner count, verified logos/reviews), instructor profile, empty paths hidden, WhatsApp share, old-URL redirects, page caching | Planned |
| 6 | **Protect, measure, grow**: PR checks before merge, conversion funnel, prep courses for every mock test, search traffic, admin security, error alerts, polish | Building |
| – | Web search for jobs beyond the company list (Azure "Grounding with Bing") | Parked: needs owner's Azure setup |

### Phase 2 plan · improved before building (v3)

Everything in Phase 2 appears only while **Premium is switched on** (Admin → Plan & prices → "Sell this
plan on the site"); with it off the site looks exactly as today. Premium status comes from one place on
the frontend: `GET /api/premium` (`active`, `active_until`, `enabled`, prices). One shared
`UpgradeNudge` component carries every prompt so wording, look and tracking stay consistent; at most one
prompt per page.

**2a Plan visibility (P2-03, P2-04)**
- Header (signed-in learners): a small pill next to the profile button: **Free** (links to `/premium`) or
  **Premium** (gold). Profile menu gets a plan row ("Free plan" + **Upgrade to Premium** button, or
  "Premium · until 29 Nov 2027") above Dashboard; plus **My Learning** and **Profile** links.
- Site menu: **Go Premium** link for signed-in free learners (and logged-out visitors), styled as a
  subtle accent link, not a second primary button.
- Student sidebar name card: free learners see "Free plan · Upgrade" instead of "View profile".
- Dashboard (`/student`): a dismissible banner for free learners: "You're on the free plan" + the three
  perks most relevant to them (jobs matched to your skills with count, CV check, mock interviews) + price
  and **Get Premium**. Dismissal remembered for 7 days (localStorage, guarded).

**2b Locked AI assistant (P2-05)**
- Backend: `GET /api/courses/{id}/assistant` returns `{available: false, locked: true}` (not 402) for
  free learners when the assistant is on, so the page can tell "locked" from "off".
- Lesson page: free learners get an **Ask AI 🔒** tab: one realistic sample question and answer about
  *this* course (static, no AI call), what the assistant does, and **Unlock with Premium**. Premium
  learners keep the real assistant. Needs the assistant switch on (new owner item).

**2c Jobs and CV inside learning (P2-06, P2-07)**
- Backend: public `GET /api/catalog/courses/{slug}/career` → skills the course teaches, number of open
  jobs using them, and up to 3 job titles/companies (titles are public on the Jobs page teaser anyway).
- Course page: **Skills you'll earn** (chips) and **Jobs this course prepares you for** (count + 3 job
  cards; free/logged-out learners see the cards blurred with "See these jobs and your match with
  Premium").
- Lesson **Careers** tab gains **Add this course's skills to my CV**: Premium → adds the course's skills
  to the CV builder's skill list and profile skills, and asks the AI for one CV bullet/summary line about
  what was learned (shown for the learner to accept); free → upgrade prompt.
  Backend: `POST /api/cv/add-course-skills {course_id}`.

**2d Upgrade moments (P2-08)**
- Mock-test result page: free learners see "Premium includes every mock test + AI explanations".
- Course completion (100%): "Put this on your CV and see the jobs it qualifies you for".
- Job pages are already gated; `/jobs/locked` reuses `UpgradeNudge`.

**Quality (P2-09)**: learner and admin guides, changelog, test report in `docs/testing/phase-2.md`,
screenshots in `docs/screenshots/phase-2/`, independent review before merge.

**Build plan**: three parallel streams in separate worktrees (A: 2a + `UpgradeNudge`; B: 2b + 2d;
C: 2c backend + frontend), each reviewed by a different agent, then integrated, tested and shipped as one
release.

### P2-17 Student dashboard redesign · improved before building (v4)

Today `/student` is ~10 equal-weight cards (resume, 4 stat tiles, in progress, recommendations, live
sessions, milestone, badges, bookmarks, jobs): no clear next step, career value buried at the bottom.
The redesign gives one obvious action, shows progress at a glance, and puts the career payoff (what
Premium sells) in the first screen.

1. **Hero**: greeting + plan state; a large **Continue learning** card (course art, current lesson,
   progress ring, Resume button, the next 2 lessons) beside a **Today** panel (streak with week dots,
   "1 lesson today keeps your streak", lessons this week vs last, points).
2. **Your tracks** (from `GET /api/student/tracks`): the top 2 tracks with progress bars and Continue,
   link to My Learning → Paths & tracks; recommended track when the learner has none.
3. **Career snapshot**: Premium → jobs matched (count + best match), applications by status, latest
   mock interview score, links to each tool; free (Premium on) → the same card with blurred sample
   numbers and one Get Premium button. This card **replaces** the separate free-plan banner, so the page
   keeps one upgrade prompt.
4. **Keep learning**: in-progress courses (compact cards) and Recommended courses side by side.
5. **Rewards strip**: next milestone with progress, latest badges, leaderboard rank, linking to the
   Rewards hub, plus a **Refer a friend** card (owner, 29 Nov: both belong on the dashboard). Bookmarks move to a small "Saved lessons" list. Live sessions only while live training
   is on.
6. Phone: Continue card first, then Today, Career snapshot, tracks, courses, rewards. No horizontal
   scroll; dark and light themes.

### Phase 2c · Upsell and site navigation · improved before building (v6)

- **P2-20 (done)**: the plan shows as small text under the learner's name (red Free / gold Premium); no
  pill. Upgrade to Premium stays in the profile menu. **P2-24/25 (done)**: Rewards and Refer a friend in
  the profile menu; career tools as separate sidebar items; Premium link hidden for members.
- **P2-21 Homepage sells Premium**: a Premium Career section on `/` (for visitors and free learners; members
  see a "your Premium tools" strip instead): the payoff in one line, 4-6 benefit tiles with real product
  visuals (job match score, ATS score, mock interview score, AI tutor), price (30-day / 1-year), Get
  Premium CTA, and a jobs teaser ("N open roles from companies' own career pages this week").
- **P2-22 Site menu**: replace the flat "Learn" dropdown with a mega menu organised by goal:
  *Courses* (by category with counts), *Career tracks* (top tracks), *Certifications & mock tests* (by
  vendor), *Learning paths*; plus top-level **Jobs** (Premium hook) and **Premium** (hidden for members).
  The admin Site Menu keeps working for the other links; the mega menu is fed by catalog data. Phone menu
  gets the same grouping as an accordion.
- **P2-26 Tracks with images**: track cards (Paths & tracks page, dashboard) lead with the track's image
  (or a collage of its course images when it has none) and show course thumbnails in the steps.

### P2-23 Premium notifications · improved before building (v7)

Today nothing is sent when someone buys Premium, and nothing warns them before a pass ends (passes never
renew by themselves). Channels that exist: email via admin-editable **email triggers** (`EmailTrigger`
rows: key, subject, body with {{variables}}, on/off; `trigger_email` queues, max 4 at a time), web push
(`services/notifications.send_push`), the hourly loop in `main.py`, and per-learner switches on `User`
(`notify_reminders_email`, `notify_reminders_push`, ...).

1. **On purchase** (from `fulfill_order` when `order.premium_days`): email `premium_welcome` (receipt line:
   plan, amount, valid until; what's included; three first steps with links: finish setup, upload CV,
   try a mock interview), a push, and a **Getting started** checklist card on the dashboard (setup done,
   CV uploaded, first ATS check, first mock interview, first application tracked) that disappears when
   complete or dismissed. Extending/renewing sends `premium_renewed` instead.
2. **First week** (only if the step isn't done yet): day 1 `premium_nudge_setup`, day 3
   `premium_nudge_cv`, day 7 `premium_nudge_interview`.
3. **Ongoing value**: weekly job alerts (exists); an instant push (or email if no push) when a new job
   matches a member at 80%+; a reminder 7 days after an application is marked Applied with no change
   (`application_followup`); after finishing a course, "add these skills to your CV" (push).
4. **Pass expiry**: `premium_expiring` at 7, 3 and 1 days before the end, `premium_expired` on the day it
   ends and once more 3 days later, each with a renew link; 30-day buyers are shown the 1-year price and
   saving. Stops if they renew.
5. **Rules**: at most one Premium email per learner per day (the most important wins: expiry > welcome >
   value > nudges); no sends 21:00-08:00 India time (queued to the morning); every send recorded so it
   never repeats; learners turn groups on/off in their profile (Premium tips, job alerts, expiry reminders
   expiry reminders included); a "New Premium members"
   line in the daily admin report. All emails are seeded as editable email triggers (Admin → Settings →
   Email triggers) with good default copy.

### P2-34 Azure Communication Services settings in admin · improved before building (v8)

Today ACS is configured only by server environment (`ACS_EMAIL_ENDPOINT`, `ACS_EMAIL_SENDER`) and signs in
with the VM's managed identity (no key). The owner wants to see and change it from admin, like AI Models.

- New single-row `acs_email_settings` table: endpoint, sender address, auth mode (`managed_identity` |
  `access_key`), access key encrypted with the same crypto as AI keys (never returned to the browser; a
  hint like "…f3a9" only), enabled flag, updated by/at.
- Resolution: the admin row when enabled and complete → otherwise the environment variables (today's
  setup keeps working with no action) → Gmail → SMTP. The Email sending page shows which source is in
  use ("Set in admin" / "Set on the server").
- Access-key mode signs requests with ACS's HMAC-SHA256 scheme (x-ms-date, x-ms-content-sha256,
  Authorization: HMAC-SHA256 SignedHeaders=x-ms-date;host;x-ms-content-sha256&Signature=...), for the send
  call and the status poll.
- Admin form on Email sending (top card, like AI Models): endpoint, sender, auth mode, access key (only
  when access-key mode), **Test** (sends a test email with the unsaved values and reports Azure's answer),
  **Save**, and "Use server settings" (turn the admin row off). Validation: https endpoint on
  `*.communication.azure.com`, sender looks like an email.
- Docs: HANDOFF and admin guide explain both modes and how to switch endpoints.

### Phase 2e · Mock tests sell Premium · improved before building (v9)

**Where we are.** One pack is live: AWS SAA-C03 (3 exams, 195 questions with explanations, 130 min each),
sold at ₹499. Premium already unlocks every pack in code, but no page says so, so a buyer can pay ₹499 for
one pack when ₹399 buys it plus everything else. Mock tests are the "get certified" step between learning
and getting hired, and certification is the moment learners are most willing to pay.

**Positioning.** Premium Career = *Learn → Get certified → Get hired*. Mock tests are the middle pillar:
"Every certification mock test, with an AI tutor that explains your mistakes." Message by audience:
course learners ("You finished the AWS course. Are you exam-ready? Free 15-question check"), visitors from
Google ("Free SAA-C03 readiness check"), Premium members ("Your mock tests are included").

- **P2-37 Premium-only.** Pack pages and the catalog show **Included in Premium** with one Get Premium
  button (`/premium?from=mock-<slug>`); the ₹499 buy, referral-credit redeem and pack cart flow are
  removed from the UI. Anyone who already bought a pack keeps it for good (ownership rule unchanged).
  Admin Mock Tests hides price ("Included in Premium"). Premium page, homepage tile, Learn menu and plan
  feature list say "Every certification mock test". Mock tests count toward Premium in the admin Revenue
  copy.
- **P2-38 Free readiness check.** Each pack gets a free 15-question, 20-minute check drawn across the
  exam's domains (from that pack's questions, fixed set so it's fair to compare). Signed-in learners only
  (visitors are asked to sign up first, which captures the lead). Result page: overall readiness, a bar
  per domain, 3 questions reviewed with explanations, the rest locked → "Unlock 3 full exams, every
  explanation and your AI tutor with Premium". Retake once every 7 days. A results email goes out (trigger
  `mock_readiness_result`, editable).
- **P2-39 Premium perks.** On the review screen, **Ask the AI tutor** on any question (why the right
  answer is right, why mine was wrong; uses the existing AI provider; 30 a day per member). After every
  full exam, a **study plan**: weakest domains first, each linked to the matching lessons from our
  courses (lessons matched by the AI once per pack and cached) and the next exam to take. Pack buyers who
  aren't Premium get the static explanations only.
- **P2-40 Placement.** Course pages and the lesson Jobs tab for a course tied to a certification show a
  "Practice for <exam>" card (readiness check / included in Premium); course completion offers the
  readiness check; the student dashboard shows a **Get certified** card with the latest readiness score;
  job pages that ask for a certification we cover link its readiness check; Mock Tests stays in the
  student sidebar and the Learn menu; the Premium page gets a mock test section.
- **P2-41 Search pages.** Each `/mock-tests/<slug>` page is public and indexable: what the exam covers
  (domains and weights), 5 sample questions with answers, FAQ, and course links; Course/FAQ structured data.
- **P2-42 to P2-48 New packs**: AWS Cloud Practitioner (CLF-C02), Azure Fundamentals (AZ-900), Azure
  Administrator (AZ-104), Kubernetes CKA, Kubernetes CKAD, Terraform Associate (004), Azure AI
  Fundamentals (AI-900). Each: 2–3 full exams at the real exam's length and domain weights, written from
  the official exam guide (original questions, labelled practice questions, never real exam content),
  every question checked by a second agent for correctness and explanation quality before import. CKA/CKAD
  are hands-on exams, so their packs use scenario questions (commands, YAML, troubleshooting) and say
  plainly they prepare for, but don't simulate, the live terminal. Imported with `import_mock_tests`;
  published after the check.

### Phase 6 · Protect, measure, grow · improved before building (v11)

Owner: "Do it, skip fifth" (no ₹49 trial / Premium days for now).

- **P6-01 PR checks.** A GitHub Actions workflow on every pull request: frontend `tsc`, eslint (whole `src`), a
  full `next build` with an unreachable `API_URL` (catches the prerender failure that broke #124); backend import,
  `alembic heads` must be one, `alembic upgrade head` → `downgrade -1` → `upgrade head` on a Postgres service,
  pack-file validation, and the backend tests. Merges wait for green.
- **P6-02 Runtime and dependencies.** Frontend image from Node 20 (end of life) to Node 22 LTS; `npm audit fix`
  for the 48 reported issues without breaking changes, critical/high ones resolved or explained in HANDOFF;
  Python base image and pinned packages checked the same way; GitHub Actions moved off deprecated Node 20 actions.
- **P6-03 Conversion funnel.** Admin → Analytics gets a **Premium funnel**: visitors → sign-ups → readiness checks
  → Get Premium clicks → paid passes, for 7/30/90 days, split by the `from=` source tag (home, nav, mock-<slug>,
  lesson, dashboard, expiry email…), with conversion rate per step and per source. Clicks are recorded by a tiny
  first-party beacon on Get Premium links (no third-party tracking, no personal data beyond the signed-in user id).
- **P6-04 Prep courses.** Four self-paced prep courses, each linked to its certification (so Practice cards and
  study plans have lessons): AWS Cloud Practitioner (CLF-C02), Azure Fundamentals (AZ-900), Terraform Associate,
  Kubernetes CKA/CKAD essentials. Written lessons organised by the official exam domains, with a short quiz per
  section and a closing "take the readiness check" lesson; created by idempotent scripts like
  `create_docker_zero_to_pro`, run from GitHub Actions; content checked by a second agent.
- **P6-05 Search traffic.** Public practice-question pages: for each pack and domain, a page with 5–8 questions
  (answers and explanations, taken from questions not used in the readiness set), linking to the readiness check;
  certification landing pages target "<exam> practice test"; sitemap, canonical URLs, FAQ/Quiz structured data.
  Google Search Console verification goes to the owner (meta tag field already in SEO settings).
- **P6-06 YouTube in learning.** Lessons and blog posts can show a related video from the channel (admin picks
  a video URL per lesson/post; lite embed that loads the player only on click).
- **P6-07 Admin security.** Two-step sign-in (authenticator app, TOTP, with backup codes) for admin and instructor
  accounts, enforced for admins after they set it up (a banner until then); email alert to the account when an
  admin signs in from a new device/browser.
- **P6-08 Error alerts and cleanup.** Email the notify address when a new *kind* of server error appears (grouped
  by type and place; at most one email per kind per day); a "clear errors before…" action in Error log; old rows
  from 29 Nov cleared after the P2-29 resend.
- **P6-09 Polish.** Footer links to pages that don't exist hidden (checked against real routes); empty learning
  paths left out of the sitemap; Career home shows a useful match (skills to learn, "verify skills" prompt) instead
  of 0% when a member has no verified skills yet.

### Phase 7 · Premium monthly auto-pay · improved before building (v12)

Owner (30 Nov): "If someone subscribes for a monthly plan, can we create an e-mandate and make it a recurring payment
automatically?" Decision: offer **₹399/month auto-pay (cancel anytime)** as the highlighted choice, and keep the
one-time **30-day** and **1-year** passes for people who don't want a mandate.

- **P7-01 Auto-pay plan.** A Razorpay plan (monthly, the Premium monthly price) is created or reused when the price is
  set; changing the price creates a new plan for new sign-ups only. Admin → Revenue → Premium → Plan & prices shows
  the auto-pay option and its Razorpay plan.
- **P7-02 Checkout.** /premium shows three options: Monthly auto-pay (default, "cancel anytime"), 30-day pass, 1-year
  pass. Auto-pay creates a Razorpay subscription (UPI AutoPay, card or e-mandate) and opens Razorpay Checkout with
  `subscription_id`; the first charge grants 30 days at once (signature verified on return, webhook as backup).
- **P7-03 Renewals by webhook.** `subscription.activated` / `subscription.charged` extend Premium by one cycle (each
  payment once, by payment id); `subscription.halted` / `pending` (failed charges) and `cancelled` / `completed` stop
  renewal while the paid period runs out. Unknown events are ignored. Idempotent and safe to replay.
- **P7-04 Manage and cancel.** My Profile → Premium shows "Renews on <date> · ₹399" with **Cancel auto-pay** (stops
  future charges, keeps access to the end of the paid month) and the payment method. Admin → Premium → Members
  shows auto-pay members and can cancel.
- **P7-05 Emails.** Renewal receipt, payment failed (update your payment method), auto-pay cancelled; the existing
  expiry reminders skip auto-pay members whose renewal is active. Pre-debit notices are sent by Razorpay/NPCI.
- **P7-06 Funnel and reports.** Funnel and daily report count auto-pay starts, renewals and cancellations.
- **Owner items:** Razorpay must have **Subscriptions** (and UPI AutoPay) enabled on the account, and the webhook in
  the Razorpay dashboard must include the subscription events (activated, charged, halted, pending, cancelled,
  completed) pointing at /api/subscriptions/webhook.

### Phase 3 plan · improved before building (v5)

What's wrong today (audit, 29 Nov): Premium lives in three admin places (Members' passes and Plan & prices
under "Premium & Subscriptions", a separate "Premium Members" page, a "Subscription Plans" palette entry);
prepaid passes are counted as "MRR" although they never renew; the code has three different meanings of
"premium" (`has_premium`, `has_premium_access` which is true for everyone while old subscriptions are off,
and `premium_user_ids_subquery` which ignores expiry); most settings pages are reachable from three
places, and names mislead ("Notifications" is push only; "Catalog Settings" holds one value).

**P3-01 One Premium area** (`/admin/premium`, tabs):
- **Members**: one table of everyone with Premium (from the passes), with plan period, start, ends,
  days left, source (paid / granted), onboarding status, and actions: grant, extend (+30 / +365 days),
  cancel. Filters (active / expiring in 7 days / expired), search, CSV export.
- **Plan & prices**: the existing Premium Career card (on/off, 30-day and 1-year price, features).
- **Revenue**: Premium pass sales (not MRR): this month, last month, last 12 months by month, 30-day vs
  1-year mix, active members, expiring in the next 7 days, repeat buyers. Mock-test pack sales stay in
  Orders, linked from here.
- Old URLs redirect (`/admin/subscriptions`, `/admin/subscriptions?tab=plans`, `/admin/subscription-plans`,
  the old Premium Members page). Old Trial/Standard UI shows only while old subscriptions are switched on;
  their data stays untouched.

**P3-02 One "is Premium" rule**: `services/premium.py` is the only place that decides: *an ACTIVE,
unexpired PREMIUM pass, or an admin*. Every check (routes, schemas, admin lists, subqueries, the frontend
`lib/access.ts`) uses it; the old names are removed or made thin wrappers with a comment. Course access
rules (all courses free, old plans while switched on) must behave exactly as before; only the meaning of
"Premium" is unified. Expiry is respected everywhere.

**P3-03 Admin menu regrouped** (sidebar, tabs, command palette, Settings hub):
- **Overview**: Dashboard, Analytics.
- **Learning**: Courses, Mock Tests, Paths & Certifications, Blog, Ratings & Reviews, Certificates &
  Records, Gamification.
- **Learners**: Users, Enrollments, Community, Newsletter, Course Waitlist.
- **Revenue**: Premium, Orders.
- **Careers**: Jobs, Job Feed & Approvals.
- **Settings**: one item opening the Settings hub; the hub has cards: Site & features, AI models,
  Website & SEO (homepage, menu, footer, SEO), Email & notifications (email, triggers, push
  notifications), Integrations, System (backups, error log). Each setting has exactly one home; pages
  keep their own tabs inside a card's area.
- Items for switched-off areas (live training, old subscriptions) are hidden. Labels say what they are
  ("Push notifications", "Courses per page" inside Courses settings). The command palette lists the same
  pages once each.

Build: three parallel streams (P3-01 owns `/admin/premium` and its backend; P3-02 owns the access
rule; P3-03 owns the sidebar, tabs, palette and Settings hub and links Premium to `/admin/premium`), each
reviewed independently, then integrated, tested and shipped together. Admin guide updated.

### Phase 4 plan · improved before building (v10)

- **P4-01 Onboarding** (owner chose all four): Premium onboarding gains current and expected CTC (lakhs
  per year, numbers, optional), a 1–5 self-rating for the skills of the learner's target role (prefilled
  from verified course skills), weak areas (pick from those skills), job-alert preference (weekly email /
  push on new matches / off, writing the same setting P2-23 uses), optional WhatsApp number (E.164,
  stored only; no WhatsApp sending yet, said plainly), education (degree, field, institution) and
  graduation year. Steps stay short (one topic per step, progress bar, Skip on optional steps, resume
  where left). Existing members who finished onboarding see a one-time "Complete your profile" card for
  the new fields. Data feeds: jobs (expected CTC filter where a job lists pay; experience filter from
  graduation year), mock interviews and the study plan (weak areas first), CV builder (education).
  Editable later in Profile → Career.
- **P4-02 Career home** (`/student/career/home`, linked as the first Career item): for Premium members a
  single page with top matched jobs (3), CV score with the next fix, next mock interview suggestion
  (weak area), applications by stage with follow-ups due, latest mock-test readiness. Members land there
  after onboarding and from the Premium welcome email. Free learners hitting it see the existing locked
  Career snapshot preview.

### Phase 5 plan · improved before building (v10)

- **P5-01 One learner count** (owner: keep the claims, make them consistent): a single "Learner count
  shown" admin setting (Website & SEO → Homepage), default **10K+**, used everywhere a learner count
  appears (hero, footer, stats rows, meta text). Same for the rating line.
- **P5-02 Trust items**: alumni logos, "4.8 from 230+ Google reviews" and testimonials are kept, but come
  from one place (the same Homepage settings) so they never disagree; no code-only hardcoded copies.
- **P5-03 Instructor** (owner: brand, no personal name): every course shows a **WebMagic Informatica team**
  profile instead of "Admin": logo, a short bio, YouTube link (configurable in Homepage settings), on the
  course page and lesson sidebar. No personal names anywhere.
- **P5-04 Only show what exists**: hide learning paths with no published courses, footer categories with
  no courses, and the cart icon (no paid catalog items remain once mock tests are Premium-only).
- **P5-05 Homepage meta and mock-ups**: title/description about self-paced courses, mock tests and
  Premium Career (no "Live Online Training"); the hero mock-up and the sample certificate use a real
  published course.
- **P5-06 Old URLs**: 301-redirect old WordPress paths (`/location/...`, and other known old patterns
  seen in the 404 log) to the closest live page (courses or home) in `proxy.ts`.
- **P5-07 WhatsApp share** on course pages and the Notify-me success screen (wa.me link with the
  course title and URL; no tracking scripts).
- **P5-08 Faster public pages**: cache public catalog data (revalidate 5 minutes for course lists,
  certifications, nav catalog; per-user parts stay dynamic). Measure time to first byte before/after.
- **P5-09 Course reviews**: on course completion ask for a 1–5 rating and a short written review (reusing
  lesson ratings/review models where they exist); show that course's approved reviews on its page with
  average; admin moderates in Ratings & Reviews.
- **P5-10 Leftovers**: fix the dev-only hydration warning in the root layout, "Manual Enrollment" heading
  → "Enrollments", remove leftover COMMERCE_TABS.

### Phase 8 · AI course studio · improved before building (v13)

Owner (12 Dec): "as soon as I click New course and give the topic, it should create the lessons, the videos,
the lab guides: everything I've been doing manually or through Claude's chat", using the Azure developer credit
(about ₹12,000 a month) through Azure AI Foundry.

- **Flow (Admin → Courses → New course with AI):** topic (or an existing course) + audience + length →
  outline (modules, lessons, labs) the admin approves or edits → lesson text, quizzes, lab guides and video
  scripts → videos rendered in the background → draft course with a progress page → admin reviews and
  publishes. Nothing publishes itself.
- **Text (Phase 8A)** runs on **GPT-5.5 in Foundry, paid by the Azure credit** (owner, 13 Dec) through Admin → AI Models, with daily and
  monthly spend caps in the LMS (the credit also keeps the website up). Style rules come from the course
  repo's playbook (`dab8106/dabeer-ai-course`: CLAUDE.md, briefs/, docs/explainer-video-playbook.md).
- **Videos (Phase 8B)** use a library of scene templates (title, bullet build, diagram, code walkthrough,
  comparison, quiz pause, recap) filled from a JSON scene plan the model writes, rather than hand-built
  scenes. Narration: **Kokoro `am_fenrir`** (free, CPU, as in AWS Foundation); the voice step is pluggable so
  Azure Speech HD voices can be tried later. Render: headless Chromium frame by frame + ffmpeg.
- **Where it renders:** GitHub Actions in the public repo `webmagicinformatica/wm-course-renderer`
  (engine code only; standard runners are free and unlimited on public repos). The LMS starts a workflow
  per lesson; the runner fetches the lesson with a secret token, uploads the MP4 to Azure Blob and calls
  the LMS back. Logs print progress only. Fallback: Azure Container Apps job on the credit.
- **Publishing:** videos carry **WebMagic Informatica** branding and go to the **dabeer.ai** YouTube channel.
  The LMS uploads from Blob within YouTube's daily limits, sets the lesson video to the YouTube link once
  processed, then deletes the Blob copy. Scripts and scene plans stay in the LMS, so any video can be
  re-rendered for free.
- **Labs (Phase 8C):** approach still to be agreed (see tracker P8-00c). Phase 8A writes lab *guides* only.
- **Improved before building (v14, 13 Dec):** text on `gpt-5-5` (main) + `gpt-4.1-mini` (light), both on the
  credit; a spend stop per billing period (from the 10th) and per day, checked before every AI call, that
  pauses a job rather than failing it; one step per worker tick with state in the database, so a restart or
  deploy never loses work; a review-and-fix pass on every script; videos land in Blob first and play from
  there (read SAS), so lessons work before YouTube is connected; YouTube upload (8B-3) waits for the owner's
  sign-in. Full design: [`course-studio.md`](course-studio.md).

### Phase 8b · AI inside the course editor · improved before building (v15)

Owner (13 Dec): "I was thinking it will get integrated in existing screens rather than a dedicated page", and for
courses that already exist the AI should fill empty lessons, make videos, add sections and improve lessons (all
four picked). So the studio moves into the course editor and the separate studio page goes away.

- **Lesson pane (admin only, studio on):** an **AI** panel on every lesson.
  - **Write with AI** for an empty lesson: script, review, scene plan, reading text, quiz.
  - **Improve** with a note. The AI's version is shown next to the current one, and nothing changes until the
    admin presses **Keep**.
  - **Make video**: a narration script is written from the lesson's own text, the video is rendered, and the
    text is kept. It replaces an existing video only after a warning.
- **Curriculum:**
  - **Fill empty lessons with AI** queues every lesson with no video and almost no text, with a cost estimate
    first.
  - **Add section with AI** takes a short brief and a lesson count. The admin edits the outline in the pane,
    then approves.
  - On any course, published ones included, a new section and its lessons are only created when each lesson
    is written, so learners never see empty lessons.
- **New course:** a **Start with AI** option next to the blank form leads to the outline in the editor flow,
  then the course editor, where each lesson shows its AI progress.
- **Progress:** a banner on the Curriculum tab while AI work is running (items done, spend, Pause), plus a
  badge on each lesson in the tree. Every lesson links to its script, review notes and scene plan.
- **Costs and limits** live in Settings → AI course studio (the same page). The Courses → AI course studio tab
  and the job list go away. Old links redirect.
- **Under the hood:**
  - Each lesson keeps at most one AI item, which is reused for every action on that lesson, so its script and
    video stay together.
  - Actions started in the editor go into one hidden "editor" job per course.
  - Item modes are `create`, `fill`, `video` and `improve`.
  - Context for an existing lesson comes from the course's real curriculum (course, section and neighbouring
    lesson titles).
  - Instructors don't see the AI tools; AI spend stays an admin decision.

Full contract: [`course-studio.md`](course-studio.md) "Course editor integration (8b)".

### Phase 8c · AI for learning paths and certification tracks · improved before building (v15)

Owner (13 Dec): "I need something which creates or edits learning paths and certification paths", with all four
options picked. As in 8b, it lives in the existing editors (Learning → Paths & Certifications), admin only, and
spends from the same studio limits.

- **Build from a goal.** On New learning path or New certification, choose **Start with AI** and enter a goal
  ("DevOps engineer", "AWS SAA-C03").
  - The AI picks existing published or coming-soon courses, puts them in order with stages, and writes the
    description, outcomes, audience, prerequisites and FAQs. For a certification it also fills the exam facts
    and domains.
  - It lists **missing courses** (title and why each is needed).
  - Nothing is saved until the admin reviews the proposal and presses **Create**. The path starts as a draft.
- **Create missing courses.** Each missing course has **Create with AI**, which starts a course studio job
  (topic = that title, audience and level from the path). When the job is approved, the new draft course is
  added to the path at its suggested place.
- **Improve an existing path or certification.**
  - The AI suggests order and stages, rewrites the copy and points out gaps.
  - Suggestions show as a field-by-field comparison with **Keep** / **Discard** for each.
  - Only kept fields are saved.
- **Exam domain map (certifications).**
  - The AI lists the official domains and weights. Facts are given with the source URL the admin can check;
    `facts_checked_on` is set only when the admin confirms.
  - Each domain gets the course or lesson that covers it, matched from real lesson titles and text, with
    uncovered domains flagged.
  - From an uncovered domain, **Add section with AI** (8b) opens on the chosen course.
- **Data:**
  - One `ai_path_proposals` table holds proposals: kind, target id, goal, JSON proposal, status, cost.
  - Calls go through the studio engine (`studio_call`), so limits, the usage log and models are shared.
  - Course matching uses titles, descriptions and section/lesson titles, so the model never invents course ids:
    ids are checked against the database before anything is saved.

### Phase 8d · Video pipeline: Claude writes, GitHub renders, YouTube hosts · improved before building (v16)

Owner (13 Dec): "For all the courses on the website, create the necessary outline and schedule the jobs in GitHub
for rendering and uploading to YouTube … upload to YouTube with titles and content … link back to the website."
Then: "Who told you to use my credit? You do it." So nothing here calls Azure OpenAI. Answers: fill gaps only,
uploads unlisted, outlines approved automatically, the scripts live in the public renderer repository, and 30 a day
(a setting up to 100: "If it's 100 a day, why limit ourselves to 9").

- **What's there (13 Dec):**
  - The 4 published courses already have every video.
  - 24 coming-soon courses have about 1,700 written lessons and no videos.
  - 26 coming-soon courses are empty, including Azure Foundation and Google Cloud Foundation.
- **Facts checked (13 Dec, Google's revision history):**
  - `videos.insert` has its own bucket of 100 uploads a day (1 Jun 2026).
  - Unverified projects are no longer locked to private (2 Nov 2026).
  - Captions cost 400 units from the 10,000-unit pool.
- **Who does what:**
  1. **Writing (a daily scheduled Claude Code session, the owner's Claude plan):**
     - It claims the next lessons from the LMS and writes a narration script and scene plan for each, from the
       lesson's own text, following `docs/script-guide.md` in the renderer repository.
     - It validates each with the renderer, then commits `jobs/<course>/<nnn>-<lesson_id>.json`.
     - Each day it also writes the outline and lesson text for one empty course and imports it.
  2. **Rendering (a daily GitHub Actions run in `wm-course-renderer`, free on a public repository):**
     - It renders up to *N* pending jobs in parallel (Kokoro Fenrir voice, WebMagic Informatica branding).
     - It uploads the MP4 and `.vtt` to Blob storage through write links from the LMS and attaches them, so the
       video shows on the site straight away.
     - With YouTube set up, it uploads the video unlisted with a title, a description that links back to the
       course, tags and captions. It then tells the LMS, which switches the lesson to YouTube and deletes the Blob
       copy.
     - Its progress goes into `state/published.json`.
  3. **The LMS** (`/api/video-pipeline`, its own token, in the `X-Pipeline-Token` header):
     - The admin generates the token in Settings → AI course studio → Video pipeline; only its hash is stored.
     - The token can do only these things: claim lessons that need a video, get upload links, attach a Blob or
       YouTube video to a lesson that has no other video, list empty coming-soon courses, and import an outline
       into an empty one.
     - It can't publish anything, and it can't change a lesson that already has a video.
- **Owner setup:**
  1. Generate the pipeline token, then save it twice: as the GitHub secret `LMS_PIPELINE_TOKEN`, and in the Claude
     credential form (host `api.webmagicinformatica.com`, header `X-Pipeline-Token`).
  2. For YouTube (Y-21): an OAuth client and refresh token, saved as `YT_*` GitHub secrets.

### Phase 8e · Our own video player, no YouTube · improved before building (v17)

Owner (13 Dec): "Let's get rid of YouTube completely … keep the videos on Blob storage, but develop a media player for
the website." This replaces the YouTube half of 8d.

- **Hosting:** every lesson video lives in our Blob container (`lms-files`) and plays through a short-lived signed
  link. The renderer no longer uploads to YouTube (`HAS_YT: 'false'`, renderer PR #4).
- **Cost note:** Blob storage is cheap (about 15 MB per 5-minute lesson), but streaming is billed as outbound data
  from Azure. That is small at today's traffic. If it grows, put Azure Front Door/CDN in front of the container.
- **The site's player** (`components/lesson-viewer/`) replaces the bare `<video controls>` for our own files:
  1. Core: a custom seek bar with buffered range and hover time, play/pause, ±10 s, speed 0.75–2×, volume and
     mute, captions on/off, fullscreen, keyboard shortcuts (space/K, J/L, arrows, F, C, M, `<`/`>`), and resume
     from the last position. Progress is kept per lesson in `localStorage`. When the video ends it fires
     `VIDEO_ENDED_EVENT`.
  2. Chapters: marks on the seek bar plus a chapter menu, read from a WebVTT `chapters` track. The renderer writes
     `<upload>.chapters.vtt` from the job's scenes. The LMS gives it a write link at upload and a read link in
     lesson content (`chapters_url`). With no chapters file the player just shows no chapters.
  3. Phones: tap to show or hide controls, double-tap left or right to skip 10 s, picture-in-picture, and Media
     Session (lock-screen title and controls). Big touch targets, no horizontal scroll.
  4. No download button (`controlsList="nodownload"`, context menu off), and links expire. (An email watermark
     was built, then removed at the owner's request on 13 Dec: "I don't like it.")
  - Polished and consistent with the site: dark glass controls in brand colours, focus rings, `aria` labels,
    `prefers-reduced-motion` respected.
- **The 9 Azure Foundation lessons on YouTube:** as admin, clear their video, release and re-claim them, and drop
  their state entries. The next run re-renders them into Blob, and then the 9 YouTube videos are deleted.
- **Old courses off YouTube:** 4 published courses (Docker 39, Prompting 12, AI Builder 60, AI for Beginners 38)
  and AWS Foundation link to YouTube. Their source files aren't in the renderer.
  - Plan: the owner exports the channel's videos with Google Takeout (one zip download).
  - A GitHub workflow uploads each MP4 to Blob (`courses/<slug>/<lesson>.mp4`) and maps it to its lesson by
    YouTube id.
  - An admin-only API switches each lesson to its Blob file.
  - YouTube-link lessons keep the YouTube player until they are moved.

### P8-27 Old courses off YouTube: re-render from their own source · improved before building (v48, v49)

Owner (23 Dec): "there are certain courses which are on YouTube. I want to get those courses on the website with the
Webmagic branding … find their artifact … in my GitHub and just change the logo and get it re-rendered. Why do you
need to write it again?" This replaces the Takeout plan above for every lesson whose source exists.

- **Sources found (23 Dec)** in the owner's private repo `dab8106/dabeer-ai-course`. Each lesson is a folder with
  `script.json`, HTML/SVG scenes (`_head.html` + `_body.html`) and, for most, its recorded narration:

  | Course on the site | Lessons | Source folders | Narration | Voice |
  |---|---|---|---|---|
  | AI for Beginners | 38 | `ai0.1`…`ai8.3`, `mcp` (branch `main`) | committed | the owner's voice clone |
  | Prompting for Professionals | 12 | `pp1`…`pp12` (`main`) | committed | the owner's voice clone |
  | AI Builder | 60 | `ib0.1`…`ib10.4b`, `cap*` (branch `ccr-5c690a4f-pav8b8`) | committed | Kokoro `am_fenrir` |
  | AWS Foundation | 39 | `aws0.1`…`aws12.3` (same branch) | committed | Kokoro `am_fenrir` |
  | Docker: Zero to Pro | 39 | `dk0.1`…`dk11.3`, `dcap-*` (same branch) | **not committed** | Kokoro `am_fenrir` (made again) |

  **Lab videos** (screen recordings, about 60 labs across these courses) have only their narration and scripts in the
  repo, not the recorded screen, so they can't be re-rendered. Owner (23 Dec, v49): "The lab videos should be re-made
  then. Until then, remove it." When a course switches, its labs' YouTube videos are cleared (learners see the written
  guide), with each old link kept on the lab's pipeline row so it can be put back. The labs are then recorded again
  after the lesson videos: new screen recordings on the lab VM (P9-31 flow: record, blur identity, frame-check, upload
  the proxy to the private `lab-recordings` container, renderer `lab-render` voices and edits with Kokoro `am_fenrir`,
  WebMagic cards), using the old `labrec/` scripts and `live.json` steps as the shot list. No dabeer.ai or subscribe.
- **What changes in each video** (nothing is rewritten):
  1. **Brand:** a shim loaded after the source's `assets/logo.js` draws the WebMagic lockup our renderer uses (cloud
     mark, "WebMagic" in yellow, "Informatica" in white) wherever the dabeer.ai logo was, and the outro's Instagram and
     YouTube handles become `webmagicinformatica.com`.
  2. **Every lesson is narrated with Kokoro `am_fenrir`** (v49, owner: "I don't want to use my voice"), with the
     renderer's own `src/voice.py` (speed 1.0, word times from Kokoro) so all courses sound the same. AI for Beginners
     and Prompting, recorded in the owner's voice clone, are narrated again in full; their recordings never leave the
     source checkout. Kokoro lessons keep their clips except rewritten lines; Docker's are made from its scripts.
  3. **No video says or shows "dabeer.ai" (any form) or "subscribe"** (v49, owner, a hard rule), in narration,
     on-screen text, captions or chapter titles. Lines that only make sense on YouTube or say "free" (the courses are
     paid on the site), such as "the link in the description", "ask in the comments", "follow on Instagram and
     YouTube", "on this channel", are rewritten for the site (e.g. "on the course page, next to each lesson") or
     dropped. Every rendered lesson is checked by grepping its script, captions and HTML for both words.
  4. **On-screen text** for those lines is hidden or reworded (a per-lesson list of CSS selectors and exact
     replacements); the rest of the scene and its timing stay as they are.
  - Each lesson has an edit spec in `ops/yt-migration/specs/<course>/<lesson>.json` (line ids, word ranges, selectors,
    replacement text, a note). The tools (`prep.py`, `brand/brand.js`) copy the private source into a work folder
    **outside** this public repo: no scene, script or recording is committed here.
- **Where it renders:** in the migration session's own container (Playwright Chromium + ffmpeg, the source's own
  `render.js`, `mix.js`), not in GitHub Actions: Actions on the private repo is refused for billing (Y-41), and the
  public renderer would expose the private source and the owner's voice in its logs. One lesson at a time to stay in
  the disk allowance (work files deleted after upload). Docker's narration is made again with Kokoro in the same container.
- **Upload and switch, lesson by lesson, with a way back:**
  1. Admin script `claim_youtube_lessons` (dry run, then `--apply`): claims a course's lessons whose video is a YouTube
     link, so the video pipeline API accepts an upload, and keeps each lesson's YouTube id on its pipeline row (the
     YouTube video stays on the lesson until the new one is attached). It prints counts and lesson ids, **never the
     YouTube links** (Actions logs are public and some videos are unlisted).
  2. The session uploads the MP4, `.vtt` captions and `.chapters.vtt` through `/api/video-pipeline/lessons/{id}/upload`
     and `/attach` with the pipeline token (a network secret in the session, never in a file). Attaching switches the
     lesson to the Blob video and our own player.
  3. Admin script `restore_youtube_lessons <lesson id…|--course slug> [--apply]` puts a lesson's saved YouTube video
     back if anything is wrong.
- **Checks per lesson:** length at least the sum of its clips, `silencedetect` finds no gap over 7 s outside the quiz
  pause, a frame at each line (no dabeer.ai, no handles, nothing clipped), and after the switch the lesson plays on
  the live site (desktop and iPhone 13, no horizontal scroll).
- **Order:** pilot (one AI for Beginners lesson, one Prompting lesson) → parent and owner approve → Prompting →
  AI for Beginners → AWS Foundation → AI Builder → Docker. The YouTube copies are not deleted (owner's call).

### Phase 9 · One subscription, bilingual videos, a simpler site · improved before building (v18)

Owner (13 Dec): Premium should include the courses, individual courses stay on sale with a pop-up that explains
why Premium is better value, call it just "Premium" and show its benefits on the homepage; Pricing (not a
highlighted Premium) in the menu and no Mock tests item; no "free on YouTube"; captions off by default and never
burned into the picture; narration and captions in English and Hindi with a language picker; then streamline.

**9a · Premium includes every course (P9-02)**
- **Access.** A live Premium pass (or paid auto-pay) already opens every course marked "included in
  subscription" (`has_course_access`; default on). The flag stays as the admin's way to keep a course out, now
  labelled "Included in Premium".
- **Learning a course on Premium.** "Start learning" on a course creates an enrollment with a new source
  `PREMIUM`. It puts the course in My Learning and keeps progress and certificates like any enrollment, but it
  opens the course **only while Premium is live**: `has_course_access` ignores `PREMIUM` enrollments without a
  live pass. When Premium ends, the course shows "Renew Premium to continue" and progress is kept; certificates
  already earned stay. Buying the course later turns it into a paid enrollment (yours for good).
- **Course page (not owned).** Two choices side by side: "Buy this course" (one-time price, yours forever) and
  "Every course with Premium" (monthly price, course count). The course page asks the Premium status API
  (`has_premium`), not the latest subscription row, so an unpaid checkout or an old row can't hide access.
- **The pop-up.** Clicking Buy (or Add to cart) on a course opens a dialog first: this course ₹X once, or Premium
  ₹499/month for all N courses plus mock tests, jobs, CV and ATS tools and AI interviews; buttons "Get Premium"
  (`/premium?from=course-buy-dialog`) and "Buy just this course" (continues the purchase). Shown only while
  Premium is on and only to learners and visitors without Premium; once per course per session if dismissed.
- **Prices and name.** PREMIUM row: ₹499 (30 days and monthly auto-pay) and ₹2,999 (year), set by a migration only
  where today's ₹399 / ₹1,999 are still in place; `DEFAULT_PRICES` follow. Members already on auto-pay keep
  their Razorpay plan and price (₹399) until they cancel; a new sign-up gets a new Razorpay plan
  (`ensure_autopay_plan` already does this on a price change). The plan name and every learner-facing text say
  **Premium**, not "Premium Career": UI strings, the plan's stored name and feature list ("Every course
  included" first), and the seeded email triggers (a migration replaces the phrase only in rows that still
  contain it, so admin edits elsewhere are kept).
- **Homepage.** A Premium section for visitors and free learners while Premium is on: what it includes (every
  course, every mock test, jobs matched to your skills, CV builder and ATS check, AI mock interviews), the two
  prices, and Get Premium (`?from=home-premium`, added to the funnel's known sources).
- **Checks.** Unit tests for the access rule (paid, free, PREMIUM with and without a live pass), migration up/down,
  screenshots of course page, dialog, /premium and homepage on desktop and phone, an independent review.

**9b · Captions (P9-03, shipped):** player starts with captions off (remembered when turned on); the renderer no
longer draws captions; Azure Foundation re-made in one run.

**9c · English and Hindi (P9-04)**, after 9a. Improved before building (v19):

- **Voice.** Kokoro `hm_psi` (owner's pick after two A/B/C/D rounds). Kokoro's Hindi voice reads Latin letters with
  an English lisp ("update download karna hai"), so what is *spoken* is all Devanagari, with English terms spelled out
  (अपडेट डाउनलोड). The *captions* keep English terms in English letters ("आपके web server को…"), which reads better.
- **Scripts.** One file per lesson next to the English job in the renderer: `<nnn>-<lesson>.hi.json`, same line ids,
  `text` (caption), `say` (voice), optional `kw` (cue keyword in the Hindi text). Slides are shared, so technical
  terms stay in English on screen. Written by Claude sessions from the English scripts; checked by `validate-jobs`.
- **Rendering on GitHub.** The daily run makes English videos first, then Hindi ones for lessons whose English video
  is already live. Samples: run it by hand with `only` + `dry_run` (an artifact, nothing uploaded).
- **LMS.** `lesson_video_tracks` (lesson, lang, video, duration). The pipeline uploads to
  `…/lessons/{id}/tracks/hi/upload` and `…/tracks/hi/attach`, only next to the lesson's own pipeline video; a re-render
  replaces it and deletes the old files. Lesson content lists `video_tracks` with signed links.
  Unlike English, a Hindi track needs no claim and has no 3-day lock: the daily run only renders a language once per
  lesson (state `published.json`), so a replacement only happens when someone re-runs that file on purpose.
- **Player.** An **EN / हि** button (only when a lesson has Hindi) opens a Language menu. Switching keeps the place:
  same chapter, same share of it (the two videos differ in length). The choice is remembered across lessons, and each
  language keeps its own resume point.
- **Order.** Sample lesson (Azure Foundation 001) for the owner; on approval, Hindi scripts for the rest of the course.

**9f · Curriculum plan for every course, built for reuse (P9-20).** Improved before building (v22). Owner (13 Dec):
outline every course on the site with quizzes and labs before recording more, so lessons that repeat across courses
are recorded once; also evaluate what to add (cloud certifications, the GitHub certifications, others).
- **Inventory:** 55 courses: 6 published, 28 coming soon with old imported content, 21 only a title; several
  duplicates (two AZ-900, two Terraform Associate, two CLF-C02, CKA/CKAD twice).
- **Reuse model:** lessons get stable ids (`<module>.<nn>`). `core-*` modules hold vendor-neutral fundamentals
  (Linux, networking, Git, YAML, Python, security, CI/CD, IaC, AI basics, exam skills); domain modules hold lessons
  shared inside a domain (an AWS Foundation IAM lesson is reused by CLF-C02, SAA-C03 and SOA-C03). A course outline
  points at shared lessons or adds its own. Exam preps = shared lessons + exam-specific lessons + mock tests.
  Lessons are written to stand alone (no "in this course", no numbering), with per-course intros and outros.
- **Every section** ends with a 10-question quiz; labs per section where hands-on helps (cloud labs 70–80% portal).
- **Output:** a library file, one outline per course (renderer repo `docs/curriculum/`), a catalog plan
  (keep / merge / rename / new / retire) and a reuse report: how many unique lessons to record vs total placements.
- **Order:** core library and catalog decisions first, then domain outlines in parallel, then a cross-check
  for duplicates and exam-guide coverage, then the owner reviews before any recording.

**9f · Courses written with the Claude API, shown as Coming soon (P9-21).** Improved before building (v23; v24:
the generator lives in this private repo, and the pilot replaces the old content). Owner
(13 Dec): each course gets a detailed outline, then for every lesson a narration script (renderer job) and written
notes, every section quiz with **10 real questions**, every lab with full steps; written with the **Anthropic API,
`claude-opus-5-5`, on the owner's key**; courses go on the site as **Coming soon with the full outline** before any
video exists. Pilot first: `devops-continuous-integration-and-deployment` ("CI/CD with GitHub Actions", the approved
sample); nothing runs on other courses until the owner says go.
- **Where it runs.** In **this (private) repository**, because the renderer repo is public (v24, owner): the
  generator `tools/curriculum/` (Python + the `anthropic` SDK), the master copy of every outline and written lesson
  in `curriculum/`, and the "Curriculum" GitHub workflow, run by hand (inputs: course, stage `outline` / `content` /
  `all`, `dry_run` on by default, `only`, `batch`). It commits to a branch `curriculum/<slug>` and opens a PR here;
  it never pushes to `main`. The key is only this repo's Actions secret `ANTHROPIC_API_KEY`: no key, a clear stop; a
  dry run prints the prompts and a token and cost estimate without calling the API (pilot content ≈ US$21, or
  ≈ US$10.50 with the Batch API). The public renderer is checked out read-only (`.renderer/`) for its script guide
  and `validate-jobs --strict`; locally `--renderer PATH` or `RENDERER_DIR`.
- **Reuse.** Shared lessons (library ids such as `core-cicd.01`) are written once in `curriculum/_lessons/<id>/`
  and reused by every course that lists them; course-only lessons are `<slug>.<nn>`; lessons already recorded in a
  published course are linked, not rewritten. Cached prompts keep the writer guide and course outline cheap to resend.
- **Quality gates before saving.** Renderer `validate-jobs --strict`, word counts, no "!", quiz rules (10
  questions, 4 different options, no "all/none of the above", no letter references, correct answers spread evenly,
  the longest option is not usually right), lab sections (before you start, steps, check your work, clean up).
  A failed item is retried once with the problems listed, then reported in `REPORT.md`.
- **Into the LMS** (as built 13 Dec; since 19 Dec the bundle is built in wm-content and posted to the content library
  API, 10c). `build-lms-bundle` wrote one JSON file per course (page copy, sections, lessons with notes as
  HTML, quizzes once written, labs) straight to `backend/app/scripts/data/outlines/<slug>.json`, which is imported by
  the admin script `import_course_outline <slug> [--dry-run] [--replace]` from "Run a course setup script":
  - New course → **COMING_SOON**; a DRAFT/ARCHIVED course becomes COMING_SOON; **a PUBLISHED status is never
    changed**. Idempotent: sections by title, lessons by title inside their section, labs by title, the section
    quiz by its title; re-runs update in place and keep ids. Lessons that already have a video keep it.
  - `--replace` removes old sections, lessons, quizzes and labs that are not in the bundle, after a JSON backup
    of the whole structure to Blob (`course-backups/`). It is refused for published courses, and refused (nothing
    changed) when learner records (progress, bookmarks, notes, ratings, quiz attempts, community posts, video
    pipeline rows) still point at what it would delete.
- **Videos later.** After the import, `assign-ids <slug> --renderer PATH` matches lessons by title on the public
  catalog API and writes `jobs/<slug>/<nnn>-<real id>.json` with `"hold": true` into a renderer checkout; a renderer
  PR carries them (job files only: scripts, no plans). The daily render skips held jobs (renderer #12) until the
  owner approves; then the hold is removed and the lesson is claimed as usual.
- **Pilot import (v24, owner): replace** the old CI/CD content with `--replace` (backup to Blob first). The
  learner-record refusal stays: if progress, notes or quiz attempts point at the old items, it stops and the owner
  decides what to do with them.
- **Course page.** A coming-soon course shows its full outline: every section with lessons, labs and quizzes, a
  "what the course will include" strip (sections and lessons, planned length, labs, quizzes and questions) and
  lesson lengths; the sidebar lists planned lessons rather than "readings".

**9d · Streamlining review (P9-05):** a review page of every learner and admin area with what to cut, merge or
hide (the old `/pricing` page selling Trial/Standard is the first item); the owner ticks, then it is built.

**9e · Azure Foundation, a complete course page (P9-15).** Improved before building (v20). Owner (13 Dec): "no
quizzes, no labs, not proper icons; look at the entire Azure course page". Audit against Docker: Zero to Pro, the
reference course:
- Missing: cover image (plain gradient on the catalog card and course page), skills/tools with icons (so also no
  "Jobs this course prepares you for"), highlights, who it's for, prerequisites, what you'll learn, SEO title and
  description, a free preview lesson, quizzes (0; Docker has one per section), labs (0), and a one-line description.
- **Quizzes:** one per section, **10 questions** each (owner's pick), 15 quizzes, 150 questions with explanations,
  written from the lesson scripts.
- **Labs:** guided labs in the learner's **own free Azure account** (owner's pick), in Cloud Shell: a setup lab
  (account, Cloud Shell, resource group, budget alert), then one per section. Each has a cost note, exact commands,
  "check your work" and a clean-up step; expensive services are taught read-only. No in-browser Azure simulator
  for now.
- **Page:** fuller description, highlights, audience, prerequisites, outcomes, SEO, tools with Azure icons
  (`cdn.simpleicons.org`), cover image in the house style (`docs/design/course-images/render.js`), lesson 1 as a
  free preview.
- **How:** an idempotent admin script `update_azure_foundation` (data then in `scripts/data/azure_foundation/`; since
  19 Dec in wm-content, loaded through the content library API); it matches quizzes and labs by title, so re-running updates in
  place; then `set_course_images azure-foundation`.
- **Update (v21, owner 13 Dec): UI-driven labs.** Labs are about 70–80% **portal** and 20–30% CLI (checks, bulk
  steps, "the same in one command"). Claude records each lab in the portal: a GitHub workflow signs in to a separate
  lab subscription (user, password and TOTP seed as Actions secrets; budget alert on the subscription), drives the
  portal with Playwright, blurs name, email, avatar, tenant and subscription IDs before recording, and frame-checks
  the result. The written steps are then aligned with the recording. Until then, a portal-first rewrite from
  Microsoft's docs is live.

### Phase 10 · Content library, safer content, smoother videos and labs · improved before building (v25)

Owner (19 Dec): "lesson content shouldn't be deployed with the website … the repository is not properly
structured … reusability is something we should consider", plus the 19 Dec review
(`docs/reviews/2026-12-19-lessons-and-labs.md`). The answers to the questions are in Decisions (19 Dec).

- **10a Safety (first, small).**
  - Clean every lesson and lab HTML write with one nh3 allowlist (`core/rich_text`), and backfill what's stored.
  - Give lessons and labs a stable `key` (the generator's `core-git.01` style). Importers match by key, never by
    title, and never delete a lab or lesson that has a video (they report it instead).
  - Run the DB tests in PR checks (`TEST_DATABASE_URL` and migrations; fail if a DB test is skipped).
  - Renderer CI rejects commits whose messages contain `internal.cloudapp.net`. The history stays.
- **10b Content library: private repo `webmagicinformatica/wm-content`.**
  - Layout:
    - `lessons/<key>/`: `lesson.md` (reading text), `video.json` (renderer script), `video.hi.json`,
      `quiz.json`, `meta.json`;
    - `labs/<key>/`: `guide.md`, `meta.json`, `cards.json`;
    - `courses/<slug>.yaml`: course-page copy plus the ordered sections of lesson and lab keys;
    - `tools/curriculum/` and its working files, moved from wm-lms.
  - A new course is mostly a list of keys; only missing lessons get written.
- **10c Website carries code only.**
  - `backend/app/scripts/data/{outlines,azure_foundation}` and `curriculum/` leave wm-lms. (Done 19 Dec, #201.)
  - Courses load through an admin import API (pipeline token, scope "content"). A `wm-content` workflow builds the
    bundle from `courses/<slug>.yaml` and posts it.
  - `deploy.yml` runs only when website code changes (`paths` filter); content PRs never rebuild the site.
- **10d One lesson, many courses.**
  - A shared lesson is one `Lesson` row (unique `key`) linked from every course. One video, one Hindi track, one fix.
  - The 8 coming-soon courses have no learners, so their duplicate lessons are merged: keep the copy with video,
    relink the others, delete the extra blobs.
  - Improved before building (P10-12, v27): the importer shares by key on every import and merges keyless copies first
    (the row with a video is kept; learner records or a video on both sides leave a copy as it is; through the API
    a Published course loses no rows). A keyed lesson is editable from any bundle; `reuse_from` and keyless shared
    lessons stay protected. One row has one length: the library `meta.json` minutes (owner, 19 Dec), so
    wm-content ignores per-course `minutes` on shared lessons and its validator warns. Labs are per course, so
    nothing to share. No Blob clean-up is needed: a row with a video is never the one deleted.
- **10e Scripts flow to the renderer.**
  - A `wm-content` workflow copies each lesson's `video.json` and `video.hi.json` into the public renderer as
    `jobs/lessons/<key>.json` (one file per lesson, named by key, carrying the LMS `lesson_id`). It opens a PR there.
    The renderer stays public, so rendering stays free.
  - Course order for rendering comes from `jobs/order.txt` plus a generated `jobs/courses/<slug>.txt`.
  - Improved before building (P10-13, v28): **keep the renderer's layout as it is**, `jobs/<slug>/<nnn>-<lesson_id>.json`
    and `.hi.json`, not `jobs/lessons/<key>.json`. Why: the daily planner, `validate-jobs`, the workflow's path check
    and `jobs/order.txt` all read that layout already, so the public renderer doesn't change and the 514 existing
    jobs stay valid; and a key alone can't name a lesson while the 145 two-video copies (Y-35) keep one id per course.
    The sync (`wm-content` `tools/renderer_sync.py`, workflow "Sync to renderer") reads ids per course from `/ids`,
    which now also says per lesson whether it has its English video (and if it is the pipeline's own), a Hindi
    track and a live claim. It writes jobs only for what is missing: both files for a lesson with no video, the
    Hindi file for a pipeline video with no Hindi track. One English job per lesson id in the whole tree (the
    validator refuses two): a shared lesson already queued by another course stays there and gets its Hindi file
    next to it. `<nnn>` is the place in the course (a reorder renames); `hold` is kept, and a manual run can hold
    new jobs. The course goes into `jobs/order.txt` with its first job (no `jobs/courses/` lists needed). Runs after
    every successful import on main or by hand; unchanged scripts write nothing, so no PR; an open sync PR is
    updated, never force-pushed. Claims stay as they are until 10f: the summary names lessons without a live claim
    and the admin script `claim_video_lessons` to run after merging. No re-render here (the renderer never redoes a
    lesson in its state; 10f adds `rerender`).
- **10f Smoother video pipeline.**
  - Uploads need no claim: the pipeline token may attach to any work-course lesson without a video.
  - A `rerender` input replaces the pipeline's own video at any age, and its old blobs are deleted.
  - Before each plan, a reconcile step asks the LMS which lessons have video and repairs `published.json`.
  - Kokoro comes from the Blob copy everywhere.
- **10g Labs.**
  - Title and end cards are generated from lab data (title, prerequisites, recap, next lab from course order);
    `cards.js` stays only as an override.
  - `state/labs.json`, a schema for lab `script.json`, shared `net.request` and `clean()`, and one concurrency group
    per lab.
  - **Mark lab done**: `LabProgress`. Labs count toward course progress and certificates.
- **10h Publishing.**
  - A "Ready to publish" checklist (text, video, a quiz per section, lab guides, cover, SEO). It blocks instructors
    and warns admins.
  - Coming-soon and draft courses stop leaking captions, chapters, Hindi tracks and preview lessons.
- **10i Clean-up.**
  - Retire the AI course studio: code, admin pages, the render path, and the editor and path AI tools that use it.
  - Remove the dead YouTube code from both repos, and the `youtube` block from job files.
  - Merge the renderer's duplicate code. Lighter CI for job-only PRs. Refresh the docs.
- **10j Writing the remaining ~50 courses: both ways.**
  - A daily scheduled Claude session writes lessons into `wm-content` (no API bill).
  - The generator runs as well whenever the Anthropic limit allows (Y-32).
- **Not changing:** the lab recording VM stays as it is (owner, 19 Dec).
- **Order:**
  1. 10a.
  2. 10b and 10c, with 10d and 10e together.
  3. 10f, 10g, 10h.
  4. 10i.
  5. 10j starts once `wm-content` exists.

### P10-22 Labs and quizzes count toward progress · improved before building (v29)

Owner (20 Dec): "we are just counting lessons, not labs… the labs are lab guide plus videos which people need
time to complete." Widens 10g's "Mark lab done". Tracker: P10-22, P10-25, P10-26 (decision row P10-27).

- **What was there:** only lessons had a completion record (`LessonProgress`). Labs had no "done" at all, quizzes
  counted nowhere, so "2/4 done" in the learn sidebar, every card's "N lessons", course %, milestones and
  certificates ignored labs and quizzes. Course hours already included lab and quiz time.
- **Improved:**
  - **One progress rule, one place** (`services/course_progress.py`): a course's items are its distinct lessons,
    its attached labs (sectioned or "Additional labs") and its section quizzes. Done means: lesson marked
    complete, lab marked done (new `LabProgress`), quiz passed in a real attempt (a practice run doesn't count,
    since it can reveal answers). Course % and "complete" use done ÷ all items. Every place that counted lessons
    (enrolments, dashboard, My Courses, paths and certification tracks, admin learner view, instructor student
    list, milestones, certificates) calls this service instead of its own query.
  - **Mark lab done:** the lab page gets the same "Complete and continue" bar as lessons; the sidebar ticks labs
    and passed quizzes; a section header counts all its items ("3/6 done").
  - **Certificates:** a course needs all of its items for a certificate from now on. Certificates already issued
    stay valid; nothing is revoked. Marking a lab done or passing a quiz can now issue the certificate.
  - **Counts read split:** cards and course pages say "12 lessons · 5 labs · 3 quizzes" (zero parts left out);
    progress says one combined % with the split ("6/12 lessons · 2/5 labs") where there is room.
- **Not changing:** activity analytics (lessons completed per day) stay lesson-based; quiz scores and attempts are
  unchanged; already-issued certificates are untouched.

### Course build: Ansible: Zero to Pro (`ansible-for-beginners`) · improved before building (v97)

Owner (25 Dec, wave 10: "Take on new course", then "Yes" to the next 5): build row 47 of `docs/curriculum-resume.md`
end to end in its own session (brief `docs/briefs/cb47.md`), **written in the session, no API key**, rendered by
hand-dispatched runs under the queue rule and published by size. Tracker: "Course build: Ansible: Zero to Pro"
(CB47-xx). Not an exam course (no mock pack).

- **What was there** (`course_learner_records`, run 51726374682): Coming soon, ₹250, 6 sections, 26 placeholder
  lessons (no video), 1 quiz, 0 labs; 30 active enrolments (29 manual, 1 free from a ₹0 order); no money taken; no
  learner records. Under the owner's rule the old lessons are **replaced** on the safe import path (backup first);
  everyone enrolled keeps access and the enrolment count is checked afterwards. No shorter Ansible duplicate exists.
- **Current state taught (read 25 Dec):** ansible-core **2.22.1** (Python 3.13+ on the control node) and the
  Ansible community package **15.1.0**. Recent changes taught as current practice: the 2.19 templating overhaul
  (boolean conditionals), `ansible_facts[...]` instead of injected fact variables (deprecated in 2.20, default flips
  in 2.24), register projections (2.21), automatic secret masking and `no_log` in argument specs (2.22), paramiko
  removed and `apt_key`/`apt_repository` deprecated (2.21). Tools: ansible-navigator 26.11 with execution
  environments, ansible-builder 3.2 (EE format v3), ansible-lint 26.11, Molecule 26.12 (Ansible-native create and
  destroy), ansible-creator, ansible-rulebook 1.3. AWX releases are paused (last 24.6.1, Jul 2024); Red Hat Ansible
  Automation Platform 2.7 is GA (Jun 2026).
- **Shape:** 12 sections, **44 lessons**: 39 new shared `ansible.*` lessons (registry wm-content
  `generator/inputs/ansible-shared.md`, written course-neutral), 2 course-only (start here; production checklist),
  3 reused (`core-iac.02`, `core-linux.10`, `core-security.06`). **21 labs** (at least one per section, two in most)
  in a GitHub Codespace: the Codespace is the control node (Python 3.13, ansible-dev-tools, Docker-in-Docker) and a
  Docker Compose fleet is the managed nodes (web1 and web2 on Ubuntu 24.04, db1 on Rocky Linux 10, later an HAProxy
  node), each running systemd and SSH so services, packages and users behave like real servers. No cloud account or
  card. **12 quizzes** (120 questions). Price ₹129 (35–50 lessons).
- **Quality:** every lab command is run with ansible-core 2.22.1 and the pinned tools on the same fleet in this
  sandbox before it is written down; two independent reviews split by sections; reused lessons' jobs checked for
  `course_title: ""` and their opening and end stills.
### Course build: Platform Engineering and SRE (`platform-engineering-and-sre`) · improved before building (v94)

Owner (25 Dec, wave 10: "Take on new course" → "Yes"): build row 50 of `docs/curriculum-resume.md` end to end in its
own session (brief `docs/briefs/cb50.md`), **written in the session, no API key**, rendered by hand-dispatched runs
under the queue rule and published by size. Not an exam course: no mock-test pack. Tracker: "Course build: Platform
Engineering and SRE" (CB50-xx).

- **What was there:** an empty Coming-soon shell (run 51726302095: ₹0, no sections, lessons, enrolments, orders or
  learner records). Nothing to replace: the import fills it. No older or shorter SRE or platform course to retire.
- **Current state taught (checked 25 Dec):** Backstage (CNCF incubating, monthly releases) with the new frontend
  system as the default for new apps since v1.49, Node.js 24/26 and Yarn 4, an actions registry and an experimental
  MCP actions backend with permission gating; the 2025 DORA report (AI amplifies the system it lands in; about 90%
  of organisations use an internal platform); DORA's five metrics including rework rate; SLOs as code with
  OpenSLO, Sloth and Pyrra and the SRE workbook's multi-window burn-rate alerts; ValidatingAdmissionPolicy GA
  (Kubernetes 1.30); Crossplane graduated; the CNCF platform engineering maturity model; AI SRE agents with
  read-only-by-default permissions.
- **Shape:** 12 sections, **46 lessons**: 32 new shared `pe-sre.*` lessons (registry wm-content
  `generator/inputs/pe-sre-shared.md`, written course-neutral), 2 course-only (start here; capstone) and 12 reused as
  written (`cloudnative.15`, `.11`, `core-obs.05`, `.06`, `obs-prometheus.35`, `.36`, `core-cicd.05`, `gitops-argo.01`,
  `.15`, `core-iac.06`, `llmops-running-ai-in-production.22`, `.24`). Path: SRE and platform principles, SLIs/SLOs and
  error budgets, measuring and alerting, toil/capacity/resilience, incident response, postmortems and chaos, platform as
  a product, Backstage, self-service infrastructure and guardrails, DORA/DevEx/FinOps, AI in reliability and
  platforms, capstone review.
- **Labs (15):** all in the learner's own GitHub Codespace on a kind cluster with the podinfo demo service:
  Prometheus SLIs, Sloth burn-rate alert, k6 load test and HPA, an incident game day, a blameless postmortem, Chaos
  Mesh, a platform discovery charter, Backstage catalog and TechDocs, a Backstage golden path template, Kyverno
  guardrails, Argo CD ApplicationSet team environments, DORA metrics in Python and a capstone review. No cloud
  account. **12 quizzes** (120 questions).
- **Price:** ₹129 (35–50 lessons), once every lesson has its video.
- **Overlap with wave 10:** CB49 (Observability) is asked to reuse `pe-sre.06`/`.07` for SLO tooling; CB50 writes no
  Prometheus, Grafana, OpenTelemetry or Argo CD lessons.
### Course build: Observability: Prometheus, Grafana and OpenTelemetry (`observability-prometheus-grafana-opentelemetry`) · improved before building (v96)

Owner (25 Dec, wave 10: "Take on new course" → "Yes"): build row 49 of `docs/curriculum-resume.md` end to end in its
own session (brief `docs/briefs/cb49.md`), **written in the session, no API key**, rendered by hand-dispatched runs
under the queue rule and published by size. Tracker: "Course build: Observability: Prometheus, Grafana and
OpenTelemetry" (CB49-xx). Not an exam course (no mock pack).

- **What was there** (`course_learner_records`, run 51726335214): an empty Coming-soon shell (₹0, no sections,
  lessons, enrolments, orders or learner records). The import fills it; nothing to replace, no shorter duplicate to
  retire.
- **Current state taught (read 25 Dec):** Prometheus **3.17** (native histograms stable since 3.8 with opt-in
  scraping, OTLP receiver, UTF-8 names), Alertmanager 0.35; Grafana **13.4** (dynamic dashboards and the v2 schema on
  by default, Git Sync GA, "Filters" for ad hoc filters); OpenTelemetry: traces, metrics and logs stable, **profiles
  in public alpha** (since March 2026), **OBI 1.0** (eBPF instrumentation, from the Grafana Beyla donation), Collector
  0.167 (core and contrib), Python SDK 1.46, Operator 0.165, semantic conventions 1.46; Loki 3.7, **Promtail end of
  life on 2 Mar 2026** (Grafana Alloy 1.23 replaces it; Grafana Agent already retired); **Tempo 3** (Kafka-based
  write path in microservices mode, TraceQL metrics GA, monolithic mode unchanged for small setups); Jaeger v2 (built
  on the Collector); Thanos 0.42, Grafana Mimir; kube-prometheus-stack chart 96; kind 0.33.
- **Shape:** 16 sections, **~58 lessons**: **23 new shared `obs.*` lessons** (registry wm-content
  `generator/inputs/obs-shared.md`, written course-neutral), 3 course-only lessons (the lab, the capstone, where
  next), and **~32 reused** as written (`core-obs.01`–`.07`, 22 `obs-prometheus.*`, `obs-grafana.01`–`.02`,
  `cloudnative.10`). **~22 labs** with full written guides in one folder `obs-lab/` built up lab by lab: Docker
  Compose in a GitHub Codespace or on the learner's computer (Prometheus, Alertmanager, Grafana, the Collector, Loki,
  Tempo, Alloy, Pyroscope, a small two-service Python shop app), and two labs in a local kind cluster
  (kube-prometheus-stack, the OpenTelemetry Operator). No cloud account or card. **16 quizzes** (160 questions). Price
  ₹149 (over 50 lessons).
- **Quality:** every lab command run in this sandbox on the pinned images before it is written down; validate and
  `check` with 0 problems; two independent reviews split by sections; every reused lesson's job checked for
  `course_title: ""` and its opening and end stills checked.

### Old-course rebuild: Prompting for Professionals (`ai-at-work-prompting-for-professionals`) · improved before building (v91)

Owner (24 Dec): "Yeah, do it as quickly as possible"; 25 Dec: "Yes to all" (start this rebuild; merge #453). Own
session, process of brief `docs/briefs/cb45.md`; tracker "Course build: Prompting for Professionals (old course
rebuild)" (OC1-xx).

- **What was there** (run 51695201833): PUBLISHED, ₹59, 3 sections, 12 YouTube lessons, 4 labs, 3 quizzes; 5
  enrolments, all from ₹0 orders; 2 progress rows from 1 learner; nothing else. Under "Replace; tiny progress is fine"
  it was replaced in place with `rebuild_published` and `--clear-progress` (backup first); everyone keeps access; the
  price stays ₹59 (FP-00).
- **Shape:** the old three parts in the old order, 18 course-only lessons (the old 12 topics plus start-here, giving
  AI your own material, thinking/research/agent modes, custom instructions and memory, projects and custom
  assistants, safe use split from the kit), 8 full written labs with made-up practice material (no lab videos), 3
  quizzes. No shared lesson fit a non-technical course. Outline script wm-content
  `generator/inputs/outlines/ai-at-work-prompting-for-professionals.py`.
- **Current state taught (25 Dec):** assistant features described qualitatively (modes, research with sources,
  memory controls, temporary chats, custom instructions, projects, GPTs/Gems/Copilot agents) with "check the current
  help pages"; no versions, prices or plan limits; laws (DPDP Act, GDPR, EU AI Act) named only generally.
- **Words:** none of the old brand, video-platform or "free course" wording; Kokoro `am_fenrir`.

### Old-course rebuild: AI Builder (`ai-builder`) · improved before building (v88)

Owner (24 Dec): "Should I rebuild the 5 old courses the new way, so their videos go onto our website automatically?"
→ "Yeah, do it as quickly as possible" (replaces the P8-27/P8-30 re-render plan for this course). Own session, process
of brief `docs/briefs/cb45.md`; tracker "Course build: AI Builder (old course rebuild)" (OC3-xx).

- **What was there** (`course_learner_records`, run 51556275730): PUBLISHED, ₹99, 12 sections, 60 lessons all on
  YouTube, 46 labs, 11 quizzes; 23 active enrolments, all from ₹0 orders; lesson progress 9 rows from 4 learners; no
  bookmarks, notes, ratings, community posts, quiz attempts or lab progress. Under "Replace; tiny progress is fine" the
  old lessons are replaced in place (backup first, `--clear-progress`); everyone enrolled keeps access; the price stays
  ₹99 and the course stays paid (FP-00).
- **Shape (same topic, audience and order as the old course):** 12 sections, **60 lessons** (57 new course-only
  `ai-builder.NN`, 3 reused: `core-ai.12`, `core-ai-risk.04`, `core-ai.11`), **22 labs** that build one project, the
  TrailMart Support Copilot, in the learner's own repository in a GitHub Codespace with small open models in Ollama
  (no paid key; an optional cloud deploy lab and a free-Colab LoRA lab), **12 quizzes**. Outline script wm-content
  `generator/inputs/outlines/ai-builder.py`.
- **Current state taught (read 24 Dec):** Claude 5 family, GPT-6.x/5.6 and Gemini named as families only, no prices
  or ids in narration; MCP specification 2026-07-28 (stateless protocol layer, extensions, HTTP+SSE, Roots, Sampling and
  Logging deprecated) under the Agentic AI Foundation; Agent Skills (SKILL.md, progressive disclosure); Amazon ECS
  Express Mode (21 Nov 2025); India's DPDP Rules 2025 (13 Nov 2025; consent managers Nov 2026; main duties 13 May
  2027); EU AI Act (prohibitions Feb 2025, GPAI Aug 2025, high-risk moved by the Digital Omnibus to Dec 2027 / Aug 2028).
- **Words:** no "dabeer.ai", "subscribe", "YouTube" or "free course" anywhere; Kokoro `am_fenrir`.
- **Open point:** the importer refuses `--replace` on a Published course and never deletes a lesson with a video (a
  YouTube link counts), so replacing a Published old course needs a backend path; raised with the parent (OC3-04).

### Course build: HashiCorp Terraform Associate (004) Exam Prep (`hashicorp-certified-terraform-associate`) · improved before building (v93)

Owner (25 Dec, wave 10: "Take on new course", then "Yes" to rows 46–50): build row 46 of `docs/curriculum-resume.md`
end to end in its own session (brief `docs/briefs/cb46.md`), **written in the session, no API key**, rendered by
hand-dispatched runs under the queue rule and published by size. Tracker: "Course build: HashiCorp Terraform Associate
(004) Exam Prep" (CB46-xx). Audit item 3 (C7, owner 25 Dec): this slug is the one Terraform Associate course; the
second page `terraform-associate-004-prep` is retired into it with `retire_course` (redirect PR to the parent).

- **What was there** (`course_learner_records`, runs 51726421278 and 51726431743): the main slug was Coming soon at
  ₹5,000 with 45 old 003-outline lessons (no video), 8 quizzes, 0 labs; 8 active enrolments (2 free from ₹0 orders,
  6 manual), 1 Razorpay order created but never paid; no progress, notes, bookmarks, ratings, posts, quiz attempts or
  lab progress. `terraform-associate-004-prep`: Coming soon, ₹0, 29 lessons, 1 free enrolment, no progress. Nothing
  paid and no progress, so under the owner's rule ("Replace; tiny progress is fine") the old lessons are **replaced**
  on the safe import path (backup first), everyone enrolled keeps access, and the second slug is retired.
- **Exam checked (25 Dec, developer.hashicorp.com):** **004 is current**, no newer version announced; 1 hour, online
  proctored, English; true/false, multiple choice and multiple answer; tests **Terraform 1.12** and includes HCP
  Terraform; US$70.50, valid 2 years; **no question count or weights published**. 8 objectives, 37 sub-objectives;
  004 added 4f, 4g, 4h and 8c over 003. Transcribed to wm-content `generator/inputs/exam-guides/<slug>.md`.
- **Improved before building:** (1) **reuse first**: all 43 `tf-core.*` lessons from CB45, `core-iac.01`–`.03`,
  `core-security.06` and six `core-exam.*` lessons keep their videos; only **6 new exam-only `tf-assoc.*` lessons**
  (format and version scope, HCP Terraform extras, the CLI, true/false traps, final review), registered in
  `tf-shared.md` (wm-content #151). (2) **Sections follow the eight objectives**, so the course page and the quizzes
  map one to one onto the exam. (3) **Labs pin Terraform 1.12.2**, the version the exam tests, in the learner's own
  Codespace repo `tf-assoc-lab` (Docker-in-Docker, no cloud account); labs are exam drills (variable precedence,
  plan prediction, state CLI, locking and migration), different from CB45's project labs so learners who take both
  don't repeat themselves. (4) **The existing mock pack is refreshed in place**: it claimed per-domain weights
  HashiCorp doesn't publish; the refreshed pack spreads questions by sub-objective count and says so.
- **Shape:** 12 sections, **59 lessons** (53 reused, 6 new), **16 labs** (two use a free HCP Terraform organization),
  **12 quizzes** (120 questions). Price ₹149 (over ~50 lessons). Mock pack `hashicorp-terraform-associate`: two
  practice exams, refreshed and independently reviewed.
- **Quality:** every lab command run with Terraform 1.12.2 and Docker in the sandbox before it is written down (HCP
  Terraform steps checked against the docs); validate, `check` and unit tests; two independent reviews split by
  sections; reused lessons' jobs checked for `course_title: ""`.
### Course build: GitOps with Argo CD (`gitops-with-argo-cd`) · improved before building (v95)

Owner (25 Dec, wave 10: "Take on new course" → "Yes" to rows 46–50): build row 48 of `docs/curriculum-resume.md`
end to end in its own session (brief `docs/briefs/cb48.md`), **written in the session, no API key**, rendered by
hand-dispatched runs under the queue rule and published by size. Tracker: "Course build: GitOps with Argo CD"
(CB48-xx). Not an exam course (no mock pack).

- **What was there** (`course_learner_records`, run 51726323694): an empty Coming-soon shell (₹0, no sections,
  lessons, enrolments, orders or learner records), so the import fills it. No shorter duplicate course: the CAPA
  course is the exam course and stays.
- **Current state taught (read 25 Dec):** Argo CD **3.6.7** (15 Dec 2026; 3.5 and 3.4 still patched; 3.7.0-rc1 on
  16 Dec). What changed since 2.x, from the official upgrading pages: 3.0 defaults (annotation tracking, fine-grained
  RBAC, logs RBAC, repositories only as Secrets, default exclusions), OCI sources (3.1), server-side apply needed for
  the ApplicationSet CRD (3.3), Helm 4 and Source Integrity (3.5), Server-Side Diff for ServerSideApply apps and a
  separate rollback permission (3.6). Argo Rollouts 1.11.0, Argo CD Image Updater 1.5.1 (CRD-based since 1.0), Argo
  CD Agent pre-1.0.
- **Shape:** 12 sections, **52 lessons**: 23 reused (`gitops-argo.01`–`.21` from CAPA, `cloudnative.07`,
  `k8s-security.26`), 26 new shared `gitops.*` lessons registered in wm-content `generator/inputs/gitops-shared.md`
  (written course-neutral so CB50 Platform Engineering can reuse them), 3 course-only (start here, capstone,
  production checklist). **24 labs** (at least one per section; the owner wants plenty) in a GitHub Codespace on the
  learner's own public `gitops-lab` repository with a kind cluster and Argo CD 3.6: podinfo in three environments
  promoted by pull request, GitHub Actions to GHCR, Image Updater, app of apps and ApplicationSets, Sealed Secrets and
  External Secrets Operator, RBAC and sync windows, a second cluster, Rollouts canary and blue-green with analysis,
  notifications, a Lua health check, troubleshooting, export/import, and a capstone that rebuilds the cluster from Git.
  No cloud account or card. **12 quizzes** (120 questions). Price **₹149** (over 50 lessons).
- **Quality:** kind can't start in this sandbox (nested runc), so lab commands run against Argo CD 3.6.7 on a k3s
  cluster started in the sandbox (same manifests and CLI); GitHub-side steps (Codespaces, Actions, GHCR) are checked
  against the docs. Two independent reviews split by sections; reused lessons' jobs checked for `course_title: ""`.
- **Not doing.** No Argo Workflows or Argo Events lessons (that's the CAPA course); no Flux labs.

### Course build: Terraform: Zero to Pro (`terraform-for-beginners`) · improved before building (v83)

Owner (24 Dec, wave 9: "Next 5"): build row 45 of `docs/curriculum-resume.md` end to end in its own session (brief
`docs/briefs/cb45.md`), **written in the session, no API key**, rendered by hand-dispatched runs under the queue rule
and published by size. Tracker: "Course build: Terraform: Zero to Pro" (CB45-xx). Not an exam course (no mock pack),
but planned so the Terraform Associate course (row 46) reuses it.

- **What was there** (`course_learner_records`, run 51498085420): Coming soon, ₹250, 6 sections, 21 placeholder
  lessons (no video), 3 quizzes, 0 labs; 147 active enrolments (146 manual, 1 free from a ₹0 order); no money taken;
  no progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress. Under the owner's rule ("Replace; tiny
  progress is fine") the old lessons are **replaced** on the safe import path (backup first); everyone enrolled keeps
  access at no charge, and the enrolment count is checked afterwards.
- **Current state taught (read 24 Dec):** Terraform **1.17.3** (1.17.0 on 21 Oct 2026: variables in provider
  requirements, `-minimal-refresh`, Terraform Policy GA); 1.16 import blocks in modules; 1.15 `deprecated` variables
  and outputs, `convert()`; 1.14 `terraform query` and `action` blocks; ephemeral values (1.10) and write-only
  arguments (1.11); S3 native locking (`use_lockfile`, DynamoDB locking deprecated). **Licence, stated factually:**
  BUSL 1.1 since 1.6 (Aug 2023); OpenTofu is the MPL 2.0 fork under the Linux Foundation (1.13.x); IBM completed its
  HashiCorp acquisition in Feb 2025. HCP Terraform Free: 500 managed resources, one concurrent run. **Terraform
  Associate (004)** (developer.hashicorp.com): one hour, multiple choice, tests Terraform 1.12, eight objectives; each
  objective maps to `tf-core.*` lessons (registry column "004").
- **Shape:** 10 sections, **50 lessons**: 43 new shared `tf-core.*` lessons and 3 new library lessons
  (`core-iac.01`–`.03`), registered in wm-content `generator/inputs/tf-shared.md` (wm-content #90), written
  course-neutral; 2 course-only lessons (start here; production checklist and next steps); 2 reused (`core-security.06`,
  `core-iac.06`). **16 labs** in a GitHub Codespace (Terraform 1.17 and Docker-in-Docker): the Docker provider builds
  real containers, networks and volumes; SeaweedFS (an S3-compatible store in a container) is the backend with locking; Vault runs as a dev server;
  the last two labs use a free HCP Terraform organization (CLI-driven, then VCS-driven with pull-request plans). No
  cloud account or card. **10 quizzes** (100 questions). Price ₹129 (35–50 lessons).
- **Quality:** every lab command is run with Terraform 1.17.3 and Docker in this sandbox before it is written down
  (HCP Terraform steps are checked against the docs), two independent reviews split by sections, every reused
  lesson's job checked for `course_title: ""`.
### Course build: Networking for Cloud and DevOps (`networking-for-cloud-and-devops`) · improved before building (v81)

Owner (24 Dec, wave 9: "Next 5"): build row 43 of `docs/curriculum-resume.md` end to end in its own session (brief
`docs/briefs/cb43.md`), **written in the session, no API key**, rendered by hand-dispatched runs under the queue rule
and published by size. Not an exam course: no mock-test pack. Tracker: "Course build: Networking for Cloud and DevOps"
(CB43-xx).

- **What was there:** an empty Coming-soon shell (run 51498325269: ₹0, no sections, lessons, enrolments, orders or
  learner records). Nothing to replace: the import fills it. No older or shorter networking course to retire.
- **Current state taught (checked 24 Dec):** public TLS certificate lifetimes capped at 200 days since 15 Mar 2026,
  100 days from 15 Mar 2027 and 47 days from 2029 (CA/Browser Forum SC-081), so renewal is automated; Azure virtual
  networks created after 31 Mar 2026 have private subnets by default (explicit outbound: NAT Gateway); AWS public IPv4
  charged per hour since Feb 2024 and regional NAT gateways since Nov 2025; Ingress NGINX retired (Gateway API); Azure
  NSG flow logs giving way to virtual network flow logs.
- **Shape:** 13 sections, **50 lessons**: 25 new shared `net.*` lessons (registry wm-content
  `generator/inputs/net-shared.md`, wm-content #92; they replace the unwritten `core-net.01`-`.10` plan and are written
  course-neutral), 2 course-only lessons (start here; capstone and next steps) and 23 reused as written
  (`core-net.11`, `linux-for-beginners.12`/`.14`, `aws-net.10`/`.01`/`.11`/`.07`/`.08`, `az-admin.32`/`.36`/`.33`/`.46`,
  `az-arch.06`, `gcp-core.16`-`.20`, `k8s-core.17`/`.18`/`.19`/`.21`, `k8s-security.06`). Path: layers and the local
  network, IP addressing and subnetting, routing and NAT, TCP and UDP, DNS, HTTP/TLS/load balancers/CDNs, firewalls,
  VPNs and private access, the cloud network model, AWS, Azure, Google Cloud, Kubernetes, troubleshooting.
- **Labs (14):** 11 in the learner's own GitHub Codespace, where Linux network namespaces become hosts and routers
  (router and NAT with nftables, TCP/UDP captures, a private CoreDNS zone, a private CA and TLS, an nginx load
  balancer, stateful firewall and a WireGuard tunnel, kind networking, a five-fault troubleshooting drill and a
  capstone); 3 optional Cloud Shell labs on AWS, Azure and Google Cloud that create only free resources. The
  namespace labs are run for real in this session's container before they ship. **13 quizzes** (130 questions).
- **Price:** ₹129 (35–50 lessons), once every lesson has its video.
- **Overlap:** CB44's `cloud-fund.15`-`.18` compare the clouds' networks at beginner level; `net.22`/`.23` go deeper
  (differences that bite; connecting many networks) and the two families don't duplicate lessons.

### Course build: Python for Cloud, DevOps and AI (`intro-to-python`) · improved before building (v80)

Owner (24 Dec, wave 9: "Next 5"): build row 42 of `docs/curriculum-resume.md` end to end and publish it, written in
the session (no API key). Tracker: "Course build: Python for Cloud, DevOps and AI" (CB42-xx). Brief: `docs/briefs/cb42.md`.

- **What was there:** a Coming-soon course at ₹999 with broken placeholder content (5 sections, 5 lessons including
  repeated "Playwright Section"s, 3 labs). `course_learner_records` (run 51498379891): 1 manual enrolment, no orders,
  no progress, quiz attempts, lab progress, notes, bookmarks or ratings; 1 community post. No duplicate or short
  Python course on the site, so nothing to retire.
- **Research (24 Dec 2026):** Python 3.15 (9 Oct 2026, 3.15.3 current): UTF-8 default encoding, `lazy import`,
  `frozendict`, `sentinel`, the profiling package; 3.14: t-strings, deferred annotations, supported free-threaded
  build; 3.10 end of life (Oct 2026). Current PyPI releases of uv (0.14), pytest, Ruff, mypy, httpx, Pydantic, Typer,
  boto3, moto, the Azure SDK, google-cloud-storage, anthropic and openai; the lab stack was installed and run on 3.15.3.
- **Improved:**
  - **Practical, not academic:** every language topic is taught on operations data (inventories, logs, configs, API
    responses), and one toolkit, `opsctl`, grows lab by lab into a tested, packaged CLI with a container and CI.
  - **Modern tooling first:** uv for Python versions, projects and lockfiles (pip and venv still explained); Ruff,
    mypy, pytest with mocks; httpx with timeouts, pagination and retries; Pydantic at the edges.
  - **Three clouds without an account:** boto3 against moto, Azure and Google Cloud clients behind one interface and
    tested with injected fakes; keyless credentials (roles, managed identities, ADC, OIDC from CI) taught throughout.
  - **AI the safe way:** the Anthropic and OpenAI SDKs, structured output validated with Pydantic, tool calling, cost
    and human review; the AI lab has an offline `--fake` mode, a real key is optional.
  - **Shared family `python.01`-`.33`** (registry wm-content #94), course-neutral, replacing the never-written
    `core-python.01`-`.07` plan; reused as written: `core-python.08`, `az-dev.01`, `core-ai.03`, `core-ai-risk.02`.
  - **10 sections, 39 lessons, 13 labs, 10 quizzes**, labs in the learner's own GitHub Codespace. Not an exam course:
    no mock-test pack. English only, `course_title: ""` on every job. ₹129 (medium, 35-50 lessons) once every
    lesson has its video.

### Course build: Cloud Computing Fundamentals (`cloud-computing-fundamentals`) · improved before building (v79)

Owner (24 Dec, wave 9: "Next 5"): build row 44 of `docs/curriculum-resume.md` end to end and publish it, written in
the session (no API key). Tracker: "Course build: Cloud Computing Fundamentals" (CB44-xx). Brief: `docs/briefs/cb44.md`.

- **What was there:** a Coming-soon course with no sections, lessons, enrolments, orders or learner records
  (`course_learner_records`, run 51498095535). Nothing to replace or retire; the content is simply added.
- **Research (24 Dec 2026):** NIST SP 800-145 for the definition; the three providers' current free offers (AWS Free
  plan with up to US$200 credits for 6 months for accounts since 15 July 2025; Azure free account US$200 for 30 days
  plus 12-month and always-free services; Google Cloud US$300 for 90 days plus Free Tier) and current names (Microsoft
  Entra ID, Microsoft Foundry, Microsoft Fabric, Gemini Enterprise Agent Platform, Cloud Run functions, Google Cloud
  Observability, Infrastructure Manager; AWS App Runner closed to new customers). Notes in wm-content
  `generator/inputs/research/cloud-computing-fundamentals.md`.
- **Improved:**
  - **Vendor-neutral, three clouds side by side.** Each idea is taught once, then named on AWS, Azure and Google Cloud
    in the same order; no single-vendor framing.
  - **Reuse first:** 18 lessons reused as written, chosen because their scripts are already vendor-neutral
    (`gcp-cdl.01/.02/.05/.06/.08/.09/.23/.24/.38/.42`, `aws-core.05`, `core-security.01/.02/.03/.05/.08`,
    `core-containers.01`, `core-obs.01`). New shared family `cloud-fund.01`-`.29` (registry wm-content #91) only
    for the gaps: the definition, how providers work, serverless, shared responsibility on three clouds, regions,
    DR, free tiers, hierarchies, tools, and one comparison lesson per building block, pricing, cost control,
    monitoring, IaC, well-architected frameworks, choosing a cloud and careers.
  - **12 sections, 47 lessons, 12 quizzes, 8 optional labs** in free accounts (two any-cloud, AWS VM, Cloud Run,
    Azure static website, Azure VNet, AWS IAM, three-calculator estimate), each with cost note and clean-up.
  - Not an exam course: no mock-test pack. English only, `course_title: ""` on every job. ₹129 (medium, 35-50
    lessons) once every lesson has its video.

### Course build: Google Cloud Professional Cloud Architect Exam Prep (`google-cloud-professional-cloud-architect`) · improved before building (v82)

Owner (24 Dec, wave 9: "Next 5"): build row 36 of `docs/curriculum-resume.md` end to end and publish it, written in
the session (no API key). Tracker: "Course build: Google Cloud Professional Cloud Architect Exam Prep" (CB41-xx).
Brief: `docs/briefs/cb41.md`.

- **What was there:** a Coming-soon course with 50 legacy lessons (no videos, none shared), 7 quizzes and no labs; 93
  active enrolments (92 manual, 1 free from a ₹0 order), no money taken and no learner records
  (`course_learner_records`, run 51498221629). So the old lessons are replaced on the safe import path (backup, dry
  run, then `replace` for this course only); everyone enrolled keeps access and the count is checked after. No PCA
  mock pack existed: a new one is written.
- **Exam research (24 Dec 2026):** the standard and renewal exam guides, the renewal FAQ, the four v6.1 case studies
  and the certification page (cloud.google.com/learn/certification/cloud-architect), transcribed to wm-content
  `generator/inputs/exam-guides/google-cloud-professional-cloud-architect.md`. Six sections: designing and planning
  ~25%, managing and provisioning ~17.5%, security and compliance ~17.5%, technical and business processes ~15%,
  managing implementation ~12.5%, solution and operations excellence ~12.5%. 2 hours, 50-60 questions, US$200,
  English and Japanese, valid 2 years; 2 of the 4 case studies per exam (Altostrat Media, Cymbal Retail, EHR
  Healthcare, KnightMotives Automotive), 20-30% of questions. Renewal: 1 hour, 25 questions, US$100, one generative AI
  case study. **Current state taught:** the Well-Architected Framework (six pillars) as a key requirement; Gemini
  Cloud Assist; Gemini Enterprise Agent Platform (the guide's "Agent Builder"), Agent Platform Pipelines and Model
  Garden; Gemini Notebook (the guide's "NotebookLM"); Migration Center; Model Armor; Chrome Enterprise Premium;
  Private Service Connect; chaos engineering; CSEK retiring in favour of CMEK.
- **Improved:**
  - **Built on the shared Google Cloud library.** 56 of 100 lessons are reused as written (`gcp-core.*`,
    `gcp-ace.*`, `gcp-cdl.*`, `gcp-start.*`, `gcp-iam.01`, `gcp-security.*`, `gcp-ops.*`, `gcp-ai.*`, `core-exam.*`,
    `core-cicd.03` and nine CB11 lessons). CB41 owns `gcp-pca.*`: 36 course-neutral architect lessons the library
    lacked (Well-Architected Framework, requirements and KPIs, trade-offs and workload disposition, HA, DR, scale,
    compute choices, GKE architecture, data processing, moving data, hybrid connectivity, global front ends, network
    security at scale, Migration Center, migration tools, licensing, AI in workflows, ML pipelines, training and
    serving, separation of duties, encryption choices, remote access, VPC Service Controls, compliance, residency,
    audit logs, testing, RCA, service catalogues, stakeholders and change, Apigee, developer tools and emulators,
    calling Google APIs, operational excellence, support, reliability testing), registered in wm-content
    `gcp-shared.md` (#93). Eight course-only lessons: the exam, reading a case study, one lesson per case study, and
    two final reviews.
  - **A case-study section**: each official case study gets an 8-minute lesson mapping its requirements to designs,
    with worked exam-style questions; the case-study quiz and both practice exams include case-study questions.
  - **Follows the guide's six sections** in 15 sections, 100 lessons, ₹149 by the size rule.
  - **Labs in the learner's own project** (10), each with clean-up: lab project, regional MIG, Cloud Run traffic
    split, bucket retention and lifecycle, load balancer with Cloud Armor, Gemini and Vision calls, CMEK with
    impersonation, Sensitive Data Protection, Pub/Sub emulator with Terraform, uptime check, alerting and an SLO.
    Organization-level controls are taught, not required.
  - **Mock tests:** a new `google-cloud-professional-cloud-architect` pack, two practice exams of 50 questions by
    section weight (13/9/9/7/6/6) with case-study questions, written in the session, independent accuracy review,
    linked to the course.
  - **English only**, `course_title: ""` on every job. Published at ₹149 once every lesson has its video.

### Course build: Google Cloud Associate Cloud Engineer Exam Prep (`google-cloud-associate-cloud-engineer`) · improved before building (v78)

Owner (24 Dec, wave 8: "Okay work on next 5 courses"): build row 35 of `docs/curriculum-resume.md` end to end and
publish it, written in the session (no API key). Tracker: "Course build: Google Cloud Associate Cloud Engineer Exam
Prep" (CB40-xx). Brief: `docs/briefs/cb40.md`.

- **What was there:** a Coming-soon course with 125 legacy lessons (App Engine-heavy, no videos, none shared), 9
  quizzes and no labs; 93 active enrolments (90 manual, 3 free from ₹0 orders), no money taken and no learner records
  (`course_learner_records`, run 51482335113). So the old lessons are replaced on the safe import path (backup, dry
  run, then `replace` for this course only); everyone enrolled keeps access and the count is checked after. No ACE
  mock pack existed: a new one is written.
- **Exam research (24 Dec 2026):** the standard and renewal exam guides and the certification page
  (cloud.google.com/learn/certification/cloud-engineer), transcribed to wm-content
  `generator/inputs/exam-guides/google-cloud-associate-cloud-engineer.md`. Four sections: setting up a cloud solution
  environment ~20%, planning and implementing ~30%, ensuring successful operation ~30%, configuring access and
  security ~20%. 2 hours, 50-60 multiple-choice and multiple-select questions, US$125, English, Japanese, Spanish and
  Portuguese, valid 3 years; renewal exam 1 hour, 20 questions, US$75. **Current state taught:** the role is now
  "supported by AI tooling" (Gemini Cloud Assist, Gemini CLI, Antigravity, Application Design Center); Agent Runtime
  on Gemini Enterprise Agent Platform (formerly Vertex AI Agent Engine) and Agent Platform Workbench (formerly Vertex
  AI Workbench); Cloud Run functions (formerly Cloud Functions); Cloud NGFW policies with secure Tags; Hyperdisk;
  AlloyDB, Managed Service for Apache Kafka, NetApp Volumes, Managed Lustre; Database Center; Cloud Hub and
  Personalized Service Health; Workforce Identity Federation; Fabric FAST and Config Connector. Deployment Manager is
  out (end of support 31 March 2026).
- **Improved:**
  - **Built on the shared Google Cloud foundation.** CB38 owns `gcp-core.*` (36 lessons, registry wm-content #80),
    which already teach most associate tasks hands-on; ACE lists 35 of them with its own exam tags. CB40 owns
    `gcp-ace.*`: 23 course-neutral lessons with ACE depth the foundation leaves out (gcloud in depth, Cloud Identity
    administration, Workforce Identity Federation, quotas, Cloud Asset Inventory, images, VM Manager, GPUs and TPUs,
    kubectl and node pools, Pod autoscaling, notebooks, file storage, loading data, database and BigQuery/Dataflow
    operations, Kafka and Memorystore, Database Center, network operations, diagnostics, IAM troubleshooting,
    service agents, Fabric FAST). Also reused: `gcp-start.*`, `gcp-iam.01`, `gcp-security.01`, `gcp-ops.04`-`.07`,
    `gcp-ai.07`/`.10`, six `k8s-core.*`, `core-exam.*`, and five CB11 and two CB2 lessons (metrics scopes, IaC,
    Cloud Workstations, AI tools for DevOps, traffic splitting, Gemini Cloud Assist investigations, Agent Runtime).
    Three course-only lessons: the exam overview and two section reviews.
  - **Follows the guide's four sections** in 17 sections, about 80 lessons, ₹149 by the size rule.
  - **Built in two steps**, as CKA: a reused lesson is listed once its `meta.json` is on `main`; the `gcp-ace.*`
    lessons are written first, quizzes and labs once every section is complete.
  - **Labs in the learner's own project** (free trial credit or a small budget), each with clean-up: about 14, from
    gcloud configurations to VMs, MIGs, GKE, Cloud Run, storage, Cloud SQL, networking, Terraform, logging,
    monitoring and IAM. Organization-level steps (org policies, Cloud Identity) are shown, not required: a new
    free-trial account may get a standalone organization, but not every learner has one or the rights to change it.
  - **Mock tests:** a new `google-cloud-associate-cloud-engineer` pack, two practice exams of 50 questions by section
    weight (10/15/15/10), written in the session, independent accuracy review, linked to the course.
  - **English only**, `course_title: ""` on every job. Published at ₹149 once every lesson has its video.
### Course build: Cloud and AI Security Engineer (SC-500) Exam Prep (`microsoft-azure-security-technologies`, was AZ-500) · improved before building (v77)

Owner (24 Dec, wave 8: "Okay work on next 5 courses"): build CB36 end to end, written in this session (no API key),
render by hand and publish once every lesson has its video. Tracker: "Course build: Cloud and AI Security Engineer
(SC-500) Exam Prep" (CB36-xx). Brief `docs/briefs/cb36.md`. Models: CB28 (AZ-401, v66), CB26 (AZ-104, v65).

- **What is live** (`course_learner_records`, run 51482293721): Coming soon, ₹3,000, 5 sections, 42 old AZ-500 lessons
  (no videos, none shared), 9 quizzes, 19 labs; **288 enrolments** (287 manual, 1 free); orders: one ₹0 FREE and two
  Razorpay orders that were created but never paid (no money taken); no lesson progress, bookmarks, notes, ratings,
  posts, quiz attempts or lab progress. Under "Same rule for all" the old lessons are replaced on the safe import path
  (Blob backup, dry run, then apply) and all 288 keep access at no charge; the enrolment count is checked afterwards.
- **Exam research (24 Dec):** **AZ-500 and Azure Security Engineer Associate retired on 31 Aug 2026.** The successor is
  **SC-500 "Implementing End-to-End Security Controls for Cloud and AI Workloads"** (Microsoft Certified: Cloud and AI
  Security Engineer Associate; beta May 2026, generally available since about July 2026; study guide updated 30 Nov
  2026): identity, access and governance 20–25%, storage, databases and networking 25–30%, compute (including AI)
  20–25%, security posture 20–25%; 120 minutes, pass 700, ten languages, free Practice Assessment. Transcribed to
  wm-content `generator/inputs/exam-guides/microsoft-azure-security-technologies.md`. New against AZ-500: AI security
  (AI gateway in API Management for Microsoft Foundry, Foundry guardrails for agents, Defender for AI Services and the
  Data and AI security dashboard, Microsoft Entra Agent ID and Conditional Access for agents, blast radius in Defender
  XDR, Purview DSPM for AI, SharePoint oversharing, Copilot Studio runtime protection, agents in the Microsoft 365
  admin center), Microsoft Entra Private Access, Azure Virtual Network Manager, Defender EASM, Azure Machine
  Configuration and Microsoft Security Copilot. Current state taught: Sentinel's Azure portal experience retires on 31
  Mar 2027 (Defender portal), the Log Analytics agent is retired (Azure Monitor Agent), Qualys VA retired (Defender
  Vulnerability Management), Azure Disk Encryption is scheduled to retire (encryption at host).
- **Improved:**
  - **Same slug, retitled** "Cloud and AI Security Engineer (SC-500) Exam Prep" (enrolments and search stay); the
    first lesson explains that AZ-500 retired and what SC-500 adds; the page says "replaces AZ-500".
  - **20 sections following the four skill areas, 96 lessons (₹149 band):** 59 **new shared lessons
    `azure-sec.01–.59`** registered in wm-content `generator/inputs/azure-shared.md` (#83), course-neutral for later
    Azure and security courses; 5 course-only lessons (the exam, four scenario reviews); 32 reused library lessons
    (`az-core`, `az-admin`, `az-devops`, `az-ai`, `core-security`, `core-exam`) instead of duplicates.
  - **14 labs** in the learner's own subscription (resource group `rg-sc500-labs`), each with a cost note and clean-up;
    expensive services (Azure Firewall, VPN gateways, WAF_v2, Front Door Premium, EASM, Security Copilot capacity) are
    taught but never deployed in a lab; paid Defender plans are switched on only where a lab says so and off again in
    clean-up. 20 quizzes of 10.
  - **Mock pack `cloud-and-ai-security-engineer-sc-500` (new; no AZ-500 pack existed):** two practice exams of 50
    by domain weight (11/14/12/13), 120 minutes, 70% to pass, written in the session, independent accuracy review,
    `import_mock_tests`, course linked to the certification.

### Course build: Google Cloud Foundation (`google-cloud-foundation`) · improved before building (v76)

Owner (24 Dec, wave 8: "Okay work on next 5 courses"): build row 33 of `docs/curriculum-resume.md` end to end in its
own session (brief `docs/briefs/cb38.md`), **written in the session, no API key**, rendered by hand-dispatched runs and
published by size. Tracker: "Course build: Google Cloud Foundation" (CB38-xx).

- **What was there:** a Coming-soon shell with no sections or lessons (`course_learner_records` run 51482293946: ₹0,
  0 enrolments, 0 orders, no progress), so the import simply fills it; nothing is replaced.
- **Not an exam course:** a hands-on foundation that the Cloud Digital Leader (CB39) and Associate Cloud Engineer
  (CB40) courses build on. The **Associate Cloud Engineer guide v4.0** (live 30 Jun 2026) was used as the scope check,
  so CB40 can list the shared lessons with its own exam tags.
- **Current state taught (read 24 Dec on cloud.google.com):** Container Registry is gone (Artifact Registry);
  `gcloud storage` replaces gsutil; Compute Engine customer-supplied encryption keys deprecated (Jun 2026, shutdown Jun
  2027), NVIDIA P100 shut down (Sep 2026), P4 and T4 deprecated (Aug 2026); CMEK can be added to existing disks without
  downtime (Dec 2026); C4/N4 use Hyperdisk only; GKE Autopilot recommended, Policy Controller deprecated (Dec 2026);
  Cloud Run services, jobs and worker pools with request- or instance-based billing; Cloud Run functions (was Cloud
  Functions); Cloud NGFW policies with secure tags; deny policies, principal access boundaries and Privileged Access
  Manager; Gemini Cloud Assist (investigations need Premium Support since Apr 2026), Cloud Hub and Personalized Service
  Health; Gemini Enterprise Agent Platform (was Vertex AI).
- **Shape:** 10 sections, **47 lessons**: 36 new shared `gcp-core.*` lessons (registry wm-content
  `generator/inputs/gcp-shared.md`, #80, written course-neutral; CB39's concept lessons are `gcp-cdl.*`), 2 course-only
  lessons (start here; reference architecture and next steps) and 9 reused (`gcp-start.01`/`.02`, `gcp-iam.01`,
  `gcp-ops.04`/`.05`, `gcp-security.01`/`.02`, `core-containers.01`, `k8s-core.01`). **17 labs** in the learner's own
  lab project with Cloud Shell, a budget alert from the first lab, e2-micro VMs, and a clean-up step in each (load
  balancers and the GKE cluster deleted the same day); **10 quizzes** (100 questions). Price **₹129** (35–50 lessons).
- **Quality:** commands checked against the current gcloud reference (no Google Cloud account in this sandbox, so labs
  are desk-checked, not run); two independent reviews split by sections; every reused lesson's job checked for
  `course_title: ""`.
### Course build: Google Cloud Digital Leader Exam Prep (`google-cloud-digital-leader`) · improved before building (v75)

Owner (24 Dec, wave 8: "Okay work on next 5 courses"): build row 34 of `docs/curriculum-resume.md` end to end and
publish it, written in the session (no API key). Tracker: "Course build: Google Cloud Digital Leader Exam Prep"
(CB39-xx). Brief `docs/briefs/cb39.md`. Models: CB20 (Generative AI Leader), CB29 (CLF-C02).

- **What is live** (`course_learner_records`, run 51482346695): Coming soon, ₹1,500, 16 sections, 42 old lessons (no
  videos, none shared), 8 quizzes, 8 labs; **9 enrolments** (all manual); **0 orders**; 1 lesson-progress row
  (1 learner); 3 community posts (1 learner, course-level); no bookmarks, notes, ratings, quiz attempts or lab progress.
  No CDL mock pack exists. No second CDL course to retire.
- **Decision (owner's standing rule "Replace; tiny progress is fine"):** no money taken and no real progress, so the
  old lessons are replaced on the safe import path (`replace` + `clear_progress`, Blob backup first); all 9 keep
  access at no charge; enrolments checked afterwards.
- **Exam research (24 Dec 2026):** the exam guide **launched 12 Aug 2026** (transcribed to wm-content
  `generator/inputs/exam-guides/google-cloud-digital-leader.md`): six sections, Digital transformation ~18%, Data
  transformation ~18%, AI ~18%, Modernize infrastructure and applications ~18%, Trust and security ~18%, Scaling with
  operations ~10%. 90 minutes, 50-60 questions, US$99, five languages, valid 3 years; a 20-question renewal exam.
  **New in this guide:** agentic AI, AI Hypercomputer, data-quality dimensions, LLM attacks, Google Threat Intelligence,
  Google Security Operations, AI Protection, Model Armor, digital sovereignty, Dynamic Workload Scheduler.
  **2026 names:** Agent Platform (Vertex AI), Managed Service for Apache Spark (Dataproc), **Data Studio** (Looker
  Studio was renamed back in April 2026), Google Security Operations (Chronicle), Cloud Run functions.
- **Improved:**
  - **One shared Google Cloud library for wave 8.** wm-content `generator/inputs/gcp-shared.md` (#81, created by this
    session) gives families `gcp-core.*` (CB38, hands-on), `gcp-cdl.*` (CB39, concept and business view) and
    `gcp-ace.*` (CB40). CB39 writes 45 course-neutral `gcp-cdl.*` lessons that the foundation and ACE courses can list
    before their hands-on lessons.
  - **Follows the guide.** 15 sections, 60 lessons (45 new shared, 4 course-only: exam overview, 2026 names and study
    kit, two final reviews; 11 reused: `core-exam.02/.06/.07`, `core-ai.01`, `core-security.02/.05`,
    `gcp-ai.06/.07/.08/.10`, `gcp-start.02`), 10 labs, 15 quizzes.
  - **Labs that cost nothing or cents:** Gemini Notebook, gcping and the locations page, the BigQuery sandbox (no
    card), Data Studio, Google AI Studio, three document labs, and three short console labs in a trial project with a
    budget alert and clean-up (Cloud Run hello sample, IAM and audit logs, budgets and the pricing calculator).
  - **Mock tests:** a new `google-cloud-digital-leader` pack, two 55-question practice exams in 90 minutes by the
    guide's weights (10/10/10/10/10/5), written in-session, independent accuracy review, linked to the course.
  - **English only**, `course_title: ""` on every job. Published at ₹149 (over 50 lessons) once every lesson has its
    video.

### Course build: Azure AI Cloud Developer (AI-200) Exam Prep (`microsoft-certified-azure-developer-associate`, was AZ-204) · improved before building (v74)

Owner (24 Dec, wave 8: "Okay work on next 5 courses"): build CB37 end to end, written in this session (no API key),
replace the old AZ-204 lessons, write an AI-200 mock pack, render by hand and publish once every lesson has its video.
Tracker: "Course build: Azure AI Cloud Developer (AI-200) Exam Prep" (CB37-xx). Brief `docs/briefs/cb37.md`. Models:
CB26 (AZ-104), CB19 (AI-103).

- **What is live** (`course_learner_records`, run 51482348141): Coming soon, ₹2,000, 7 sections, 45 old AZ-204 lessons
  (no videos, none shared), 10 quizzes, 5 labs; **308 enrolments** (307 manual, 1 free); **1 order, ₹0 (FREE)**; lesson
  progress 1 row from 1 learner; no bookmarks, notes, ratings, quiz attempts or lab progress. **Decision (owner's
  standing rule, 23 Dec: "Replace; tiny progress is fine"):** no money taken and 1 learner with progress, so the old
  lessons are replaced on the safe import path (Blob backup first, `clear_progress`, dry run, then apply); all 308 keep
  access at no charge; the enrolment count is checked afterwards.
- **Exam research (24 Dec):** **AI-200 "Developing AI Cloud Solutions on Azure"** (Microsoft Certified: Azure AI Cloud
  Developer Associate) is current; **AZ-204 and its renewal are retired** (the AZ-204 certification page says so).
  Study guide updated 30 Nov 2026: containers 20–25%, AI solutions with Azure data services 25–30%, connect to and
  consume Azure services 20–25%, secure, monitor and troubleshoot 20–25%. 120 minutes, pass 700, Python named in the
  audience profile, renew yearly for free. New against AZ-204: vector search in Cosmos DB for NoSQL, pgvector and RAG
  in PostgreSQL flexible server, Azure Managed Redis vector indexing, KEDA in Container Apps, AKS manifests,
  OpenTelemetry. Taught as current: Azure Managed Redis (Azure Cache for Redis retires 30 Sep 2028; Enterprise tiers
  31 Mar 2027), Functions Flex Consumption (Linux Consumption retires 30 Sep 2028), the Python v2 programming model,
  the Azure Monitor OpenTelemetry Distro. Transcribed to wm-content `generator/inputs/exam-guides/<slug>.md`.
- **Improved:**
  - **Renamed** to "Azure AI Cloud Developer (AI-200) Exam Prep"; the slug stays (links and enrolments keep working).
  - **15 sections following the four skill areas**: start here (SDKs and credentials); images and ACR; App Service
    containers; Container Apps and KEDA; AKS; Cosmos DB for NoSQL; vector search and change feed; PostgreSQL and
    pgvector; Azure Managed Redis; Service Bus; Event Grid; Azure Functions; Key Vault and App Configuration;
    OpenTelemetry and KQL; exam review.
  - **57 lessons (₹149 band):** 31 **new shared developer-depth lessons `az-dev.*`** (course-neutral,
    registered in wm-content `generator/inputs/azure-shared.md`), 3 course-only (exam intro and two scenario
    reviews), and 23 reused library lessons instead of duplicates: `core-exam` (5), `az-core.01/.28`, CB26's
    `az-admin.25/.27/.28/.43` (ACR, Container Apps, App Service plans, KQL), CB28's `az-devops.25/.26/.28/.29`
    (managed identities, Key Vault, Application Insights, App Configuration), CB27's `az-arch.05` (messaging
    compared), `k8s-dev.02`, `k8s-core.04/.32`, `core-ai.07/.08` (embeddings, RAG) and `core-obs.04`.
  - **12 labs that cost cents** in the learner's own subscription (East US, Cloud Shell with Python, resource
    group `rg-ai200-labs`), each with a cost note and clean-up; serverless or burstable tiers only (Cosmos DB
    serverless, PostgreSQL Burstable B1ms, AKS Free tier with one small node, Service Bus Standard deleted at the end).
  - **New mock pack `azure-ai-cloud-developer-ai-200`** (no AZ-204 pack existed): 2 × 50 questions by skill-area weight,
    written in the session, independent accuracy review, `import_mock_tests`, course linked.
  - Written in the session in the generator's formats (dry-run prompts answered here and by one subagent at a time,
    saved through `tools/ingest_answers.py`); two other agents review, split by sections. **English only**; renders
    dispatched by hand; **₹149** once every lesson has its video.

### Course build: Kubernetes: Zero to Pro (`kubernetes-for-beginners`) · improved before building (v73)

Owner (23 Dec, wave 7: "take more 5 course"): build row 37 of `docs/curriculum-resume.md` end to end in its own
session (brief `docs/briefs/cb31.md`), **written in the session, no API key**, rendered by hand-dispatched runs and
published by size. Tracker: "Course build: Kubernetes: Zero to Pro" (CB31-xx).

- **What was there:** a Coming-soon course with 6 sections, 32 placeholder lessons (no video), 1 quiz, 0 labs.
  Learner records (run 51433571181): 173 active enrolments (172 manual, 1 free), one ₹0 FREE order, and no lesson
  progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress. Under the owner's rule ("Replace; tiny
  progress is fine") the old lessons are **replaced** on the safe import path (backup first); everyone enrolled keeps
  access at no charge, and the enrolment count is checked afterwards.
- **Current state taught (read 23 Dec on kubernetes.io):** Kubernetes **v1.38** (16 Dec 2026; 1.35–1.37 still
  patched). Recent changes the lessons use: in-place Pod resize (GA 1.35) and Pod-level resources and resize (GA 1.38);
  sidecar containers (GA); user namespaces (GA 1.36); image volumes (GA 1.36); Metrics API `metrics.k8s.io/v1` (GA
  1.37, v1alpha1 removed 1.38); HPA scale to zero (beta 1.37); kuberc (GA 1.38); kubectl always on WebSockets and
  `/openapi/v3`; KYAML (GA 1.37). Deprecations: Service `.spec.externalIPs` (1.36, removal planned 1.43); kube-proxy
  `ipvs` mode (deprecated 1.35; nftables is the recommended replacement); kube-dns (no packages after 1.40);
  cgroup v1 (kubelet refuses it by default since 1.35); `gitRepo` volumes removed (1.36). **Ingress NGINX was retired
  in March 2026** (no more fixes; move to Gateway API or another controller; Gateway API v1.6). Kubernetes Dashboard
  is archived (Headlamp). Helm 4 is current.
- **Shape:** 10 sections, **45 lessons**: 34 new shared `k8s-core.*` lessons (registered in wm-content
  `generator/inputs/k8s-shared.md`, wm-content #73, written course-neutral so KCNA, CKA, CKAD and CKS reuse them),
  2 new library lessons (`core-containers.01`, `.02`), 2 course-only lessons (start here; production checklist and next
  steps) and 7 reused lessons (`core-containers.03`, `core-cicd.05`, `gitops-argo.01`, `k8s-security.01`, `.03`,
  and CB35's `.06` NetworkPolicy and `.23` securityContext). **18 labs** on a local **kind** cluster inside a GitHub
  Codespace (no cloud account, no card), building one small app (a web front end, an API and a Redis/Postgres back
  end) from a single Pod to a production-ready release with Helm, probes, autoscaling, NetworkPolicies and a
  troubleshooting drill; **10 quizzes** (100 questions). Price ₹129 (35–50 lessons).
- **Dependency:** `k8s-security.06` and `.23` are written by the CB35 session; if their videos are not in when this
  course's are, publishing waits for them (reported to the parent).
- **Quality:** labs are checked with kubectl v1.38 client-side and against a local API server where possible (this
  sandbox can't start kind: nested runc fails), every reused lesson's job is checked for `course_title: ""`, and two
  independent reviews split by sections.

### Course build: CKS: Certified Kubernetes Security Specialist Exam Prep (`cks-exam-prep`) · improved before building (v72)

Owner (23 Dec, wave 7): build CB35 end to end, written in this session (no API key), render by hand and publish once
every lesson has its video. Runs alongside CB31 (Kubernetes Zero to Pro), CB32 (KCNA), CB33 (CKA) and CB34 (CKAD).
Tracker: "Course build: CKS: Certified Kubernetes Security Specialist Exam Prep" (CB35-xx). Brief `docs/briefs/cb35.md`.

- **What is live** (`course_learner_records`, run 51433569213): Coming soon, ₹0, no sections, lessons, quizzes or
  labs, no enrolments, orders, progress or bookmarks. Nothing to replace or protect.
- **Exam research (23 Dec)** from the CNCF curriculum (`cncf/curriculum` `cks/README.md`, changed 11 Dec 2026) and
  the Linux Foundation exam pages: six domains, Cluster Setup 15%, Cluster Hardening 15%, System Hardening 10%,
  Minimize Microservice Vulnerabilities 20%, Supply Chain Security 20%, Monitoring, Logging and Runtime Security 20%;
  15 to 20 hands-on tasks in 2 hours, pass 67%, Kubernetes v1.37, an active CKA required, two attempts and two
  simulator sessions. Allowed documentation: Kubernetes docs and blog, Falco, etcd, bom, Cilium, Istio and the
  NGINX Ingress Controller docs. Transcribed to wm-content `generator/inputs/exam-guides/cks-exam-prep.md`.
  ingress-nginx was retired in March 2026, so the ingress lessons and lab use a maintained controller.
- **Improved:**
  - **Kubernetes shared-lessons registry** `generator/inputs/k8s-shared.md` (wm-content #69) so the five wave-7
    courses reuse instead of duplicating: `k8s-core.*` (CB31), `cloudnative.*` (CB32), `k8s-admin.*` (CB33),
    `k8s-dev.*` (CB34) and `k8s-security.*` (CB35, continuing the existing `.01–.04` from the DevSecOps course).
  - **11 sections following the six domains:** start here and the practice cluster; network policies; CIS benchmark,
    ingress TLS and node protection; RBAC and service accounts; API access and upgrades; system hardening (AppArmor,
    seccomp, footprint); pod security and admission (Pod Security Admission, ValidatingAdmissionPolicy, Gatekeeper,
    Kyverno); secrets, isolation and pod-to-pod encryption; supply chain (SBOMs, Trivy, kubesec, cosign,
    ImagePolicyWebhook); monitoring and runtime (audit logs, Falco, investigation); exam readiness.
  - **51 lessons (₹149 band):** 36 **new shared lessons `k8s-security.05–.40`**, 5 course-only lessons (exam
    introduction, practice cluster, exam technique, two domain reviews), 10 reused library lessons (exam skills,
    supply chain and the four existing `k8s-security` lessons). Exam tags on every domain lesson give **Exam tips**.
  - **17 labs** on one free practice cluster on the learner's own computer: two Ubuntu 24.04 Multipass VMs, kubeadm
    v1.36 with containerd and Cilium, Multipass snapshots to recover; an upgrade lab to v1.37 and a timed 60-minute
    mini exam across all six domains.
  - **11 quizzes** (10 questions each) and a **CKS mock pack** (two practice exams by domain weight, written in the
    session, independently reviewed, `import_mock_tests`, course linked).
  - Written in the session in the generator's formats (dry-run prompts answered here and by one subagent at a time,
    saved through `tools/ingest_answers.py`); two other agents review, split by sections. **English only**; no video
    names a course; renders dispatched by hand under the queue rule; cover in the house style (Kubernetes with Falco,
    Cilium, Trivy, Istio, etcd and containerd); **₹149** once every lesson has its video.

### Course build: CKAD: Certified Kubernetes Application Developer Exam Prep (`ckad-exam-prep`) · improved before building (v71)

Owner (23 Dec, wave 7: "take more 5 course"): fill the existing Coming-soon CKAD course end to end, refresh the
existing CKAD mock pack in place, render by hand and publish once every lesson has its video; written in this session,
no API key (decision of 22 Dec). Tracker: "Course build: CKAD" (CB34-xx). Brief `docs/briefs/cb34.md`.

- **What is live:** an empty Coming-soon shell at ₹0 (0 sections, lessons, enrolments, orders or progress;
  `course_learner_records`, 23 Dec), so nothing is replaced. The mock pack `kubernetes-ckad` has 2 × 40 questions.
- **Exam research (23 Dec):** CNCF CKAD curriculum v1.37 (github.com/cncf/curriculum) and the Linux Foundation page
  and docs, transcribed into wm-content `generator/inputs/exam-guides/ckad-exam-prep.md`: Application Design and Build
  20%, Application Deployment 20%, Application Observability and Maintenance 15%, Application Environment,
  Configuration and Security 25%, Services and Networking 20%; 15-20 performance-based tasks in 2 hours on Kubernetes
  v1.37, pass 66%, US$445 with a retake and two Killer.sh sessions. Current state taught: native sidecar containers,
  EndpointSlices instead of the deprecated Endpoints API, Helm 4, Pod Security Admission, and the March 2026
  retirement of the community Ingress NGINX controller (the Ingress API stays; Gateway API is the successor).
- **Improved:**
  - **One wave, one set of Kubernetes lessons.** Five sessions build Kubernetes courses at once, so the shared keys
    are registered in wm-content `generator/inputs/k8s-shared.md` before writing (#69, #71, #74). CKAD writes the
    application-developer family `k8s-dev.01`-`.18` (exam-speed kubectl, images with Docker and Podman, workload
    choice, Jobs and CronJobs in depth, multi-container patterns, blue/green, canary, Helm charts, Kustomize overlays,
    inspecting apps, kubectl debug, deprecated manifests, ConfigMaps and Secrets in depth, quotas, Service
    troubleshooting, Ingress rules) and reuses 30 `k8s-core.*` introductions from CB31 and 7 `k8s-security.*`
    lessons from CB35 (RBAC, service accounts, API access, securityContext, Secrets, NetworkPolicies) instead of
    writing developer copies.
  - **15 sections, one or two per domain competency group, 66 lessons** (21 written here: 18 shared, 3 course-only:
    the exam and two timed drills), **15 labs on a free kind cluster** on the learner's computer (a second kind
    cluster with Calico for NetworkPolicies), each an exam-style task with a check, ending in a 40-minute mini mock
    exam; 15 quizzes of 10. Large course: **₹149** by the owner's size band.
  - **Imported only when the shared lessons exist:** the course lists CB31's and CB35's lessons by key; its import
    waits until they are on wm-content `main`, so no placeholder lesson is ever created.
  - **Mock pack refreshed in place** (no duplicate): both 40-question exams checked against curriculum v1.37 and
    current Kubernetes, reviewed independently, re-imported with `import_mock_tests`, linked to this course.

### Course build: Agentic DevOps Engineer Expert (AZ-401) Exam Prep (`designing-and-implementing-microsoft-devops-solutions`, was AZ-400) · improved before building (v66)

Owner (23 Dec, wave 6: "Add more course like start work"): build CB28 end to end, written in this session (no API
key), render by hand and publish once every lesson has its video. Tracker: "Course build: Agentic DevOps Engineer
Expert (AZ-401) Exam Prep" (CB28-xx). Brief `docs/briefs/cb28.md`. Models: CB21 (v57), CB18 (AI-901).

- **What is live** (`course_learner_records`, run 51351718934): Coming soon, ₹8,000, 12 sections, 109 old AZ-400
  lessons (no videos, none shared), 9 quizzes, 0 labs; **106 enrolments** (105 manual, 1 free); orders: one ₹0 FREE
  and one cancelled Razorpay order (no money taken); no lesson progress, bookmarks, notes, ratings, posts, quiz attempts
  or lab progress. Under "Same rule for all" the old lessons are replaced on the safe import path (Blob backup, dry
  run, then apply) and all 106 keep access at no charge; the enrolment count is checked afterwards.
- **Exam research (23 Dec) changed the target:** Microsoft retires **AZ-400 and DevOps Engineer Expert on 1 Feb
  2027**. The successor is **AZ-401 "Designing and Implementing Microsoft Agentic DevOps Solutions"** (Microsoft
  Certified: Agentic DevOps Engineer Expert), still **beta** on 23 Dec (English only, beta results after go-live, no
  Practice Assessment, general availability planned for December). **Decision (owner, 23 Dec, via the parent):
  "Switch to AZ-401"** on the same slug (enrolments and search stay), retitled "Agentic DevOps Engineer Expert
  (AZ-401) Exam Prep", one short lesson on the AZ-400 retirement, an AZ-401 mock pack, and the beta status said
  plainly on the course page. AZ-401 domains: processes and communications 15–20%, source control 10–15%, build
  and release pipelines 35–40%, security and compliance 15–20%, instrumentation 15–20%; pass 700. New against
  AZ-400: GitHub Copilot across the lifecycle, the Azure DevOps and GitHub MCP servers, instructions, custom agents
  and skills, GitHub Agentic Workflows, Azure SRE Agent, the Azure Copilot Observability Agent, Copilot agent logs,
  Git worktrees and hooks, Azure DevOps → GitHub migration. Current facts taught (research notes with sources):
  Copilot coding agent is now **Copilot cloud agent**; premium requests became **AI Credits**; Agentic Workflows GA
  (Oct 2026); Azure SRE Agent GA (Mar 2026, billed in Azure Agent Units); the remote Azure DevOps MCP server GA (Aug
  2026, needs a Microsoft Entra-backed organization); the Observability Agent core GA with Azure Monitor issues in
  preview (billed in Azure Agent Credits); GitHub Enterprise Importer takes classic PATs only.
- **Improved:**
  - **16 sections following the five domains:** start here; flow of work and metrics; docs and agentic development
    (wikis, instructions, MCP); branching and rules for Copilot; repositories (traceability, hooks, recovery,
    migration); Azure Pipelines YAML; GitHub Actions, runners and AI-written pipelines (Agentic Workflows); packages
    and testing; deployments; IaC, configuration and pipeline maintenance; identity; secrets; scanning; monitoring;
    operating with AI agents; final review.
  - **100 lessons (₹149 band):** 30 **new shared lessons `az-devops.01–.30`** (Azure DevOps services, Boards,
    Repos, Pipelines, agents, Artifacts, tests, GHAzDO, Defender DevOps security, and general Azure lessons for
    managed identities, Key Vault, App Configuration flags, Application Insights and configuration management),
    registered in wm-content `generator/inputs/azure-shared.md` with CB26/CB27/CB30; 31 course-only lessons (the
    AZ-401-specific and agentic topics); 33 reused library lessons (GitHub Actions, GHAS, Copilot, Git, CI/CD,
    DevSecOps, exam skills) and **6 sibling Azure lessons** (CB30 `az-core.30/.33`, CB26 `az-admin.18/.27/.29/.43`)
    instead of duplicates, added when they reach main (until then 94).
  - **15 labs** on one practice app (`az401-app` on GitHub, project `az401-lab` in a free Azure DevOps organization,
    resource group `rg-az401-labs`), each with a cost note and clean-up; Azure SRE Agent is taught but not deployed in
    a lab because it bills per agent-hour until deleted. New organizations must request the free hosted-parallelism
    grant; labs fall back to one free self-hosted agent.
  - **Mock pack `azure-devops-engineer-az-401` (new):** two practice exams by AZ-401 domain weight, written in the
    session, independent accuracy review, `import_mock_tests`, course linked. No AZ-400 or AZ-401 pack existed.
  - Written in the session in the generator's formats (dry-run prompts answered here and by one subagent at a time,
    saved through `tools/ingest_answers.py`); two other agents review, split by sections. **English only**; renders
    dispatched by hand under the queue rule; **₹149** once every lesson has its video.
### Course build: Azure Administrator (AZ-104) Exam Prep (`microsoft-certified-azure-administrator-associate`) · improved before building (v65)

Owner (23 Dec, wave 6: "Add more course like start work"): build CB26 end to end, written in this session (no API
key), refresh the existing AZ-104 mock pack, render by hand and publish once every lesson has its video. Tracker:
"Course build: Azure Administrator (AZ-104) Exam Prep" (CB26-xx). Brief `docs/briefs/cb26.md`. Models: CB21 (v57),
CB18 (AI-901).

- **What is live** (`course_learner_records`, run 51351724674): Coming soon, ₹8,000, 7 sections, 55 old lessons (no
  videos, none shared), 10 quizzes, 5 labs; **389 enrolments** (388 manual, 1 free); **1 order, ₹0 (FREE)**; no lesson
  progress, bookmarks, notes, ratings, posts, quiz attempts or lab progress. **Decision (owner, 23 Dec, "Same rule for
  all"):** no money taken and no real progress, so the old lessons are replaced on the safe import path (Blob backup
  first, dry run, then apply); all 389 keep access at no charge; the enrolment count is checked afterwards.
- **Exam research (23 Dec):** AZ-104 is current. Study guide "skills measured as of April 17, 2026" (page updated 30 Nov
  2026): five skill areas, identities and governance 20–25%, storage 15–20%, compute 20–25%, virtual networking 15–20%,
  monitor and maintain 10–15%; minor wording changes only. 100 minutes, pass 700, renew yearly for free. Platform
  changes taught as current: subnets in new VNets are private by default (API versions after 31 Mar 2026), Basic
  public IP and Basic Load Balancer retired (30 Sep 2025), Azure Disk Encryption retires 15 Sep 2028 (use encryption at
  host), NSG flow logs replaced by VNet flow logs, Azure Monitor Agent only. Transcribed to wm-content
  `generator/inputs/exam-guides/<slug>.md`.
- **Improved:**
  - **18 sections following the five skill areas**: start here; Entra users, groups, licences and SSPR; RBAC;
    subscriptions, management groups and costs; Policy, locks and tags; storage accounts; storage access; Blob and
    Files; ARM and Bicep; VMs; containers; App Service; VNets; secure access; DNS and Load Balancer; Azure Monitor and
    Network Watcher; Backup and Site Recovery; exam review.
  - **71 lessons (₹149 band):** 49 **new shared administrator-depth lessons `az-admin.01–.49`** (course-neutral,
    registered in wm-content `generator/inputs/azure-shared.md`, wm-content #52, for AZ-305, AZ-400 and later Azure
    courses), 3 course-only (exam intro and two scenario reviews), 5 reused `core-exam` lessons and **14 of CB30's
    `az-core` overviews** (regions, zones, hierarchy, CLI, RBAC, costs, Advisor, Policy, locks, tags, storage accounts
    and redundancy) instead of duplicates; the import waits for CB30's lessons on main.
  - **16 labs that cost cents** in the learner's own subscription (East US, portal and Cloud Shell, resource group
    `rg-az104-labs`), each with a cost note and clean-up. No Ultra Disks, ExpressRoute, VPN gateways, Azure Firewall,
    Application Gateway or Premium Bastion.
  - **Mock pack `azure-administrator-az-104` refreshed in place** (2 × 50 questions by skill-area weight): checked against
    the April 2026 outline and current names, gaps filled (encryption at host, Container Apps scaling, Backup vault,
    private subnets), independent accuracy review, `import_mock_tests`, course linked.
  - Written in the session in the generator's formats (dry-run prompts answered here and by one subagent at a time,
    saved through `tools/ingest_answers.py`); two other agents review, split by sections. **English only**; renders
    dispatched by hand; **₹149** once every lesson has its video.
### Course build: Azure Solutions Architect Expert (AZ-305) Exam Prep (`microsoft-azure-architect-design`) · improved before building (v64)

Owner (23 Dec, wave 6: "Add more course like start work"): build CB27 end to end, written in this session (no API
key), render by hand and publish once every lesson has its video. Tracker: "Course build: Azure Solutions Architect
Expert (AZ-305) Exam Prep" (CB27-xx). Brief `docs/briefs/cb27.md`. Models: CB19 (AI-103), CB21 (v57).

- **What is live:** Coming soon at ₹8,000 with 15 sections, 51 old lessons (no videos, none shared), 8 quizzes, 0
  labs; **317 enrolments** (316 MANUAL, 1 FREE), **1 order (PAID/FREE, ₹0 taken)**, lesson progress 1 row from 1
  learner, quiz attempts 1 row from 1 learner (`course_learner_records`, run 51351660082). No money was taken, but
  progress is not zero, so the counts went to the parent before any replace (CB27-03a). **Owner (23 Dec, v68): replace;** clear the 1 progress row and 1 quiz attempt, backup first, everyone keeps access; standing rule: only stop if real money was paid or more than about 10 learners have progress. No AZ-305 mock pack exists
  on the site: a new one is made.
- **Exam research (23 Dec):** study guide "skills measured as of 17 April 2026" (page updated 30 Nov 2026): four
  domains Design identity, governance, and monitoring solutions 25–30%, Design data storage solutions 20–25%, Design
  business continuity solutions 15–20%, Design infrastructure solutions 30–35%; the change log lists only the audience
  profile. Pass 700; no retirement date; prerequisite certification Azure Administrator Associate (AZ-104).
  Transcribed to wm-content `generator/inputs/exam-guides/<slug>.md`; current-state notes (retirements and renames)
  in `generator/inputs/research/<slug>.md`.
- **Improved:**
  - **A design course, not an admin course:** every lesson teaches how to choose between services under
    requirements (cost, administrative effort, compatibility, RTO/RPO, residency), the trade-offs and the clue words,
    so it doesn't duplicate CB26's `az-admin` how-to lessons or CB30's `az-core` overviews.
  - **Teach the current state:** Microsoft Entra (External ID instead of Azure AD B2C for new customers; Cloud Sync
    first for new hybrid deployments), Azure Managed Redis (Azure Cache for Redis retiring 2027/2028), Functions Flex
    Consumption (Linux Consumption retiring 30 Sep 2028), private subnets by default for new VNets (31 Mar 2026),
    Basic Load Balancer and public IP retired, Front Door Standard/Premium, Microsoft Fabric for new analytics (Synapse
    still supported), DMA and Azure Data Studio retired, Azure Monitor Agent.
  - **15 sections, 70 lessons:** start here and the frameworks; governance; authentication and identity;
    authorization and secrets; logging and monitoring; relational data; semi-structured and unstructured data; data
    integration and analysis; backup and DR; high availability; compute; application architecture; migrations;
    networking; final review. **64 to write** (6 new shared `az-arch.01–.06`, registered in wm-content
    `generator/inputs/azure-shared.md`, #55; 58 course-only) and **6 reused** `core-exam` lessons.
  - **9 labs that cost cents** in the learner's own subscription (Cloud Shell and portal, one resource group each,
    cost note and clean-up): governance baseline, Key Vault with RBAC and a managed identity, routed logs with an
    alert, serverless SQL with a failover group, protected blob storage, a file share backup and restore, Event Grid
    to Service Bus, a Bicep deployment stack with deny settings, hub-and-spoke with a private endpoint.
  - **New mock pack `azure-solutions-architect-expert-az-305`**: two 50-question practice exams by domain weight
    (14/11/9/16), 100 minutes, independent accuracy review, `import_mock_tests`, course linked.
  - **English only**; renders dispatched by hand under the queue rule; **₹149** (large band) once every lesson has
    its video.

### Course build: AWS Certified Cloud Practitioner (CLF-C02) Exam Prep (`aws-certified-cloud-practitioner`) · improved before building (v67)

Owner (23 Dec, wave 6: "Add more course like start work"): rebuild the existing Coming-soon CLF-C02 course end to
end, refresh the existing CLF-C02 mock pack in place, retire the short duplicate `aws-cloud-practitioner-clf-c02-prep`,
render by hand and publish once every lesson has its video; written in this session, no API key (decision of 22 Dec).
Tracker: "Course build: AWS Certified Cloud Practitioner (CLF-C02) Exam Prep" (CB29-xx). Brief `docs/briefs/cb29.md`.
Models: CB21 (v57) and CB23 (v55).

- **What is live:** Coming soon at ₹499.98, 17 sections, 130 old lessons (no videos, none shared), 9 quizzes, 46 labs;
  69 active enrolments (67 manual, 2 free); orders: 1 created and never paid, 2 paid at ₹0 (free); no lesson progress,
  bookmarks, notes, ratings, posts, quiz attempts or lab progress (`course_learner_records`, run 51351637622). No money
  taken and no progress, so the owner's rule ("Same rule for all") applies directly: replace, everyone keeps access.
  The short prep course: Coming soon, ₹0, 18 lessons, 4 quizzes, no enrolments, orders or records.
- **Exam research (23 Dec):** the CLF-C02 guide version 1.3 (29 Oct 2026; versions 1.0-1.3 since 24 Jun 2026) and the
  certification page, transcribed into wm-content `generator/inputs/exam-guides/<slug>.md`: still **CLF-C02**; 65
  questions (50 scored), 90 minutes, pass 700, US$100; Cloud Concepts 24%, Security and Compliance 30%, Cloud
  Technology and Services 34%, Billing, Pricing, and Support 12%. Current state taught: AWS Support plans are now
  Basic, **Business Support+**, Enterprise and **Unified Operations** (Developer, Business and Enterprise On-Ramp end
  1 Jan 2027); the Free Tier credits model (since 15 Jul 2025); **Amazon Quick**; Amazon Q Business closed to new
  customers (31 Jul 2026) and Q Developer IDE plugins end 30 Apr 2027 (Kiro).
- **Improved:**
  - **One section per task group of the guide** (16 sections), every lesson tagged with its domain, every task
    statement taught: start here; cloud concepts and Well-Architected; adoption, migration and economics; shared
    responsibility, compliance and governance; IAM; security services and help; deploying and operating across AZs and
    Regions; compute; databases; networking; storage; analytics and AI/ML; other services (integration, business apps,
    end-user computing, developer tools, IoT, governance); pricing and billing; support, resources and Partners; final
    review.
  - **79 lessons, mostly reused:** 47 already written (AWS shared modules, `core-exam.*`, and six Solutions Architect -
    Associate lessons placed so each one's spoken "next" topic follows it), **28 new shared foundational lessons**
    (`aws-core.03-.14`, `aws-security.07-.11`, `aws-iam.07`, `aws-compute.06`, `aws-db.05`, `aws-storage.07`, new module
    `aws-apps.01-.02`, `aws-ops.18-.19`, `aws-cost.02-.04`) registered in wm-content `aws-associate-shared.md` (#51), and
    4 course-only lessons (the exam, the service-matching drill, two final reviews). Large course: **₹149**.
  - **13 labs that cost nothing or cents**, console-first, each with a cost note and clean-up: a safe account, a
    Well-Architected Tool review, Artifact/CloudTrail/credential report, least-privilege IAM, GuardDuty sample findings
    and Trusted Advisor, a CloudFormation stack, an EC2 web server, a Lambda function, a DynamoDB table, S3 versioning
    and lifecycle, AI services in the console, SNS to SQS, and Pricing Calculator with Cost Explorer.
  - **Mock pack refreshed in place** (`aws-certified-cloud-practitioner`, no duplicate): two 65-question practice exams
    by domain weight (16/19/22/8), written in-session against guide 1.3, independently reviewed, re-imported with
    `import_mock_tests`, linked to this course.
  - **The short course is retired** (owner: "Rebuild main one, retire short one"): hidden from the catalog (archived),
    its URL redirected permanently to this course, its certification and mock links moved here; it has no learners, so
    nobody needs enrolling.

### Course build: Azure Fundamentals (AZ-900) Exam Prep (`microsoft-azure-fundamentals`) · improved before building (v63)

Owner (23 Dec, wave 6: "Add more course like start work"): rebuild the existing Coming-soon AZ-900 course end to end,
refresh the existing AZ-900 mock pack in place, retire the short duplicate `azure-fundamentals-az-900-prep`, render by
hand and publish once every lesson has its video; written in this session, no API key (decision of 22 Dec). Tracker:
"Course build: Azure Fundamentals (AZ-900) Exam Prep" (CB30-xx). Brief `docs/briefs/cb30.md`. Models: CB18 (v52) and
CB21 (v57).

- **What is live:** Coming soon at ₹8,000, 8 sections, 55 old lessons (no videos), 11 quizzes, 4 labs; 305 active
  enrolments (302 manual, 3 from ₹0 free orders); 2 lesson-progress rows (2 learners, 1 lesson) and 1 bookmark
  (`course_learner_records`, 23 Dec). No money was taken, but the progress rows mean the replace waits for the
  parent's answer (CB30-01a). The short prep course has 16 lessons and no learners or orders. The mock pack
  `azure-fundamentals-az-900` (P2-43, #123) has 2 × 45 questions written on 30 Nov.
- **Exam research (23 Dec):** the study guide (skills measured as of 20 July 2026) and the certification page,
  transcribed into wm-content `generator/inputs/exam-guides/<slug>.md`: still AZ-900; a minor update (compute and
  networking, managing and deploying, monitoring); Describe cloud concepts 25-30%, Azure architecture and services
  35-40%, Azure management and governance 30-35%; 45 minutes, pass 700, price by country (US$99 in the US). Current
  state taught: Microsoft Entra ID and Entra External ID, Defender for Cloud, Purview; **Azure Blueprints is retiring**
  (final 31 Jan 2027, replaced by template specs and deployment stacks) and the old course's Blueprints and TCO
  calculator lessons are dropped.
- **Improved:**
  - **One section per skills group of the guide** (13 sections): start here; cloud computing; benefits and service
    types; regions, zones and hierarchy; compute and app hosting; networking; storage and migration; identity, access
    and security; cost; governance; managing and deploying; monitoring; final review. Every lesson is tagged with its
    domain, and every bullet of the guide has a lesson that teaches it.
  - **53 lessons:** 5 reused (`core-exam.01/.02/.04/.06/.07`), **33 new shared Azure fundamentals lessons**
    (`az-core.01-.33`) written course-neutral for CB26 (AZ-104), CB27 (AZ-305) and CB28 (AZ-400), registered in
    wm-content `generator/inputs/azure-shared.md` (#48), and 15 course-only lessons (cloud concepts, VM resources,
    migration tools, cost factors, the pricing calculator, the exam and the final review). Large course: **₹149** by
    the owner's size band.
  - **10 labs that cost nothing or cents** in the learner's own Azure account (portal, and Cloud Shell for the CLI
    labs), each with a cost note and clean-up: budget and resource group, the hierarchy, a B1s Linux VM (deleted),
    two peered VNets, a storage account with tiers and AzCopy, RBAC with Check access, the pricing calculator and
    tags, Allowed locations policy and a delete lock, a Bicep deployment, Advisor and a Service Health alert.
  - **Mock pack refreshed in place** (no duplicate): every question checked against the July 2026 guide and current
    names, reviewed independently, re-imported with `import_mock_tests`, linked to this course.
  - **The short course is retired** (owner: "Rebuild main one, retire short one"): hidden from the catalog, its URL
    redirected permanently to this course, its certification and mock links moved here, and anyone enrolled in it
    enrolled here at no charge (no enrolment removed).
### Course build: AWS Certified Solutions Architect – Professional (SAP-C03) Exam Prep (`aws-solutions-architect-professional-exam-prep`) · improved before building (v62)

Owner (23 Dec, wave 6: "Add more course like start work"): build CB24 end to end, written in this session (no API
key), render by hand and publish once every lesson has its video. Tracker: "Course build: AWS Certified Solutions
Architect – Professional (SAP-C03) Exam Prep" (CB24-xx). Brief `docs/briefs/cb24.md`. Models: CB21 (v57), CB23 (v55).

- **What is live:** the course exists as **Coming soon** at ₹0 with **no sections, lessons, quizzes or labs, 0
  enrolments and 0 orders** (`course_learner_records`, run 51351708550). Nothing to replace, so the "Same rule for
  all" decision needs no stop: the new course simply imports. No SAP mock pack exists on the site, so a new one is made.
- **Exam research (23 Dec):** the certification page and the HTML exam guide say the exam is now **SAP-C03**: SAP-C02
  was used until 16 Nov 2026 and SAP-C03 from 17 Nov 2026. 75 questions (65 scored), 180 minutes, pass 750 of 1,000,
  US$300. Five domains: Architecture Design and Implementation Built for the Cloud 25%, Security, Compliance, and
  Governance 25%, Cost-Optimized Architecture Design 15%, Resilience, Migration, and Business Continuity 15%,
  Operational Excellence and Automation 20%. New in C03: AI/ML integration (Bedrock, AgentCore, SageMaker AI
  endpoints), responsible AI controls, VPC Lattice, IPv6, lakehouses and Clean Rooms, post-quantum cryptography, data
  residency, chaos engineering (FIS), policy as code, Bedrock evaluations, SLOs; AWS Application Migration Service is
  now AWS Transform MGN. Transcribed to wm-content `generator/inputs/exam-guides/<slug>.md`.
- **Improved:**
  - **Teach SAP-C03, not SAP-C02**; the course title becomes "AWS Certified Solutions Architect – Professional (SAP-C03)
    Exam Prep" (slug unchanged).
  - **15 sections following the five domains**: start here; multi-account identity; governance, logging and
    compliance; encryption; network architecture at scale; containers, microservices and multi-tenancy; event-driven,
    serverless and real time; data and analytics; AI and ML; cost; migration; resilience and DR; IaC and pipelines;
    observability and automation; final review.
  - **About 103 lessons, mostly reused:** 25 **new shared professional lessons `aws-arch.01–.25`** (course-neutral,
    registered in wm-content `generator/inputs/aws-associate-shared.md`, wm-content #54), 3 course-only lessons (exam
    intro and two scenario reviews), about 68 reused as written (`aws-*` library, SAA-C03 decision lessons, Security
    Specialty lessons, `core-exam`), and **7 of CB25's `aws-devops` lessons** (pipelines, scanning, deployments, IaC
    extensions, scaling, recovery) instead of duplicates; they join the outline as soon as CB25's files are on main.
  - **12 labs that cost cents** in the learner's own account (us-east-1, console and CloudShell), each with a cost
    note and clean-up: account guardrails, ABAC with session tags, Config rules, KMS rotation with SSE-KMS, a
    dual-stack VPC, ECR scanning and lifecycle, EventBridge to SQS FIFO, an Iceberg table in Athena, a Bedrock
    guardrail with invocation logging, cost categories, an FIS experiment, a Synthetics canary. No NAT gateways,
    Direct Connect, Transit Gateway attachments, DRS, database instances or SageMaker endpoints.
  - **New mock pack `aws-solutions-architect-professional`**: two 75-question practice exams by domain weight
    (19/19/11/11/15), 180 minutes, independent accuracy review, `import_mock_tests`, course linked.
  - **English only**; renders dispatched by hand; **₹149** (large band) once every lesson has its video.

### Course build: AWS Certified DevOps Engineer – Professional (DOP-C02) Exam Prep (`aws-devops-engineer-professional-exam-prep`) · improved before building (v68)

Owner (23 Dec, wave 6: "Add more course like start work"): build CB25 end to end, written in this session (no API
key), render by hand and publish once every lesson has its video. Tracker: "Course build: AWS Certified DevOps Engineer
– Professional (DOP-C02) Exam Prep" (CB25-xx). Brief `docs/briefs/cb25.md`. Models: CB21 (v57), CB24 (v62).

- **What is live:** a **Coming soon** shell at ₹0 with **no sections, lessons, quizzes or labs, 0 enrolments and 0
  orders** (`course_learner_records`, run 51351615000). Nothing to replace. The certification
  `aws-devops-engineer-professional` exists in the catalog; no DOP mock pack exists, so a new one is made.
- **Exam research (23 Dec):** DOP-C02 is current (no successor announced): 75 questions (65 scored), 180 minutes, pass
  750, US$300; six domains SDLC Automation 22%, Configuration Management and IaC 17%, Resilient Cloud Solutions 15%,
  Monitoring and Logging 15%, Incident and Event Response 14%, Security and Compliance 17%. Transcribed to wm-content
  `generator/inputs/exam-guides/<slug>.md` with a **current-state list** the course teaches: OpsWorks ended 26 May
  2024; Incident Manager closed to new customers 7 Nov 2025 (use OpsCenter / CloudWatch investigations); CodeGuru
  Security discontinued 20 Nov 2025 (use Inspector); CodeCommit generally available again; CodeStar Connections is
  CodeConnections; ECS native blue/green (Jul 2025) and linear/canary (Oct 2025); X-Ray SDK end of support 25 Feb
  2027 (OpenTelemetry); CloudTrail Lake closed to new customers 31 May 2026 (Athena over the trail's logs); Security
  Hub CSPM naming; Amazon Data Firehose.
- **Improved:**
  - **18 sections following the six domains**: start here; pipelines; build and test; deployments (EC2, Lambda,
    ECS/EKS); artifacts and images; CloudFormation and CDK; IaC at scale (StackSets, Control Tower, Account Factory);
    configuration management (Systems Manager); networking for resilience; high availability and scaling; backup and
    DR; monitoring and logging; events and automated response; troubleshooting; identity at scale; data and network
    protection; detection and audit; final review.
  - **95 lessons, mostly reused:** **33 new shared lessons `aws-devops.01–.33`** (course-neutral, registered in
    wm-content `generator/inputs/aws-associate-shared.md`, wm-content #49; 7 of them reused by CB24), 4 course-only
    lessons (exam overview, service drill, two domain reviews) and 58 reused (`aws-dev`, `aws-ops`, `aws-iam`,
    `aws-security`, `aws-net`, Security Specialty lessons, `core-exam`).
  - **Reused course-only lessons are made shared-safe:** 13 Security Specialty lessons ended with "Next, we'll look at
    …" outros in their own course order; their outros now carry a takeaway with no next pointer, and two
    references to "the lab that follows" were made generic, so they read right in both courses.
  - **15 labs that cost cents** in the learner's own account (us-east-1, console and CloudShell), each with cost and
    clean-up; 18 quizzes of 10 questions.
  - **New mock pack `aws-devops-engineer-professional`**: two 75-question practice exams by domain weight
    (17/13/11/11/10/13), about 1 in 6 multiple-answer, references on docs.aws.amazon.com and aws.amazon.com,
    independent accuracy review (no wrong keys; 10 explanation fixes), `import_mock_tests`, course linked to the
    certification.
  - **Quality gates:** two independent content reviews split by sections (1–9, 10–18), every finding fixed; validate 0
    errors, `check` 0 problems, unit tests pass, import dry run (37 new + 58 shared lessons).
  - **English only**; renders dispatched by hand under the queue rule; **₹149** (95 lessons) once every lesson has its
    video.

### Course build: Generative AI on AWS: Amazon Bedrock in Practice (`generative-ai-on-aws-bedrock`) · improved before building (v60)

Owner (23 Dec, wave 4): build row 14 of `docs/curriculum-resume.md` end to end in its own session, written in the
session with no API key, and publish once every lesson has its video. Tracker: "Course build: Generative AI on AWS:
Amazon Bedrock in Practice" (CB16-xx).

- **What was planned before:** the catalog plan said "hands-on AWS AI course that feeds AIF-C01 and AIP-C01; reuses
  core-ai, core-ai-risk, aws-ai, ai-rag, ai-agents and swaps in Bedrock labs". The live course is a Coming-soon shell
  (the old dump has no sections), so nothing is replaced; the import dry run confirms it. Not an exam course: no
  mock-test pack.
- **Improved:**
  - **Current to 23 Dec 2026, checked in the AWS docs.** Bedrock Agents became "Bedrock Agents Classic" and is closed
    to new accounts since 30 July 2026, so a learner's new account can't create one: the agent lessons and labs use
    Strands Agents and the **AgentCore harness** (`npm install -g @aws/agentcore`), and teach how Classic maps to
    AgentCore. Also current: **Managed Knowledge Bases** (recommended by AWS) next to customer-managed ones; the new
    console and Workbench; bedrock-runtime with Converse, InvokeModel and the OpenAI-compatible and Anthropic Messages
    APIs, and bedrock-mantle; Bedrock API keys; models enabled by default; service tiers; AgentCore Policy,
    Evaluations and Optimization; Automated Reasoning checks. No prices or model versions are quoted: "check the
    current pricing page / model card".
  - **10 sections, 49 lessons, 13 labs, 10 quizzes.** Start here → models and inference → calling Bedrock from code
    (Converse, streaming, tool use, structured outputs) → prompt engineering and Prompt Management → RAG with
    Knowledge Bases → agents with Strands Agents and AgentCore → Guardrails and responsible AI → evaluating models,
    RAG and agents → customising models → production security, monitoring, cost and scaling, with a capstone.
  - **Reuse:** 15 library lessons whose videos name no course (`aws-ai.04/.05/.06/.08/.09`, `core-ai.03/.05–.12`,
    `core-ai-risk.02`; renderer jobs checked: `course_title` is `""`). Not reused: `aws-ai.07` (it presents Bedrock
    Agents as open to everyone; flagged as CB16-10) and `core-ai-risk.04` (its job names another course). 34
    course-only lessons add Bedrock depth rather than repeating the reused ones.
  - **Labs in the learner's own AWS account** (us-east-1, console and AWS CloudShell, low-cost Amazon Nova models),
    building one fictional Ridgeway Gear help desk: Workbench, Converse and tool use in Python, a versioned prompt, a
    knowledge base and Python queries with filters and citations, a Strands agent and a deployed AgentCore harness, a
    guardrail, an LLM-as-a-judge evaluation, invocation logging and cost tags, and a final cost review and clean-up.
    Each lab states its cost and clean-up.
  - **Written in the session in the generator's formats** (free dry-run prompts answered by subagents, two at a time,
    saved through `tools/ingest_answers.py`); two other agents review, split by sections.
  - **English only**; renders dispatched by hand; published at **₹129** (49 lessons, the medium band) once every
    lesson has its video and the live checks pass.

### Course build: CKA: Certified Kubernetes Administrator Exam Prep (`cka-exam-prep`) · improved before building (v73)

Owner (23 Dec, wave 7): build the CKA course end to end and publish it, written in the session (no API key), refresh
the CKA mock pack in place and retire the short `kubernetes-essentials-cka-ckad` course into it. Tracker: "Course
build: CKA: Certified Kubernetes Administrator Exam Prep" (CB33-xx). Brief: `docs/briefs/cb33.md`.

- **What was there:** `cka-exam-prep` was an empty Coming-soon shell (₹0, no lessons, no enrolments). The short
  `kubernetes-essentials-cka-ckad` course is Coming soon at ₹0 with 35 lessons without videos, 9 quizzes and one free
  enrolment with no progress (`course_learner_records`, run 51433797697), so it can be retired with no loss.
- **Exam research (23 Dec 2026):** the CNCF curriculum (github.com/cncf/curriculum, CKA v1.37, last changed 11 Dec)
  and the Linux Foundation page, transcribed to wm-content `generator/inputs/exam-guides/cka-exam-prep.md`: Kubernetes
  v1.37; 15 to 20 performance-based tasks in 2 hours; pass 66%; US$445 with one retake and two simulator sessions;
  valid 2 years. Domains: Troubleshooting 30%, Cluster Architecture, Installation and Configuration 25%, Services and
  Networking 20%, Workloads and Scheduling 15%, Storage 10%. Allowed docs: kubernetes.io/docs and the blog,
  helm.sh/docs and gateway-api.sigs.k8s.io. Current facts taught: the Gateway API alongside Ingress (Ingress NGINX
  retired in March 2026), Helm and Kustomize, CRDs and operators, kube-proxy `ipvs` mode and kube-dns deprecated,
  cgroup v1 refused by default, static Pods without Secrets or ConfigMaps.
- **Improved:**
  - **Shared admin module.** CB33 owns `k8s-admin.*` in the wave-7 registry (wm-content #72): 25 course-neutral
    lessons on a Multipass practice cluster, node prep, pkgs.k8s.io, `kubeadm init` and join, CRI/CNI/CSI, static Pods
    and the kubelet, upgrades, etcd backup and restore, certificates, HA control planes, admission and Pod Security,
    the Pod network, Services under the hood, CoreDNS, the Gateway API (two lessons), StorageClasses and PVs for
    administrators, a troubleshooting method, container output on the node, node, control plane and network
    troubleshooting, and Ingress to Gateway API with ingress2gateway. Everything else is reused: about 42 lessons
    from `k8s-core.*` (CB31), `k8s-dev.*` (CB34), `k8s-security.*` (CB35) and four `core-exam` lessons. Four
    course-only lessons: the exam overview, two domain reviews and a routine for working tasks.
  - **Follows the domains, weighted to troubleshooting.** 14 sections, about 75 lessons: start here; the cluster
    from an administrator's view; installing with kubeadm; cluster lifecycle; access control; Helm, Kustomize and
    CRDs; workloads; resources, autoscaling and scheduling; Pod networking, Services and CoreDNS; Ingress, the
    Gateway API and Network Policies; storage; two troubleshooting sections (30%); final review and exam strategy.
    ₹149 by the size rule.
  - **Built in two steps**, as KCNA: the outline lists a reused lesson only once its owner's `meta.json` is on
    `main`; the CKA lessons are written first, the 14 quizzes and 15 labs once every section is complete.
  - **Labs that cost nothing:** three Multipass VMs (`cp1`, `w1`, `w2`) on the learner's computer, built in section
    1 and used for every lab: install, join, upgrade, back up and restore etcd, break and fix nodes and the control
    plane, Gateway API routes, storage.
  - **Mock tests:** the existing `kubernetes-cka` pack (2 × 40) is refreshed in place: 120 minutes, certification
    facts, linked to the course, a Pod Security Admission question, no retired Ingress NGINX or Bitnami examples;
    independent accuracy review before import.
  - **English only**, `course_title: ""` on every job. Published at ₹149 once every lesson has its video.

### Course build: KCNA: Kubernetes and Cloud Native Associate Exam Prep (`kcna-exam-prep`) · improved before building (v69)

Owner (23 Dec, wave 7: "take more 5 course"): build row 38 of `docs/curriculum-resume.md` end to end and publish it,
written in the session (no API key). Tracker: "Course build: KCNA: Kubernetes and Cloud Native Associate Exam Prep"
(CB32-xx). Brief: `docs/briefs/cb32.md`.

- **What was there:** a Coming-soon shell with no lessons, no enrolments and no orders (`course_learner_records`, run
  51433561015), so the import simply fills it. No KCNA mock pack existed.
- **Exam research (23 Dec 2026):** the CNCF curriculum (`KCNA_Curriculum.pdf`), the Linux Foundation certification
  page and its "KCNA program changes" page, transcribed to wm-content `generator/inputs/exam-guides/kcna-exam-prep.md`.
  **Changed recently:** for exams from 24 Nov 2025 the curriculum has four domains, not five: Kubernetes Fundamentals
  44%, Container Orchestration 28%, Cloud Native Application Delivery 16%, Cloud Native Architecture 12% (observability
  folded into Architecture). Older 46/22/16/8/8 material is out of date. Online proctored multiple choice, 90 minutes,
  US$250 with one retake, valid 2 years; question count and pass mark are not printed on the page (about 60 and 75%),
  so lessons say "check the official page". Kubernetes v1.38 is current.
- **Improved:**
  - **One shared Kubernetes library for wave 7.** A registry (wm-content `generator/inputs/k8s-shared.md`, #69, #70,
    #73, #71, #74) gives each session a family: `k8s-core.*` (CB31), `k8s-dev.*` (CB34), `k8s-security.*` (CB35),
    `k8s-admin.*` (CB33) and `cloudnative.*` (CB32). KCNA writes only what the others don't: 15 `cloudnative.*` lessons
    (cloud native principles, runtimes and the CRI, service mesh, the API request path, CI/CD, progressive delivery,
    Argo CD vs Flux, serverless and Knative, open standards, telemetry on Kubernetes, cost, the CNCF and project
    maturity, how Kubernetes is built, the landscape, cloud native roles), the library lesson `core-containers.07`
    and four course-only lessons (exam overview, three rapid reviews). Everything else is reused: about 37 lessons
    from CB31/CB34/CB35 and 16 already written (`core-exam`, `core-obs`, `obs-prometheus.01`, `gitops-argo.01`,
    `core-security.10`, `k8s-security.01`/`.03`, `core-containers.03`).
  - **Follows the curriculum.** 14 sections: start here; cloud native and containers; architecture, the API and
    kubectl; workloads; configuration, resources and scheduling; networking and the mesh; security; storage;
    troubleshooting and debugging; application delivery; cloud native architecture; observability; the community;
    final review and exam day. Fundamentals (44%) gets four sections. About 74 lessons, so ₹149 by the size rule.
  - **Built in two steps** so no session writes a brief for another's lesson: the outline script lists a shared
    lesson only once its owner's `meta.json` is on `main`. The KCNA-only lessons are written first; the labs and
    quizzes are written once every section is complete, so their section numbers never change.
  - **Labs that cost nothing:** a kind cluster with kubectl in a GitHub Codespace or on the learner's computer, one
    `kcna-lab/` folder: architecture tour, Deployments and rollouts, config and scheduling, Services, DNS and a
    NetworkPolicy, RBAC and Pod Security, a PVC, fixing broken workloads, and Helm and Kustomize.
  - **Mock tests:** two 60-question practice exams by weight 26/17/10/7, written in the session, reviewed
    independently; the pack creates the `kubernetes-kcna` certification and links the course.
  - **English only**, `course_title: ""` on every job. Published at ₹149 once every lesson has its video.

### Course build: AWS Certified Solutions Architect – Associate (SAA-C03) Exam Prep (`aws-certified-solutions-architect-associate`) · improved before building (v57)

Owner (23 Dec, wave 5): build row 22 of `docs/curriculum-resume.md` end to end ("existing, content replaced"), refresh
the existing SAA-C03 mock pack, render by hand and publish once every lesson has its video; written in this session,
no API key (decision of 22 Dec). Tracker: "Course build: AWS Certified Solutions Architect – Associate (SAA-C03) Exam
Prep" (CB21-xx). Brief `docs/briefs/cb21.md`. Models: CB5 (v41) and CB17 (v51).

- **What is live:** the course exists as **Coming soon** at ₹3,000 with 35 sections and 191 old lessons (two old
  outlines stacked, no labs, 10 quizzes) and **507 enrolments**. Before any replace, the learner records (progress,
  purchases) are counted with the new read-only `course_learner_records` script (#302) and reported to the parent;
  nothing old is removed without the parent's OK. **Counts (23 Dec): 507 enrolments, all manual; 0 orders; 1 learner with progress on 6 lessons. Owner decision: "Replace, keep their access"**: the new course replaces the old lessons through the Import's `replace` + `clear_progress` (Blob backup first); every enrolment stays, so the 507 learners get the new course at no charge. The mock pack `aws-solutions-architect-associate` (P0-09) has 3 × 65
  questions by domain weight.
- **Exam research (23 Dec):** the official guide (version 1.1, 29 Oct 2026) and the certification page were read and
  transcribed into wm-content `generator/inputs/exam-guides/<slug>.md`: still SAA-C03 (no SAA-C04 announced); 65
  questions (50 scored), 130 minutes, pass 720 of 1,000, US$150; Design Secure Architectures 30%, Resilient 26%,
  High-Performing 24%, Cost-Optimized 20%. 1.1 removed Amazon Elastic Transcoder from scope; the guide uses current
  names (Amazon Quick, Amazon SageMaker AI, AWS Health Dashboard).
- **Improved:**
  - **One clean course instead of two stacked old outlines,** following the guide's four domains: start here; secure
    access; Amazon VPC; protecting applications and data; EC2, Auto Scaling and ELB; serverless and containers;
    decoupling; storage; databases; DNS and content delivery; HA, DR and operations; data and analytics; migration and
    hybrid; cost; final review. Every lesson is tagged with its domains.
  - **77 lessons:** 15 reused (`core-exam.01/.02/.04/.06/.07/.08`, `aws-iam.01/.02/.03/.06`, `aws-net.01`,
    `aws-security.03/.04`, `aws-ai.01/.02`), **34 new shared AWS fundamentals lessons** (`aws-core.01-.02`,
    `aws-net.02-.09`, `aws-compute.01-.05`, `aws-storage.01-.06`, `aws-db.01-.04`, `aws-int.01-.04`, `aws-ops.03-.04`,
    `aws-security.05-.06`, `aws-cost.01`) written course-neutral for CB22 (SOA-C03) and CB23 (DVA-C03), registered in
    wm-content `generator/inputs/aws-associate-shared.md` (wm-content #39), and 28 course-only decision and review
    lessons. Large course: **₹149** by the owner's size band.
  - **13 labs that cost cents** in the learner's own account (us-east-1, console and CloudShell), each with a cost
    note and clean-up: account and budget, an assumed role, a two-tier VPC with an S3 endpoint, KMS and Secrets
    Manager, an Auto Scaling group behind an ALB, a Lambda HTTP API, SNS-to-SQS fan-out with a DLQ, S3 versioning and
    lifecycle, DynamoDB with a GSI and TTL, CloudFront with OAC, CloudFormation with a CloudWatch alarm, Athena and
    Parquet, cost allocation tags. No NAT gateways, Direct Connect, Shield Advanced or database instances (cost).
  - **Mock pack refreshed in place** (no duplicate): every question checked against guide 1.1 and current names
    (Amazon Data Firehose, Amazon Quick, discontinued Snow devices), reviewed independently, re-imported with
    `import_mock_tests`, course linked to the certification.
### Course build: Microsoft Azure AI Apps and Agents Developer (AI-103) Exam Prep (`azure-ai-apps-and-agents-developer-ai-103-exam-prep`) · improved before building (v56)

Owner (23 Dec, wave 5: "Work on new course 5 more"): build CB19 end to end in its own session, written in-session (no
API key), rendered by hand-dispatched runs and published at ₹99–149 by size. Tracker: "Course build: Microsoft Azure AI
Apps and Agents Developer (AI-103) Exam Prep" (CB19-xx); brief `briefs/cb19.md`. The models are CB18 (AI-901, v52) and
CB17 (AIP-C01, v51).

- **What was planned before:** the catalog plan said "Successor to AI-102; reuses AI Builder agents/RAG/eval modules
  with Foundry labs. Verify AI-103 domains." The live course is a Coming-soon shell (no sections in the last dump); no
  AI-103 or AI-102 mock pack exists.
- **Exam research (23 Dec):** AI-103 "Developing AI Apps and Agents on Azure" is the current exam for **Microsoft
  Certified: Azure AI Apps and Agents Developer Associate**; AI-102 (Azure AI Engineer Associate) retired 30 June 2026.
  Study guide skills measured as of 16 April 2026, transcribed to wm-content `generator/inputs/exam-guides/`: Plan and
  manage an Azure AI solution 25–30%, Implement generative AI and agentic solutions 30–35%, computer vision 10–15%,
  text analysis 10–15%, information extraction 10–15%. 100 minutes, pass 700, price by country, yearly free renewal.
  Research notes with sources: `generator/inputs/research/<slug>.md`.
- **Improved:**
  - **Teach the late-2026 platform, not AI-102.** Foundry Agent Service (prompt, voice-based and hosted agents,
    toolboxes, MCP with approvals, publishing, agent identities), memory stores (preview), **Microsoft Agent Framework**
    for multi-agent orchestration (Foundry's visual workflows retired 1 Dec 2026), Foundry observability (evaluators,
    AI red teaming agent, OpenTelemetry tracing), **Foundry IQ (Azure AI Search)** (the search service's current name),
    Content Understanding (GA `2025-11-01`; the exam's "pro mode" is now the preview "agentic mode"), Sora 2 with remix.
    Retired APIs (Assistants, `azure-ai-inference`) are only named as retired.
  - **13 sections, 87 lessons:** 29 reused (15 `az-ai` lessons from AI-901, core-ai, core-ai-risk, core-exam), 15 new
    shared lessons `az-ai.17–31` (model sizes, IaC and CI/CD, quotas, keyless RBAC, private networking, safety
    evaluation, structured outputs and function calling, evaluations, memory, Agent Framework, tracing, translation,
    and three Foundry IQ search lessons) written course-neutral, and 43 course-only lessons.
  - **17 labs in one Foundry project** (`rg-ai103-labs`, gpt-5.4-mini and text-embedding-3-small) in the learner's own
    subscription: keyless Python in Azure Cloud Shell, a guardrail, a RAG app on a Free-tier search service with
    evaluations and tracing, a support agent with file search, a function tool and an MCP tool with approval, a
    two-agent Agent Framework workflow, vision, image editing, text, speech and Content Understanding; each states cost
    and clean-up, and the last lab deletes the resource group. 13 quizzes.
  - **Mock tests:** a new pack `azure-ai-apps-and-agents-developer-ai-103` (2 × 50, 14/16/7/7/6 by the domain
    midpoints), written in-session, independent accuracy review, course linked.
  - **Every video names no course** (P10-41/42), English only. **Price:** ₹149 (over 50 lessons).

### Course build: AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep (`aws-certified-sysops-administrator`) · improved before building (v61)

Owner (23 Dec, wave 5: "Work on new course 5 more"): build row 23 of `docs/curriculum-resume.md` end to end in its own
session, written in-session (no API key), rendered by hand-dispatched runs and published at ₹99–149 by size. Tracker:
"Course build: AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep" (CB22-xx); brief `briefs/cb22.md`.

- **What was planned before:** "existing, content replaced". The live course was Coming soon at ₹8000 with 8 sections
  and 29 old SOA-C02 placeholder lessons (no videos), 11 quizzes and 5 labs. Learner records (23 Dec,
  `course_learner_records`): 181 active enrolments (180 manual, 1 free), one ₹0 free order, and no progress or other
  learner record. No mock pack existed; the certification `aws-cloudops-engineer-associate` did.
- **Exam research (23 Dec):** the official SOA-C03 guide (v1.2, 29 Oct 2026) and certification page, transcribed to
  wm-content `generator/inputs/exam-guides/aws-certified-sysops-administrator.md`. SOA-C03 replaced SOA-C02 on 30 Sep
  2025 and the certification became CloudOps Engineer – Associate. Domains: Monitoring, Logging, Analysis,
  Remediation and Performance Optimization 22%, Reliability and Business Continuity 22%, Deployment, Provisioning and
  Automation 22%, Security and Compliance 16%, Networking and Content Delivery 18%. 65 questions (50 scored), 130
  minutes, pass 720, US$150, valid 3 years, **no exam labs**. New in scope: containers (ECS/EKS monitoring), AI
  workloads, Amazon Managed Service for Prometheus, AWS DevOps Agent and Kiro, S3 Files, Terraform and Git, CDK.
- **Improved:**
  - **Teach the current state:** DevOps Agent (GA Mar 2026), S3 Files (Apr 2026), CloudWatch Database Insights in
    place of the Performance Insights console (end of life mid-2026), Incident Manager and Change Manager closed to
    new customers (Nov 2025), EBS volumes changeable up to four times in 24 hours (Jan 2026), Trusted Advisor plan
    tiers (Business Support+, Developer/Business Support end 1 Jan 2027), the new CloudFront create wizard.
  - **Shared AWS operations library, split with CB21 and CB23:** 20 new operations-depth shared lessons
    `aws-ops.05–.17` (CloudWatch metrics, agent, alarms, Logs, dashboards, container/serverless/AI monitoring,
    EventBridge, Systems Manager, Automation, Patch/State Manager, AWS Backup, CloudFormation operations,
    StackSets/RAM) and `aws-net.10–.16` (VPC build, private connectivity, TGW/VPN/Direct Connect, Route 53, Resolver,
    CloudFront, Flow Logs and Reachability Analyzer), written course-neutral and registered in wm-content
    `generator/inputs/aws-associate-shared.md`. CB21 owns the architect overviews `aws-net.02–.09` and
    `aws-ops.03–.04`.
  - **13 sections, 74 lessons:** 19 reused (core-exam, aws-ops.01/.02, aws-iam, aws-security.01–.04, aws-net.01,
    core-cicd.05), 20 new shared, 35 course-only (`aws-certified-sysops-administrator.01–.35`). 17 labs in the
    learner's own AWS account in us-east-1 (free tier or cents; clean-up in every lab), 13 quizzes of 10.
  - **Mock-test pack** `aws-cloudops-engineer-associate`: two 65-question practice exams weighted 14/14/14/11/12 by
    domain, about one in six multiple-response, 1–3 AWS documentation references each, written in-session from the
    `mock --dry-run` prompts and saved through the mock stage's checks; independent accuracy review, then
    `import_mock_tests`; the certification is linked to the course.
  - **Replace, keep their access** (owner, 23 Dec): the old lessons are removed through the safe import (backup
    first); no enrolment is removed, so the 181 learners get the new course at no charge.
- **Quality:** two independent reviews split by sections (10 and 19 findings, all fixed), an independent mock
  accuracy review, validate 0/0, tests pass, import dry run, live checks at 1440 and iPhone 13, P10-42 stills,
  report `testing/cb22-aws-soa-c03.md`. Publish at ₹149 (74 lessons) once every lesson has its video.

### Course build: AWS Certified Developer – Associate (DVA-C03) Exam Prep (`aws-certified-developer-associate`) · improved before building (v55)

Owner (23 Dec, wave 5: "Work on new course 5 more"): build row 24 of `docs/curriculum-resume.md` end to end in its own
session, written in-session (no API key), rendered by hand-dispatched runs and published at ₹99–149 by size. Tracker:
"Course build: AWS Certified Developer – Associate (DVA-C03) Exam Prep" (CB23-xx); brief `briefs/cb23.md`. The models
are CB5 (SCS-C03) and CB17 (AIP-C01).

- **What was planned before:** "existing, content replaced". The live course is Coming soon with 27 old placeholder
  lessons (no videos), 9 quizzes and 5 labs written for DVA-C02, at ₹3000. Learner records (23 Dec): 179 active
  enrolments (178 manual, 1 free), no paid order, and no progress or other learner record on any lesson, quiz or lab.
  No mock pack or certification exists for this exam.
- **Exam research (23 Dec):** the official DVA-C03 guide and certification page: Development with AWS Services 30%,
  Security 26%, Testing and Deployment 22%, Troubleshooting and Optimization 22%; 65 questions (50 scored), 130
  minutes, pass 720, US$150, valid 3 years. DVA-C03 replaced DVA-C02 on 1 Dec 2026 and adds a Security task on AI
  services (access, private connectivity, input/output filtering, agent security, sensitive logs) and AI-tool skills
  in every domain (Kiro and Amazon Bedrock are in scope), presigned URLs, container images and container deployments.
- **Improved:**
  - **Teach the current state:** Kiro for AI-assisted development (Amazon Q Developer IDE plugins end of support
    30 Apr 2027); OpenTelemetry and ADOT for tracing (X-Ray SDKs and daemon end of support 25 Feb 2027; the X-Ray
    service keeps working); Copilot CLI ended 12 Jun 2026 (the guide still names "Copilot environments"; ECS Express
    Mode is the path); CodeCommit generally available again; S3 Select closed to new customers.
  - **One shared AWS developer library, split with the other AWS Associate courses:** 47 new shared lessons
    `aws-dev.01–.47` (SDKs, Lambda, API Gateway, messaging and streams, DynamoDB, S3, caching, authorizers, presigned
    URLs, encryption in code, certificates, AI security and AI-assisted development, packaging, configuration, SAM,
    CDK, testing, CloudFormation, the Code services, containers, Beanstalk and Amplify, logging, metrics, tracing,
    troubleshooting, optimisation) written course-neutral so CB21 (SAA-C03) and CB22 (SOA-C03) reuse them; CB21 takes
    `aws-compute/storage/vpc/db.*`, CB22 `aws-ops.03+`.
  - **13 sections, 71 lessons:** 19 reused (core-exam, aws-iam.03, aws-security.04, aws-ai.04/.05/.09/.10/.19,
    core-ai-risk.02, core-cicd.05, Security Specialty .04/.05/.44/.57/.58), 52 new. 12 labs in the learner's own AWS
    account in us-east-1 with CloudShell and the SAM CLI (free tiers or cents; never NAT gateways, databases, EKS or
    provisioned concurrency), 13 quizzes.
  - **Mock tests:** a new pack (2 × 65 by the domain weights) and certification, course linked; written in-session,
    independent accuracy review.
  - **Replace safely:** the import replaces the 27 old lessons only after the parent's OK (no learner records point at
    them; the 179 enrolments keep the course).
  - **Every video names no course** (P10-41/42), English only; product logos only from the renderer's `assets/logos/`.
  - **Price:** ₹149 (over 50 lessons), published once every lesson has its video and the live checks pass.

### Course build: Google Cloud Generative AI Leader Exam Prep (`google-cloud-generative-ai-leader-exam-prep`) · improved before building (v54)

Owner (23 Dec, wave 5: "Work on new course 5 more"): build row 19 of `docs/curriculum-resume.md` end to end in its
own session, written in-session (no API key), rendered by hand-dispatched runs and published at ₹99–149 by size.
Tracker: "Course build: Google Cloud Generative AI Leader Exam Prep" (CB20-xx); brief `briefs/cb20.md`. The model is
CB3 (AIF-C01, a foundational AI exam, v32) and CB18 (in-session writing, v52).

- **What was planned before:** "existing, content replaced". The live course is a Coming-soon shell (checked 23 Dec:
  0 sections, 0 lessons, 0 enrolments), already linked to the certification `google-cloud-certified-generative-ai-leader`
  (no exam facts). No mock pack exists for this exam.
- **Exam research (23 Dec):** the certification page and the current English exam guide and study guide PDFs were read
  and the guide transcribed to wm-content `generator/inputs/exam-guides/`: Fundamentals of gen AI ~30%, Google Cloud's
  gen AI offerings ~35%, Techniques to improve gen AI model output ~20%, Business strategies for a successful gen AI
  solution ~15%; 90 minutes, 50–60 multiple-choice questions, US$99, English, Japanese and Spanish, online or onsite,
  valid 3 years, no prerequisites; for any job role, technical or not. Research notes with sources:
  `generator/inputs/research/<slug>.md`.
- **Improved:**
  - **Teach the 2026 names the guide uses.** Vertex AI became **Gemini Enterprise Agent Platform** ("Agent Platform",
    22 Apr 2026): Vertex AI Studio → **Agent Studio**, Vertex AI Search → **Agent Search**, AutoML → **Agent Platform
    AutoML**; NotebookLM → **Gemini Notebook** (16 Jul 2026); Agentspace → **Gemini Enterprise**; the Customer
    Engagement Suite's Conversational Agents → **CX Agent Studio** (the study guide calls the suite Gemini Enterprise
    for Customer Experience). A former name is mentioned once where learners meet older material. Model versions
    change monthly, so lessons name model families (Gemini, Gemma, Imagen, Veo, Gemini Nano), never version numbers.
  - **A leader's course, not a builder's.** No code; labs are free or nearly free and run in a browser: the Gemini app,
    Gemini Notebook and Google AI Studio with a personal Google account, one look-around lab in a Google Cloud trial
    project (budget alert, Model Garden, Agent Studio, clean-up), and three document labs that build one gen AI
    business case (data readiness, business case, responsible AI and security risk register).
  - **14 sections, 59 lessons** (built; the plan said 57): 17 reused (core-exam, core-ai, core-ai-risk.01/.02, gcp-ai.01/.02 from CB2), 5 new
    shared Google lessons `gcp-ai.06–.10` (Google's foundation models, Agent Platform, pre-built AI APIs, SAIF,
    AI-optimised infrastructure) written course-neutral for later Google courses, 37 course-only lessons. 10 labs,
    14 quizzes.
  - **Mock tests:** a new pack (2 × 50, 15/17/10/8 by the domain weights) on the existing certification slug
    `google-cloud-certified-generative-ai-leader` (fills its empty exam facts), course linked; written in-session,
    independent accuracy review.
  - **Every video names no course** (P10-41/42), English only; product logos only from the renderer's `assets/logos/`.
  - **Price:** ₹149 (over 50 lessons), published once every lesson has its video and the live checks pass.

### Free previews and paid AI courses (`FP-xx`) · improved before building (v53)

Owner, 23 Dec: free previews for "all courses", and the three older AI courses stay paid with no "free" wording.

- **What a free preview is today.** `Lesson.is_preview` and `Lab.is_preview` (quizzes have one too) let anyone,
  logged out included, open the item; the course page and lesson sidebar show it as open. The flag is on the
  lesson or lab row, and a row can be shared by several courses (P10-12), so a shared first lesson is a preview
  wherever it appears. That is acceptable: it is free in one course already.
- **The rule (one place, `services/free_previews.py`):** lesson 1 is the first lesson in course order (sections
  by order, then lessons by order); lab 1 is the first lab attached to the course (its section's order, then its
  own order; labs not in a section come last). A course with no lab gets only the lesson. The rule only sets
  flags; previews already set by hand (e.g. Prompting's five) stay, and the script lists them.
- **Where it runs:** a `set_free_previews` admin script (every Published and Coming-soon course, or named slugs;
  dry run unless `--apply`; prints every change), the content importer at the end of every import (so courses
  from wm-content get it on import), and `set_course_price_and_publish` (so a course published by script gets it
  in the same run, even if it was imported before this rule).
- **Improved before building: Coming soon stays closed.** The course page already hides previews of a Coming-soon
  course, but the lesson and lab content routes only checked the flag, so a preview in a Coming-soon course would
  have opened to anyone with its id. Now the preview carve-out applies only when a **Published** course links the
  lesson, lab or quiz (a quiz in no course stays open); everything else still needs login and access.
- **"Free" wording:** a `remove_free_wording` admin script for the three AI courses (slugs as arguments; dry run;
  prints table, field, old and new). It removes claims that the course is free ("a free, hands-on course", "Free
  Course Intro", "free on YouTube"), in title, description, page lists, SEO fields and section, lesson, lab and
  quiz text. "Free" about other things (a free GitHub account, the free tier of ChatGPT, free local embeddings) is
  correct and stays. Prices and videos are not touched (P8-27 re-makes the videos). These courses are not in
  wm-content, so the database is the source. Site-wide copy (homepage, pricing, emails, footer) is checked with
  `find_text` and the source.

### Course build: Azure AI Fundamentals (AI-901) Exam Prep (`azure-ai-fundamentals-ai-901-exam-prep`) · improved before building (v52)

Owner (23 Dec, wave 4): build the next courses of `docs/curriculum-resume.md` end to end in their own sessions,
written in-session (no API key), rendered by hand-dispatched runs and published at ₹99–149 by size. Tracker: "Course
build: Azure AI Fundamentals (AI-901) Exam Prep" (CB18-xx); brief `briefs/cb18.md`. The model is CB3 (AIF-C01, v32)
and CB4 (in-session writing, v44).

- **What was planned before:** the catalog plan said "Replaced AI-900; mostly core-ai plus az-ai (Foundry) lessons.
  Verify AI-901 domains." The live course is a Coming-soon shell with no lessons; an AI-901 mock pack (2 × 45) is
  already live, written before the April 2026 skills update.
- **Exam research (23 Dec):** AI-901 is the current exam for Microsoft Certified: Azure AI Fundamentals (AI-900 and its
  renewal retired 30 June 2026). The study guide's skills measured as of 15 April 2026 were transcribed to wm-content
  `generator/inputs/exam-guides/`: Identify AI concepts and capabilities 40–45% (responsible AI, model components and
  configurations, AI workloads) and Implement AI solutions by using Microsoft Foundry 55–60% (prompts, Foundry SDK,
  agents, text and speech, vision and image generation, information extraction with Content Understanding). Pass 700;
  price by country (US$99 in the US). Microsoft's own AI-901 labs and the Foundry docs were read too
  (`generator/inputs/research/<slug>.md`, with sources).
- **Improved:**
  - **Teach the 2026 exam, not AI-900.** Classic ML (regression, clustering, Azure Machine Learning) is gone from the
    skills; more than half is hands-on Foundry. Current names throughout: Microsoft Foundry, Foundry Tools, Azure
    Language/Speech/Vision/Content Understanding, Foundry Agent Service, Foundry IQ, guardrails. Retired APIs (Assistants
    API, `azure-ai-inference`, Aug 2026) are never taught; Azure Language's sentiment/key phrases/summarisation are taught
    as concepts and flagged legacy; vision is taught mainly with multimodal models (Image Analysis deprecated, Face
    limited access).
  - **11 sections, 57 lessons:** 18 reused (core-ai, core-ai-risk.02/.05, core-exam), 16 new shared lessons in a new
    `az-ai` module (Foundry, endpoints and auth, guardrails, model catalog, deployment types, parameters, Foundry SDK,
    Agent Service, Foundry IQ, Azure Language, Azure Speech, Voice Live, multimodal input, image generation, Content
    Understanding) written course-neutral for the AI-103 course later, and 23 course-only lessons.
  - **13 labs in one Foundry project** in the learner's own subscription (`rg-ai901-labs`, gpt-5.4-mini): portal labs
    plus Python code labs in Azure Cloud Shell (Entra ID via the signed-in CLI, no keys in code), mirroring Microsoft's
    official AI-901 exercises; each states cost and clean-up, and the last lab deletes everything. 11 quizzes.
  - **Mock tests:** the live pack `azure-ai-fundamentals-ai-901` is rewritten to the current skills in-session (2 × 45,
    19 + 26 by weight), updated in place by position so question ids and past attempts stay valid; course linked.
  - **Every video names no course** (P10-41/42), English only.
  - **Price:** ₹149 (over 50 lessons), published once every lesson has its video and the live checks pass.

### Course build: AWS Certified Generative AI Developer - Professional (AIP-C01) (`aws-generative-ai-developer-professional-exam-prep`) · improved before building (v51)

Owner (23 Dec, wave 4): build row 16 of `docs/curriculum-resume.md` end to end, with a mock-test pack, render by hand and
publish once every lesson has its video; written in this session with subagents, no API key (decision of 22 Dec).
Tracker: "Course build: AWS Certified Generative AI Developer - Professional (AIP-C01) Exam Prep" (CB17-xx). The models
are CB3 (v32) and CB5 (v41).

- **What was planned before:** the catalog plan said "mostly references to AI Builder and Bedrock modules plus exam
  drills; confirm AIP-C01 is out of beta and the domain weights". The site has a Coming-soon shell for the slug and a
  certification `aws-generative-ai-developer-professional` with no pack.
- **Exam research (23 Dec):** the guide and certification page were read and transcribed into wm-content
  `generator/inputs/exam-guides/<slug>.md`: out of beta; 75 questions (65 scored), 180 minutes, pass 750 of 1,000,
  US$300; Foundation Model Integration, Data Management, and Compliance 31%, Implementation and Integration 26%, AI
  Safety, Security, and Governance 20%, Operational Efficiency and Optimization 12%, Testing, Validation, and
  Troubleshooting 11%. The current Bedrock, AgentCore and SageMaker AI documentation was checked the same day.
- **Improved:**
  - **Teaches today's AWS, flags what the 2025 exam still names.** Since 30-31 Jul 2026 Bedrock Agents (now "Agents
    Classic"), Q Business, Kendra, SageMaker Clarify, Model Monitor, Ground Truth and A2I are closed to new customers,
    and the Q Developer IDE plugins end on 30 Apr 2027 (Kiro replaces them). Lessons teach the tested concept and say
    the status in one sentence; preview features (Bedrock Gateway, Smart Routing) are never taught as available.
    Current features included: structured outputs, service tiers, S3 Vectors, AgentCore Policy and Evaluations,
    Guardrails tiers and organization-level enforcement, OpenAI-compatible endpoints and Bedrock API keys.
  - **Follows the guide.** 16 sections: start here; choosing and calling models; inference options and customized
    models; data preparation; embeddings and vector stores; Knowledge Bases RAG; prompts and Flows; agents and MCP;
    enterprise integration; guardrails; security, privacy and governance; cost and performance; monitoring;
    evaluation; troubleshooting; final review. Every lesson is tagged with its domains.
  - **87 lessons:** 19 reused (`core-exam.02/.04/.06/.07/.08`, `core-ai.07-.12`, `core-ai-risk.02/.04/.05`,
    `aws-ai.01/.04/.06/.08/.09`), 10 new shared Bedrock lessons `aws-ai.10-.19` (agreed with CB16, which reuses them
    and takes `aws-ai.20` up), 58 course-only. Large course: ₹149 by the owner's size band.
  - **15 labs that cost cents** in the learner's own account (us-east-1, console and CloudShell with boto3, a low-cost
    model by inference profile ID), each with a cost note and clean-up, at most 20 minutes: first Converse call,
    streaming and model switching by parameter, inference parameters and JSON output, multimodal input, embeddings in
    S3 Vectors, a knowledge base, a versioned prompt, a tool-use loop, a Strands agent, a Lambda function with retries,
    a guardrail, a guardrail required by IAM, prompt caching, invocation logging and an LLM-as-a-judge evaluation. No
    Provisioned Throughput, customization jobs, OpenSearch clusters or SageMaker AI endpoints (cost).
  - **Written in the session, checked by the generator's code** (`tools/ingest_answers.py`: renderer
    `validate-jobs --strict`, style, quiz and lab checks), then two independent reviews split by sections.
  - **No video names a course** (P10-41): every job `course_title: ""`; the reused lessons' jobs are checked.
  - **Mock tests:** two 75-question practice exams by weight 23/20/15/9/8, multiple choice and multiple response,
    written in the session, reviewed independently, URLs checked; the pack fills the existing certification's empty
    exam facts and links the course.
  - **Publishing:** authorised at ₹149 once every lesson has its video and the live checks pass.

### Course build: LLMOps: Running AI in Production (`llmops-running-ai-in-production`) · improved before building (v50)

Owner (23 Dec, wave 4): build row 12 of `docs/curriculum-resume.md` end to end in its own session (brief
`docs/briefs/cb14.md`), **written in the session with subagents, no API key**, rendered by hand-dispatched runs and
published by size. Tracker: "Course build: LLMOps: Running AI in Production" (CB14-xx).

- **What was planned before:** the catalog plan said "advanced follow-on to AI Builder; reuses ai-ship, ai-eval,
  core-obs, core-cicd and k8s-workloads". `ai-ship`, `ai-eval` and `k8s-workloads` were never written, so their
  topics become course lessons. The live course is a **Coming-soon shell with no sections** (checked 23 Dec), so
  nothing is replaced; the import dry run confirms there are no learner records.
- **Research (23 Dec):** OpenTelemetry's GenAI semantic conventions are still Development status and moved to their
  own repository in 2026; LiteLLM was compromised twice in 2026 through its release pipeline (March on PyPI, October
  on PyPI and Docker), a supply-chain case study; OpenAI is acquiring Promptfoo (still open source) and ClickHouse
  acquired Langfuse (still MIT); the EU AI Act's Digital Omnibus moved high-risk obligations to 2 Dec 2027 and
  2 Aug 2028; OWASP has a 2026 LLM Top 10 and a Top 10 for Agentic Applications; the Gateway API Inference Extension
  (InferencePool v1), llm-d and KServe's LLMInferenceService are the Kubernetes serving building blocks. The course
  teaches these as current and avoids version numbers and prices.
- **Improved:**
  - **Vendor-neutral and practical**: 10 sections, 46 lessons. Demo to production → serving and inference (prefill,
    decode, KV cache, batching, quantization, sizing) → gateways, resilience and caching → prompts, models and
    schemas as code → evaluation (datasets, scorers, LLM-as-judge, RAG and agent evals, CI gates) → observability
    (OTel GenAI tracing, metrics, online evals, safe logging) → SLOs, capacity and incidents → cost → security,
    guardrails, OWASP, supply chain and governance → Kubernetes serving, safe releases, agents in production and a
    readiness-review capstone.
  - **Reuse:** 11 library lessons whose narration names no course (`core-ai.03/.08/.12`, `core-obs.01/.04/.05/.06`,
    `core-ai-risk.02/.04`, `core-security.06`, `core-cicd.05`); 35 course-only lessons.
  - **Labs with no API key and no cloud bill:** 13 labs in the learner's own `llmops-lab` repository in a 4-core
    GitHub Codespace, with small open models (`qwen2.5:1.5b`, `qwen2.5:0.5b`) in Ollama. One helpdesk app goes from
    demo to production-ready: benchmarks, a resilient client with fallback and cache, versioned prompts and JSON
    output, promptfoo evals and a GitHub Actions gate, OpenTelemetry traces in Jaeger, Prometheus metrics and alerts,
    an SLO and runbook, cost and budgets, guardrails, a rollout in kind, and a readiness review. Every lab was run
    end to end against a real Ollama while writing.
  - **Written in the session** in the generator's formats (free dry run: 58 items; the API would have cost about
    US$13.68, not used), saved with `tools/ingest_answers.py` through the generator's checks; two independent
    reviews by halves.
  - **English only**; every video names no course (P10-41); published at **₹129** (46 lessons, the medium band)
    once every lesson has its video and the live checks pass.

### Course build: Working With Customers: The Forward Deployed Engineer's Playbook (`working-with-customers-fde-playbook`) · improved before building (v49)

Owner (23 Dec, wave 4): "pick up 5 more courses and do its prep work … once the rendering is done, it could be
published". Brief `docs/briefs/cb15.md`; row 13 of `docs/curriculum-resume.md`. Tracker: "Course build: Working With
Customers: The Forward Deployed Engineer's Playbook" (CB15-xx). Written in the session, no API key (22 Dec decision).

- **What was planned before:** the catalog plan said "mostly talking-head lessons; no labs beyond case exercises;
  reuses core-ai". The FDE path review (`reviews/2026-12-22-fde-learning-path.md`, recommendation 1 and D1/D3) asked
  for a real course with discovery, scoping, customer environments, integrations and SQL, debugging, demos, value and
  handover, and a capstone. The live course is a **Coming-soon shell with 0 sections and 0 enrolments** (public API,
  23 Dec), so nothing is replaced and no learner records are in the way.
- **Research (23 Dec):** the review's 25 FDE job ads (customer work 25/25, coding 23, integrations 23, product
  feedback 22, communication 21, discovery 20, evals 13, SQL and data 11, demos 10, debugging 10, security 10), FDE
  explainers, and the current data-protection state (India's DPDP Rules notified Nov 2025, phased over about 18
  months; GDPR). Legal facts stay qualitative: no deadlines or advice.
- **Improved:**
  - **The engagement lifecycle as the spine:** 10 sections: the role; discovery; scoping (metrics, baselines, kill
    criteria); the customer's environment (access, data handling, security review); integrations (APIs, webhooks,
    OAuth, **SQL**, tools and MCP with least privilege: the review's D3 option A, inside this course); building and
    evaluating the pilot; debugging and incident communication; demos and the weekly cadence; value, readout, handover
    and the product loop; capstone and FDE interviews.
  - **Reuse:** 44 lessons, 12 reused as written (`core-ai.05/.08/.10/.11`, `core-ai-risk.01/.02`,
    `core-security.03/.06`, `core-obs.03`, `core-career.04/.06/.07`; every job checked: `course_title` is `""`) and 32
    course-only.
  - **Labs are realistic exercises, not cloud labs:** 15 labs in a private `fde-playbook` folder, one fictional
    engagement (Saffron Freight, a logistics support team) carried through: discovery plan, problem statement, scope,
    data flow and security answers, a **SQL data profile on a synthetic SQLite database** (Python standard library
    only), integration design, golden set and eval report, incident log and messages, demo run-of-show, weekly update
    and RAID log, business case and readout, handover and product feedback. Every guide carries its own case material
    and a model answer. Capstone: a second customer (Lotus Care Clinics, sensitive health data) end to end, plus a
    case-interview and STAR story lab. Nothing to pay.
  - **Every video names no course** (P10-41); English only; product logos only where products are named.
  - **Price:** 44 lessons, so ₹129 (medium), published once every lesson has its video and the live checks pass.

### Course build: AI Coding Assistants for Engineers (`ai-coding-assistants-for-engineers`) · improved before building (v46)

Owner (22 Dec, wave 3): build row 11 of `docs/curriculum-resume.md` end to end in its own session, **written in the
session with subagents, no API key** (owner: "use claude code usage"), as CB1 was. Tracker: "Course build: AI Coding
Assistants for Engineers" (CB13-xx).

- **What was planned before:** the catalog plan said "reuses core-ai, core-ai-risk, core-git, ai-agents" and
  "reuses AI Builder's coding-agents lesson". The live course is a **Coming-soon shell with no sections** (checked
  22 Dec), so nothing is replaced and no learner records are in the way. Not an exam course: no mock-test pack.
- **Improved:**
  - **Vendor-neutral and current.** The patterns are taught once and shown with GitHub Copilot, Claude Code,
    Cursor, OpenAI Codex and Gemini CLI. Feature names, instruction files (AGENTS.md, CLAUDE.md,
    `.github/copilot-instructions.md`, Cursor rules, GEMINI.md), prompt files, custom commands, MCP configuration and
    non-interactive modes were checked against each tool's docs on 22 Dec. Plans are described qualitatively, with
    no prices or limits: "check the current plans page".
  - **9 sections, 35 lessons, 11 labs, 9 quizzes.** Landscape and setup → context and instruction files →
    prompting and plan-first → agents in the IDE and terminal (with permissions and sandboxes) → MCP, prompt
    files, skills and hooks → reviewing AI code → tests, debugging and refactoring → security, secrets, hallucinated
    packages and licensing → cloud agents, agents in CI, a team playbook and a capstone.
  - **Reuse:** 8 library lessons whose videos already name no course (`core-ai.02/.03/.05/.09/.10/.12`,
    `core-ai-risk.01/.02`; checked in the renderer jobs: `course_title` is `""`), so P10-41 needs no re-render.
    The GH-300 `gh-copilot.*` lessons and `core-ai-risk.04` were not reused: their videos name another course, and
    this course needs the vendor-neutral version. 27 course-only lessons.
  - **Labs on free tiers, no credit card.** One private repository `ai-assist-lab` in a GitHub Codespace, created
    by a setup script in the first lab (a small stdlib-only Python package `shoplite` with pytest tests and a
    planted bug). GitHub Copilot Free (ask, plan and agent modes) and Gemini CLI with a personal Google account as
    the free terminal agent; learners with Claude Code, Codex CLI or Copilot CLI may use those. The labs build on
    each other and end with a feature shipped through a pull request.
  - **Written in the session in the generator's formats.** `content --dry-run` writes each item's exact prompt
    (writer rules, the renderer's script guide, the outline); subagents write the answer in the API's shape, and
    the generator's own checks (renderer `validate-jobs`, style checks, quiz and lab checks) accept it before it is
    saved. Two other agents review the content, split by sections.
  - **English only**; renders dispatched by hand as soon as the jobs are merged; published at **₹129** (35
    lessons, the medium band) once every lesson has its video and the live checks pass (owner-authorised).

### Course build: Linux Foundation Certified System Administrator (LFCS) Exam Prep (`lfcs-exam-prep`) · improved before building (v44)

Owner (22 Dec): build the next courses of `docs/curriculum-resume.md` end to end, one session each, rendered by
hand-dispatched runs and published at ₹99–149 by size. **Written in Claude sessions, not with the API key** (owner,
22 Dec: "use Claude Code usage"): parallel writer agents answer the generator's own prompts, and their answers go
through the generator's checks and save code, so the files are the same as an API run's. Tracker: "Course build: Linux
Foundation Certified System Administrator (LFCS) Exam Prep" (CB4-xx). The model is CB2 (v30) and CB3 (v32).

- **What was planned before:** the catalog plan said "reuses core-linux, core-shell, core-net, core-security,
  core-exam.05", about 12 new lessons, and "verify the current LFCS domains". The course isn't on the site at all
  (no shell), so the import creates it as Coming soon and nothing is replaced.
- **Exam research:** the official LFCS page and the Linux Foundation's certification docs were read on 22 Dec and
  transcribed into wm-content `generator/inputs/exam-guides/lfcs-exam-prep.md`: Operations Deployment 25%, Networking
  25%, Storage 20%, Essential Commands 20%, Users and Groups 10%, with every competency. 17–20 performance-based tasks
  on the command line, 2 hours, pass mark 67%, US$445 with one retake and two Killer.sh simulator sessions, valid 2
  years, distribution-independent (no platform choice any more); each task is done on a named host over `ssh`; only
  man pages, `/usr/share` docs and the distribution's packages may be used.
- **Improved:**
  - **The current domains, not the old ones.** The 2024 domains add Git, SSL certificates, libvirt VMs, containers,
    SELinux, bridges and bonds, reverse proxies and load balancers, NBD and LDAP; the old plan's ~12 new lessons
    couldn't cover them. 12 sections in domain order, each lesson tagged OD/NET/STO/EC/UG.
  - **Reuse the Linux library** (one lesson, many courses): about 21 lessons reused as written (core-linux, core-shell.06,
    core-net.11, Linux: Zero to Pro's ACL, repository, disk, networking, firewall and SSH-hardening lessons, and
    core-exam), about 44 new course lessons at LFCS depth.
  - **Hands-on labs like the exam.** Two local Ubuntu servers, `node1` and `node2`, made with Multipass (free, Windows,
    macOS and Linux), each lab a short exam-style task with a check. SELinux and dnf labs need a RHEL-family machine, so
    the setup lesson adds an optional Rocky Linux VM (VirtualBox, UTM or a small cloud VM). libvirt works without
    hardware virtualisation using `--virt-type qemu` and a tiny image. The last lab is a timed mini mock exam.
  - **Exam habits throughout:** ssh to the named host, `sudo -i`, verify every task, make changes persistent, find
    answers in man pages instead of the web.
  - **Every video names this course or no course** (P10-41/42): new lessons render with `course_title: ""`; the reused
    Linux lessons' videos are in the global re-render (renderer `state/rerender.json`), and the report checks stills.
  - **English only**, as for CB2 and CB3.
  - **Mock tests:** the site's packs are multiple choice while LFCS is hands-on, so the two practice exams are
    scenario questions about the exam's tasks (which command, which file, what fixes it), split by domain weight,
    and the pack page says the real exam is performance-based.
  - **Price:** published at ₹149 (over 50 lessons) once every lesson has its video and the live checks pass.
### Course build: HashiCorp Vault Associate (`hashicorp-vault-associate-exam-prep`) · improved before building (v43)

Owner (22 Dec, from the parent session): build row 8 of `docs/curriculum-resume.md` end to end and publish it, plus a
mock-test pack. Tracker: "Course build: HashiCorp Vault Associate Exam Prep" (CB10-xx). The model is CB2/CB3, but
written in Claude sessions, not with the API (owner: "use Claude Code usage").

- **What was planned before:** the catalog plan said "reuses core-security.04/.05/.06, tf-*, core-exam", about 14 new
  lessons, and "confirm the current version (003)". The site has no such course and no Vault certification (checked
  live 22 Dec), so the import creates both and nothing is replaced.
- **Exam research:** HashiCorp's exam content list, learning path, sample questions and certification pages were
  read on 22 Dec and transcribed into wm-content `generator/inputs/exam-guides/<slug>.md`. Version 003 is current:
  nine objectives (auth methods, policies, tokens, leases, secrets engines, encryption as a service, architecture
  fundamentals, deployment architecture, access management architecture), 1 hour, true/false, multiple choice and
  multiple answer, Vault 1.19, US$70.50, online proctored, valid 2 years. HashiCorp publishes **no weights and no
  question count**, so the course and the mock tests treat the objectives evenly.
- **Improved:**
  - **Follows the content list, not the old plan.** 11 sections: start, then architecture first (the labs need a
    server-mode Vault early), auth, policies, tokens, secrets engines, dynamic secrets and leases, transit,
    deployment, Vault Agent and VSO, and a final review with an "exhibits" lesson on reading CLI output, as the
    sample questions do. Every lesson is tagged with its objective (D1–D9).
  - **Reuse what fits, no new shared lessons.** 60 lessons: 9 reused as written (`core-exam` x6, `core-security.03`,
    `.04`, `.06`); 51 course-only. `core-security.05` (encryption) stays unwritten: Vault's barrier is course-specific,
    and other sessions writing at the same time may claim it. Terraform lessons don't fit the objectives.
  - **Free labs.** 20 short labs on the learner's computer or a Codespace: a Vault dev server in Docker, a server-mode
    Vault with Integrated Storage (init, Shamir unseal, snapshots), PostgreSQL in Docker for dynamic credentials, and
    Vault Agent with AppRole. One sample app (`octo-app`) runs through them. No cloud account, nothing to pay.
  - **Written in the session** in the generator's formats: the generator's free dry run (82 items; the API would have
    cost about US$19.64) gives each writer its exact prompt, and the answers are saved through the generator's own
    checks (renderer `validate-jobs --strict`, style, quiz and lab checks), so `validate`, `check`, the import and
    "Sync to renderer" work unchanged. Two independent agents review the content by halves.
  - **Every video names no course** (P10-41): the sync writes `course_title: ""`; the 9 reused lessons' jobs are
    checked.
  - **Mock tests:** two practice exams of 54 questions (6 per objective), with multiple-choice and "Choose two"
    questions, written in the session, reviewed independently, imported with
    `import_mock_tests`; the pack creates the certification `hashicorp-vault-associate` and links the course.
  - **Published by size** once every lesson has its video: 60 lessons, so ₹149 (owner's band, 22 Dec).

### Course build: AI Automation With n8n (No Code) (`ai-automation-with-n8n`) · improved before building (v42)

Owner (22 Dec, wave 3): build row 10 of `docs/curriculum-resume.md` end to end and publish it. Then (22 Dec, same day):
"no dont use keys for it / use claude code usage": the content is written in the session, not by the paid API.
Tracker: "Course build: AI Automation With n8n (No Code)" (CB12-xx).

- **What was planned before:** the catalog plan said "keep; extends the single n8n lesson in AI for Beginners;
  reuses core-ai, core-data". The site has a **Coming-soon shell with no sections and no enrolments** (checked live on
  22 Dec through the public catalog API), so nothing is replaced and no learner records are in the way.
- **Research:** the n8n documentation was read on 22 Dec. n8n 3.0 is stable from 3.4.1 (26 Nov 2026; the docs list
  3.7.4). It changed things a course must get right:
  - Self-hosting is Docker only.
  - Legacy nodes were removed: Function, Cron, Interval, Read PDF, the legacy OpenAI nodes, Manual Chat Trigger and
    In Memory Vector Store.
  - Edits autosave as drafts, and **Publish** puts a version into production.
  - The new Agents area (Agent Builder) is in Preview, so the course teaches the AI Agent node.
  - Also current: the Guardrails node, human review for agent tools, MCP Client Tool and MCP Server Trigger,
    evaluations and data tables.
  - The n8n Cloud trial is 14 days of Pro with capped executions.
- **Improved:**
  - **For non-programmers.** It is a skills course, not an exam course, so there is no mock-test pack. Every term is
    explained, and nothing is coded beyond short expressions.
  - **10 sections, 47 lessons, 22 short labs and 10 quizzes**, built in this order:
    - n8n and where to run it
    - workflow basics
    - connecting apps
    - AI building blocks
    - everyday AI tasks (classify, extract, summarise)
    - AI agents
    - RAG and MCP
    - people in the loop, errors and testing
    - safety and cost
    - self-hosting for real, and a capstone
  - **Reuse first.** 13 library lessons are reused as written: `core-security.06`, `core-ai.02/.03/.05/.06/.07/.08/.09/.10/.12`
    and `core-ai-risk.01/.02/.07`. The other 34 lessons belong to this course. `core-data` doesn't exist yet and
    isn't needed.
  - **Labs at no cost.** Every lab runs in the learner's own n8n, either self-hosted in Docker or on the n8n Cloud free
    trial. The labs build one AI request desk: form, AI triage, data table, notifications, daily digest, chat agent
    with tools, memory and a document knowledge base, human approval, guardrails, error alerts, an evaluation test set
    and an MCP server.
  - **API keys are explained.** Each lab says what needs a model API key (a Google Gemini free-tier key from Google
    AI Studio works). Keys live only in n8n credentials. One lesson and one lab show how to export and share a
    workflow with no keys or personal data in it.
  - **Every video names this course or no course** (P10-41). The 13 reused lessons' renderer jobs are checked
    before publishing, as CB3-07 did.
  - **Written in Claude Code sessions** (owner): one subagent per section writes the notes, English video scripts,
    labs and quiz. Each item is saved through the generator's own checks and save path, so the files match API-written
    ones. Two other agents then review sections 1–5 and 6–10.
  - **English only**, as for CB2 and CB3.
  - **Publishing:** ₹129 (47 lessons, the "medium" size band), once every lesson has its video and the live checks pass.
### Course build: AWS Certified Security – Specialty (SCS-C03) (`aws-certified-security-specialty-exam-prep`) · improved before building (v41)

Owner (22 Dec, from the parent session): build row 3 of `docs/curriculum-resume.md` end to end, with a mock-test pack,
and publish it once every lesson has its video. Then (22 Dec): "no dont use keys for it / use claude code usage", so
the content is written in this session by subagents, as CB1 was. Tracker: "Course build: AWS Certified Security –
Specialty (SCS-C03)" (CB5-xx). The model is CB3 (v32).

- **What was planned before:** the catalog plan said "reuses AWS Foundation security/IAM lessons, core-security and
  DevSecOps" and "confirm the current code (SCS-C02 vs SCS-C03)". The AWS Foundation lessons live only in the LMS
  database and the planned `aws-iam`, `aws-security`, `aws-net` and `aws-ops` modules were never written. The site
  has no course with this slug and no certification for this exam (checked 22 Dec): a new course, nothing to replace.
- **Exam research:** SCS-C03 replaced SCS-C02 on 2 Dec 2025. The guide (v1.0, 26 Mar 2026) and the certification page
  were read on 22 Dec and transcribed into wm-content `generator/inputs/exam-guides/<slug>.md`: Detection 16%,
  Incident Response 14%, Infrastructure Security 18%, Identity and Access Management 20%, Data Protection 18%,
  Security Foundations and Governance 14%; 65 questions (50 scored), 170 minutes, pass 750 of 1,000, US$300. New
  in C03: GenAI guardrails and the OWASP Top 10 for LLM Applications, OCSF, masking sensitive data, imported key
  material, keys and certificates across Regions.
- **Improved:**
  - **Follows the guide, not the old plan.** 14 sections: start here; IAM authentication; IAM authorization;
    multi-account governance; secure deployment and compliance; logging; detection; incident response; edge;
    network; compute (including GenAI guardrails); data in transit; data at rest; final review. Every lesson is
    tagged with its domains.
  - **New shared AWS modules for the AWS courses that follow** (SAA, SysOps, DevOps): `aws-iam.01-06`,
    `aws-ops.01-02`, `aws-security.01-04`, `aws-net.01`, plus the planned `core-security.05`; written course-neutral.
    86 lessons: 11 reused (`core-exam.01/.02/.04/.06/.07/.08`, `core-security.03/.04/.10`, `core-ai-risk.02`,
    `aws-ai.09`), 14 new shared, 61 course-only. Large course: ₹149 by the owner's size band.
  - **Labs that cost cents, in the learner's own account.** 22 labs in us-east-1, in the console and
    AWS CloudShell, each with a cost note and clean-up, at most 20 minutes each (decision P9-28): assume a role and presign, a permissions boundary, Access
    Analyzer, an SCP in a new organization, cfn-guard, Config auto-remediation, a protected trail with Athena, flow
    logs with Logs Insights, GuardDuty alerts by email, a root sign-in alarm, an EC2 containment drill, a leaked-key
    drill, CloudFront with OAC and a WAF rate rule, an isolated subnet with Network Access Analyzer, Inspector on a
    container image, Session Manager with IMDSv2, a TLS-only bucket policy, a KMS key policy, Object Lock
    (governance mode only), log masking and a final clean-up check. Never Shield Advanced, Network Firewall or
    Object Lock compliance mode (cost or irreversibility); free trials are named with "note the end date".
  - **Written in the session, checked by the generator's own code.** Each answer is the API writer's schema and is
    saved only after the renderer's `validate-jobs --strict` and the generator's style, quiz and lab checks pass;
    two independent reviews split by sections follow.
  - **Every video names this course or no course** (P10-41): new lessons sync with `course_title: ""`; the reused
    `core-security.04` and `core-security.10` jobs still name "DevSecOps: Secure the Pipeline" (and GH-200/GH-500
    for their other ids): checked on the ids the site links, set to `""` and re-rendered before publishing.
  - **English only**, as for CB2 and CB3.
  - **Mock tests:** two practice exams of 65 questions, split by weight 10/9/12/13/12/9, about one in six "Choose
    two", explanations and AWS references (every URL checked), written in the session and reviewed independently
    for accuracy. The pack creates the certification (none exists) and links the course.
  - **Publishing:** authorised by the owner at ₹149 once every lesson has its video and the live checks pass.
### Course build: Certified Argo Project Associate (CAPA) (`capa-argo-exam-prep`) · improved before building (v40)

Owner (22 Dec, wave 3, "more courses"): build row 7 of `docs/curriculum-resume.md` end to end and publish it, written
in the session (owner: "no dont use keys for it / use claude code usage"). Tracker: "Course build: Certified Argo
Project Associate (CAPA) Exam Prep" (CB9-xx).

- **What was planned before:** the catalog plan said "cheap add-on to GitOps with Argo CD; reuses gitops-with-argo-cd
  modules, k8s-*, core-cicd.05, core-exam; ~8 new lessons". None of those Argo or Kubernetes modules exist yet
  (GitOps with Argo CD is an unwritten plan), so almost everything is new. The course and a CAPA certification don't
  exist on the site.
- **Exam research:** the CNCF curriculum (`CAPA_Curriculum.pdf`) and the Linux Foundation certification page were read
  on 22 Dec and transcribed to wm-content `generator/inputs/exam-guides/`: Argo Workflows 36%, Argo CD 34%, Argo
  Rollouts 18%, Argo Events 12%; online proctored multiple choice, 90 minutes, US$250 with one retake, valid 2 years.
  The LF page states no question count or pass mark; candidates report 60 questions and 75%, so lessons say "about"
  and point to the handbook. Current versions: Argo CD 3.6, Workflows 4.1, Rollouts 1.11, Events 1.9.
- **Improved:**
  - **Follows the curriculum, not the old "add-on" idea.** 11 sections: start here (exam, Kubernetes custom
    resources and controllers, the lab); Argo CD in four (fundamentals, sync, Helm and Kustomize, reconciliation
    patterns); Argo Workflows in three (fundamentals, steps/DAGs/templates, artifacts and data processing); Argo
    Rollouts; Argo Events; a final review of how the four fit together, two domain reviews and exam strategy.
  - **Starts the GitOps library:** 22 new shared lessons `gitops-argo.01-22` (Argo CD and Argo Rollouts), written
    course-neutral so GitOps with Argo CD (row 48) can list them; 26 course-only lessons (exam, lab, Argo Workflows,
    Argo Events, reviews); 6 `core-exam` lessons reused (their videos were made course-neutral by CB3-07).
    `core-cicd.05` is not reused: its video still names another course. 54 lessons in all, so ₹149 by size.
  - **Free labs.** 17 short labs on a local kind cluster (Docker, or a GitHub Codespace), UIs by port-forward on
    localhost only. Argo CD deploys from the learner's fork of `argoproj/argocd-example-apps` (guestbook, Helm,
    Kustomize, sync waves, app of apps, ApplicationSet); Workflows uses the quick-start manifest with MinIO
    (artifacts, a map-reduce job); Rollouts uses the `rollouts-demo` images (canary, blue-green with a failing
    analysis); Events runs a webhook that starts a workflow.
  - **Written in the session, in the generator's formats.** The free generator dry run writes the exact prompts
    (76 items; the API would have cost about US$18). Nine writer agents answer them, each checking its work against
    the projects' own docs and examples, and a harness runs every answer through the generator's own checks and
    save code (renderer `validate-jobs --strict`, style, quiz and lab checks). Two different agents review.
  - **Mock tests:** two 60-question practice exams split by weight 22/20/11/7, written in the session and reviewed
    independently; the pack creates the CAPA certification and links the course.
  - **English only.** Published at ₹149 once every lesson has its video (owner's wave authorisation).

### Course build: GitHub Administration (GH-100) (`github-administration-gh-100-exam-prep`) · improved before building (v39)

Owner (22 Dec, wave 2): build row 6 of `docs/curriculum-resume.md` end to end and publish it, written in the session
with subagents ("use Claude Code usage", no API key). Tracker: "Course build: GitHub Administration (GH-100) Exam Prep"
(CB8-xx).

- **What was planned before:** the catalog plan said "new course, reuses gh-platform, gh-collab, gh-security,
  core-security.02, gh-actions (runners), core-exam; ~14 new lessons; enterprise/org settings are new material". The
  course doesn't exist on the site yet.
- **Exam research:** the Microsoft Learn study guide (exam GH-100, "GitHub Enterprise Administrator", skills measured
  as of July 2026, a significant rewrite) and the "GitHub Administration" certification page were read on 22 Dec and
  transcribed to wm-content `generator/inputs/exam-guides/`: identities and access 15–20%, administer the enterprise
  environment 10–15%, secure software development and compliance 25–30%, GitHub Actions 20–25%, monitor and optimize
  usage 10–15%; 100 minutes, 700 to pass, English only, no published question count. The guide now names GHEC with
  EMU, GHEC with data residency, GHES, enterprise teams, support bundles, Azure private networking, third-party vaults
  and metered usage reports, so the plan covers each.
- **Improved:**
  - **Follows the guide, not the old estimate.** 15 sections in a teaching order (deployment and licensing first,
    then identities, roles, policies and rulesets, audit logging, repository security in two sections, API access,
    Actions in three, support and standards, usage and cost, final review), every lesson tagged with its domains.
  - **Reuse first, and a new administration library.** 79 lessons: 35 reused as written (`gh-admin.01-02`,
    `gh-platform.06`, `gh-collab.05-07`, nine `gh-security`, eleven `gh-actions`, `core-security.02/.09`, six
    `core-exam`); 25 new shared lessons (`gh-admin.03-23` for enterprise administration, `gh-actions.58-61` for Actions
    settings, larger runners and Azure private networking, ARC and vaults) that later GitHub Enterprise courses can
    reuse; 19 course-only lessons (exam, practice setup, licence monitoring, IdP choice, access reviews, rulesets at
    scale, response plan, rate limits, sharing workflows, runner troubleshooting, secret design, standards, usage,
    reviews). 79 lessons, so ₹149 by the size rule.
  - **Labs that cost nothing.** 21 labs build one practice organization in the learner's free account with public
    repositories (security features free): 2FA, teams and least-privilege access, policies, a ruleset targeted by a
    custom property, the audit log, a security configuration and alerts, SECURITY.md and a draft advisory, token
    approval and a GitHub App, Actions policies, a shared reusable workflow, an ephemeral self-hosted runner in a
    Codespace, scoped secrets, organization defaults and cost controls. Steps needing Enterprise Cloud are marked
    optional (trial); GHES-only tasks are shown in lessons.
  - **Written in the session, in the generator's formats.** The generator's dry run (free) writes the exact prompts
    the API would get (80 items; the API would have cost ≈US$18). Agents answer them, and each answer goes through
    the generator's own checks (renderer `validate-jobs --strict`, style, quiz and lab checks) and save code, so the
    files, the import and "Sync to renderer" are unchanged. Different agents review the content, split by sections.
  - **Mock tests:** two practice exams split by the domain weights, written in the session and reviewed
    independently; the pack creates or fills the certification and links the course.
  - **English only.** Published at ₹149 once every lesson has its video (owner's wave-2 authorisation).

### Course build: Cloud and DevOps Interview Prep (`cloud-devops-interview-prep`) · improved before building (v38)

Owner (22 Dec, from the parent session): build row 4 of `docs/curriculum-resume.md` end to end to published, one
session per course. Tracker: "Course build: Cloud and DevOps Interview Prep" (CB6-xx).

- **What was planned before:** the catalog plan said "career, skills, rank 7: turns capstones into portfolio
  stories and covers scenario interview questions; mostly new talking-head lessons; no exam; ~10 new lessons",
  reusing `core-exam.08` and the AI for Beginners portfolio lesson. The live site had no course with this slug.
- **Improved:**
  - **Built from what hiring managers ask for, not an exam guide:** 10 sections in the order of a job search:
    roles and the hiring process, resume (ATS, impact bullets, freshers and switchers, tailoring, AI used safely),
    LinkedIn, GitHub and referrals, portfolio projects, two project sections, technical fundamentals (Linux and
    networking, cloud, Kubernetes, CI/CD, Git, IaC), troubleshooting scenarios, system design basics, behavioural
    rounds, the HR round and offers (CTC, notice periods, remote and overseas offers), a job-search system. India
    first, with remote and overseas roles; no job-market statistics or salary figures.
  - **Learners build and publish a portfolio** in their own GitHub account on free allowances, no cloud bill: a
    private `career-kit` repository (skills map, resume, tailored copies, LinkedIn draft, answer bank, design doc,
    STAR story bank, a GitHub Projects job board), a profile README, a GitHub Pages site and a public
    `devops-portfolio-app` (Flask, Dockerfile, GitHub Actions to GHCR, a v1.0.0 release, Prometheus and Grafana with
    Docker Compose, Terraform checks, a runbook and a postmortem) built in Codespaces. 18 labs of 12–20 minutes.
  - **Reuse and new shared lessons:** 45 lessons: 3 reused (`core-ai-risk.07`, `gh-platform.11`, `core-exam.08`),
    7 new shared `core-career.01-07` (resume screening, impact bullets, LinkedIn, convincing projects, README with a
    diagram, runbooks and postmortems, STAR) that capstones and other courses can reuse, 35 course-only. Library
    lessons on pipelines, OIDC and GitHub Pages were not reused: their videos name other courses (P10-41, each would
    need a re-render) and the interview angle differs.
  - **Premium Career fits naturally:** lessons mention the site's CV builder, ATS check, AI mock interviews and
    applications tracker as optional help.
  - **Written in Claude sessions, not with the API key** (owner, 22 Dec, change of plan): parallel writing agents
    answer the generator's own prompts (from the free dry run) and save through its own check and save code, so
    validate, check, build-bundle, the import and "Sync to renderer" work unchanged; two different agents review.
  - **English only; published at ₹129** (45 lessons, medium) once every lesson has its video and the live checks pass.
### Course build: Prometheus Certified Associate (PCA) (`prometheus-certified-associate-pca-exam-prep`) · improved before building (v37)

Owner (22 Dec, wave 2): build row 5 of `docs/curriculum-resume.md` end to end and publish it. Then (22 Dec, same day):
"no dont use keys for it / use claude code usage": the content is written in the session, not by the paid API.
Tracker: "Course build: Prometheus Certified Associate (PCA) Exam Prep" (CB7-xx).

- **What was planned before:** the catalog plan said "new course, reuses core-obs, obs-prometheus, obs-grafana,
  core-exam, ~6 new lessons". Only `core-exam` exists; `core-obs` is planned in `library.json` but unwritten, and
  there is no `obs-prometheus` or `obs-grafana` module yet. The course doesn't exist on the site.
- **Exam research:** the CNCF curriculum (PCA_Curriculum.pdf), the Linux Foundation and CNCF certification pages and
  the LF multiple-choice exam FAQ were read on 22 Dec and transcribed to wm-content `generator/inputs/exam-guides/`:
  Observability Concepts 18%, Prometheus Fundamentals 20%, PromQL 28%, Instrumentation and Exporters 16%, Alerting &
  Dashboarding 18%; 60 multiple-choice questions, 90 minutes, 75% to pass, US$250 with one retake, valid 2 years.
  The curriculum names no Prometheus version; 3.17 is current, so lessons teach Prometheus 3 and flag 2.x differences.
- **Improved:**
  - **Follows the curriculum.** 12 sections: start here; observability concepts; Prometheus fundamentals in two;
    PromQL in three (it is 28%), with a query drill; instrumentation and exporters; alerting and Alertmanager;
    Grafana dashboards and SLOs; Kubernetes and what changed in Prometheus 3; final reviews, traps and exam day.
  - **Builds the shared observability library** the Observability course (row 49) and others will reuse: 47 new
    shared lessons (`core-obs.01-08`, `obs-prometheus.01-37`, `obs-grafana.01-02`), written course-neutral with
    `course_title: ""` videos; 6 `core-exam` lessons reused; 8 course-only lessons (exam overview, lab setup, query
    drill, Prometheus 3 changes, three rapid reviews, traps). 61 lessons in all, so ₹149 by the size rule.
  - **Labs that cost nothing.** 10 labs build one `pca-lab/` Docker Compose stack, in a GitHub Codespace or on the
    learner's computer: Prometheus 3.17, two node exporters, Grafana 13, an instrumented Python app, blackbox
    exporter, Pushgateway and Alertmanager; file-based discovery and relabeling, recording and alerting rules,
    SLO burn-rate alerts and a dashboard. Images are pinned; every lab checks with `promtool` or `amtool`.
  - **Written in the session, in the generator's formats.** The generator's dry run (free) writes the exact prompts
    the API would get (77 items; the API would have cost ≈US$9.59). Agents answer them, and a new
    `tools/ingest_answers.py` runs each answer through the generator's own checks (renderer `validate-jobs --strict`,
    style, quiz and lab checks) and save code, so the files, the import and "Sync to renderer" are unchanged.
    Different agents review the content, split by sections.
  - **Mock tests:** two 60-question practice exams, as long as the real one, split by weight 11/12/17/10/10, written
    in the session, reviewed independently; the pack creates the certification and links the course.
  - **English only.** Published at ₹149 once every lesson has its video (owner's wave-2 authorisation).

### Course build: Google Cloud Professional Cloud DevOps Engineer (`google-cloud-professional-cloud-devops-engineer-exam-prep`) · improved before building (v45)

Owner (22 Dec, wave 3): build row 9 of `docs/curriculum-resume.md` end to end to published, in its own session.
Tracker: "Course build: Google Cloud Professional Cloud DevOps Engineer Exam Prep" (CB11-xx). The model is CB2
(v30) and CB1 (v26).

- **What was planned before:** the catalog plan said "new course, reuses gcp-*, core-obs, core-cicd, core-iac,
  k8s-*, core-exam, ~14 new lessons". The site has **no course and no certification** with these slugs (checked
  22 Dec), so the import creates the course as Coming soon and the mock-test import creates the certification.
- **Exam research:** Google replaced the exam guide on **23 Nov 2026**. The new guide (read 22 Dec) is transcribed to
  wm-content `generator/inputs/exam-guides/<slug>.md`: five sections, foundational infrastructure and governance
  ~18%, CI/CD pipelines ~30%, SRE ~18%, observability and troubleshooting ~22%, performance and cost ~12%. New in
  this version: agents everywhere (GKE Agent Sandbox, MCP servers, Antigravity, Gemini Cloud Assist, telemetry from
  ADK and Agent Platform, Provisioned Throughput, token consumption), Application Design Center, Network
  Connectivity Center, Flux, serverless environments, short-lived credentials and feedback loops. Exam facts
  (certification page): 2 hours, 50–60 multiple-choice and multiple-select questions, US$200 plus tax, English and
  Japanese, online or onsite.
- **Improved:**
  - **Written in Claude sessions, not with the API** (owner, 22 Dec: "use Claude Code usage", replacing the
    API plan): as CB1, subagents write each section's notes, English video scripts, labs and quiz in the files the
    generator produces, and other subagents review them. The generator's own checks run on every file (the
    renderer's `validate-jobs --strict`, style, quiz and lab checks) through a small offline ingest step, so
    validate, check, build-bundle, the import and "Sync to renderer" work unchanged. No Anthropic API spend.
  - **Follows the new guide, not the old plan.** 14 sections in guide order (D1 in four, D2 in three, D3 in two,
    D4 in three, D5 in one, then exam strategy and a two-part review), every lesson tagged with its sections.
  - **Reuse first, and shared Google Cloud lessons for the courses that follow** (ACE, Cloud Architect, Google
    Cloud Foundation): reused as written `core-exam.02/.04/.06/.07`, `core-iac.06`, `core-cicd.03/.05/.06`; new
    shared lessons in the planned `gcp-start`, `gcp-iam`, `gcp-ops` and `gcp-security` modules; the rest course-only.
    `core-obs` is left to the Prometheus course (CB7) building at the same time, so two sessions never write the
    same key.
  - **Labs that cost cents.** About 18 short labs in the learner's own project (`devops-lab-<initials>`,
    `us-central1`) with a budget alert and clean-up, building one small service `hello-devops` along the way:
    Terraform with remote state, Cloud Build to Artifact Registry, Cloud Deploy to Cloud Run with an approval, a
    canary and a rollback, Secret Manager, Artifact Analysis, an SLO with a burn-rate alert, autoscaling, log sinks,
    log-based metrics, uptime checks, dashboards, alerts and Cloud Trace. No GKE cluster is left running; the last lab
    deletes everything.
  - **English only**, as for CB2 and CB3.
  - **Mock tests:** two 50-question practice exams split by the section weights (9/15/9/11/6), written in the
    session in the `mock` stage's file format, reviewed independently for accuracy, `link_courses` to this course,
    imported with `import_mock_tests` (creates the certification).
  - **Every video names this course or no course** (P10-41/42): reused lessons' renderer jobs are checked.
  - **Publishing is authorised** once every lesson has its video and the live checks pass: price by size in the
    ₹50–150 band (₹149 over ~50 lessons).

### Course build: AWS Certified AI Practitioner (AIF-C01) (`aws-certified-ai-practitioner-exam-prep`) · improved before building (v32)

Owner (22 Dec, from another session): build row 15 of `docs/curriculum-resume.md` end to end, written with the
Anthropic API, plus a mock-test pack. Tracker: "Course build: AWS Certified AI Practitioner (AIF-C01)" (CB3-xx). The
model is CB2 (v30).

- **What was planned before:** the catalog plan said "~70% references to core-ai, core-ai-risk and aws-ai" and
  "core-exam". The LMS has a Coming-soon shell with **no sections** (checked live on 22 Dec), so nothing is replaced
  and no learner records are in the way. The certification `aws-certified-ai-practitioner` exists (85 learners on the
  certification page), with empty exam facts, domains and FAQs; there was no AIF-C01 mock-test pack.
- **Exam research:** the official exam guide (revision 1.2 of 29 Oct 2026) and the certification page were read on
  22 Dec and transcribed into wm-content `generator/inputs/exam-guides/<slug>.md`: five domains, Fundamentals of AI
  and ML 20%, Fundamentals of GenAI 24%, Applications of Foundation Models 28%, Guidelines for Responsible AI 14%,
  Security, Compliance, and Governance for AI Solutions 14%; 65 questions (50 scored), 90 minutes, pass 700 of 1,000,
  US$100. The guide now names Amazon Quick, Kiro, Strands Agents, Amazon Bedrock AgentCore (Identity, Policy),
  agentic AI, MCP and context engineering, so lessons use those names and say "check the current documentation" for
  console paths and prices.
- **Improved:**
  - **Follows the guide, not the old plan.** 13 sections in guide order (D1 in three sections, D2 in two plus
    agents, D3 in four, D4 and D5 one each), the first on the exam and the account, the last a service-matching
    drill and a two-part domain review. Every lesson is tagged with its domains.
  - **Reuse first, and new shared lessons for the AWS AI courses that follow.** 75 lessons: 18 library lessons reused
    as written (`core-exam.01/.02/.04/.06/.07/.08`, `core-ai.01-.06/.09/.10`, `core-ai-risk.01/.02/.05/.07`); 13 new
    shared lessons, the four planned `core-ai` ones (embeddings, RAG, prompting vs RAG vs fine-tuning, choosing a
    model) and a new `aws-ai` module (`aws-ai.01-09`: AI services, SageMaker AI, Bedrock, the AWS GenAI stack,
    Knowledge Bases, agents, Prompt Management, Guardrails) that the Bedrock and AIP-C01 courses can reuse; 44
    course-only lessons.
  - **Labs that cost cents.** 16 short labs (10–15 minutes) in the learner's own AWS account, us-east-1, mostly in
    the console (AWS CloudShell is out of the exam's scope). Amazon Nova models and Titan embeddings; the knowledge
    base uses Amazon S3 Vectors and warns that OpenSearch Serverless bills by the hour; no SageMaker endpoint is ever
    deployed. Four labs build one IT help-desk assistant (knowledge base → agent → guardrail → logging) and the last
    one cleans up everything. The 2025 Free Tier change means no lab promises a free allowance.
  - **Every video names this course or no course** (owner incident, 22 Dec; P10-41/42). New shared lessons render
    with `course_title: ""` (wm-content #16). Each reused lesson keeps its one video; its renderer job is checked and,
    if it still names another course, set to `""`, claimed with `rerender_video_lessons` and re-rendered (one `only`
    run at a time). The report lists every lesson's job `course_title` and stills of the opening and the end of every
    reused lesson. Nothing is published before this passes.
  - **English only**, as the owner chose for CB2.
  - **Cost:** the dry run estimates 86 calls at about US$10.47 with the Batch API, so US$12–15 with retries.
  - **Mock tests:** two practice exams of 65 questions, as long as the real exam, split by weight 13/16/18/9/9, with
    explanations and official AWS references, written by the API through the `mock` stage that CB2-11 adds to the
    Curriculum workflow, then reviewed independently for accuracy. The pack fills the certification's empty facts
    (`certification_fill_empty`, CB2-12) and the course is linked to the certification so the course and lesson pages
    show the mock-test card.
  - **Publishing and the price stay with the owner** (₹50–150 by size, decision of 20 Dec): recommended once every
    lesson has its video and the course-name check passes.

### Course build: Google Cloud Professional Agentic Architect (`google-cloud-professional-agentic-architect-exam-prep`) · improved before building (v30)

Owner (21 Dec): build row 20 of `docs/curriculum-resume.md` end to end, **written with the Anthropic API** (not by
hand in a session). Tracker: "Course build: Google Cloud Professional Agentic Architect" (CB2-xx).

- **What was planned before:** the catalog plan said "reuses ai-agents, ai-mcp, ai-eval, gcp-ai,
  gcp-foundation-modules, core-exam" and flagged a doubt about the exam's name and guide. The LMS has a Coming-soon
  shell with no sections, so nothing is replaced.
- **Exam research:** the certification is real. The official English exam guide was read on 21 Dec and transcribed
  into wm-content `generator/inputs/exam-guides/<slug>.md`. It has five sections: low-code agents ~13%, coding agents
  ~17%, custom agents ~33%, evaluating and deploying ~22%, securing and governing ~15%, plus a tool list. The exam has
  two parts: a proctored multiple-choice exam, then hands-on labs in Google Skills for those who pass it.
- **Improved:**
  - **The guide goes to the writer.** The generator now puts an exam-prep course's transcribed guide into the
    cached course context and the outline prompt. Lessons use the guide's product names (many are new or renamed:
    Agent Runtime, Agent Search, Workflow Builder, Agents CLI, Antigravity, Agent Gateway, Agent Identity, Agent
    Registry), and lessons say "check the current documentation" where details may move.
  - **Planned in the session, written by the API.** The outline (`generator/inputs/outlines/<slug>.py`) has 10
    sections, 53 lessons, 17 short labs and 10 quizzes. Of the lessons, 7 reuse written library lessons, 7 are new
    shared lessons (gcp-ai.01-05, core-ai-risk.04, core-exam.05) and 39 belong to this course only. Custom agents (33%)
    spans three sections. The generator writes the notes, English video scripts, quizzes and lab guides.
  - **The Curriculum workflow moves to wm-content (P10-09).** It is run by hand and is a dry run by default. In write
    mode it commits whatever it finished, even when some items fail, so a limit or outage no longer throws away paid
    work, and it opens a PR. The key is the wm-content Actions secret `ANTHROPIC_API_KEY` (owner, 22 Dec).
  - **Labs that cost little.** Every lab runs in one lab project with a budget alert. Gemini Enterprise and CX
    Agent Studio need paid editions, so the low-code labs use Agent Platform Studio and Agent Search, with clean-up.
    Retrieval uses BigQuery vector search rather than a Vector Search endpoint, which bills while deployed. One
    support-desk agent is built across the labs.
  - **English only** (owner, 22 Dec: "I don't want Hindi"): no `video.hi.json` for this course.
  - **Cost:** the dry run estimates 73 calls at about US$8.71 with the Batch API, so US$9–15 with retries.
  - **Publishing and the price stay with the owner** (₹50–150 by size, decision of 20 Dec).

### Course build: Linux: Zero to Pro (`linux-for-beginners`) · improved before building (v26)

Owner (19 Dec): "a new course with its content development e2e", in its own session, written by Claude (the API
spend limit is stopped, Y-32). First course of `docs/curriculum-resume.md`. Tracker: "Course build: Linux: Zero to
Pro" (CB1-xx).

- **What was planned before:** the catalog plan (`reuses`: core-linux, core-shell, core-net, core-security) and
  the old 25-lesson outline in the LMS (titles only, Coming soon, 145 enrolments). Nothing Linux-related has a
  recorded video, so nothing is thrown away.
- **Improved:**
  - **One lesson, many courses.** 18 shared library lessons are written for the first time here (core-linux.01-10,
    core-shell.01-06, core-net.11, core-security.08) and one is reused as written (core-security.01, already
    rendered). LFCS prep, Docker, Kubernetes and every cloud VM lab can list them later. 19 course-only lessons
    cover what the library doesn't (the shell itself, help, editors, archives, redirection, PATH, special
    permissions, repositories, disks, server health, Linux networking, file transfer, firewalls, SSH and sudo
    hardening, patching, the capstone, troubleshooting, next steps).
  - **10 sections, 38 lessons, 26 short labs, 10 quizzes.** Lesson, lab, one or two lessons, lab; each lab 10 to
    15 minutes, right after the lesson it practises, building toward one server.
  - **Labs that really run.** Sections 1-5 run in a free GitHub Codespace (zero install). From processes and
    services on, labs need a real systemd machine, which a Codespace isn't: learners make a free local Ubuntu
    server, `web01`, with Multipass (Windows, macOS, Linux). Commands are checked in a Linux container where
    possible.
  - **Bilingual from day one:** every lesson gets `video.json` and a Hinglish `video.hi.json` (Hindi voice
    `hm_psi`), including the reused core-security.01, which had none.
  - **Old lessons:** the 25 placeholders sit in 6 old sections; the content import keeps sections it doesn't know,
    so removing them is a replace. It is checked with a dry run first; learner records on them stop it and become
    an owner question.
  - **Videos** need the lesson ids from the site: rendering waits for the renderer sync (P10-13). Everything the
    sync needs (scripts in both languages, YouTube text) is in the library; no job files are written by hand.
  - **Publishing stays with the owner**, with a checklist in "Waiting on you".

### SEO: course pages rank higher (`SEO-xx`) · improved before building (v33)

Owner brief (22 Dec, handed over from the AZ Labs session): rank webmagicinformatica.com higher on Google, starting
with `/courses/azure-foundation`. Tracker: "SEO: course pages" (SEO-xx).

- **Already good (checked 22 Dec):** title, robots meta, canonical, Open Graph and Twitter tags, a working OG image,
  alt text, one H1, ~2,300 server-rendered words, fast response, in `sitemap.xml`.
- **Improved before building:**
  - **robots.txt** comes from Admin → Website & SEO, so the route adds the `Sitemap:` line when the admin text has
    none, instead of relying on the setting (SEO-01).
  - **Course JSON-LD:** Google retired the Course info rich result in 2025 (Search Central blog, 12 Jun 2025;
    dropped from Search Console in Sep 2025), so the Rich Results Test will not show a Course result whatever we
    add. Bing and AI search still read the markup and it costs nothing, so it is completed anyway: full plain-text
    description, `image`, `inLanguage`, `offers.category` (Free/Paid), `hasCourseInstance` (`courseMode` Online,
    `courseWorkload` from the course's total duration as an ISO 8601 duration). Checked against schema.org
    (Schema Markup Validator), not the Rich Results Test (SEO-02).
  - **Descriptions are shortened at a sentence or word boundary sitewide**, never mid-sentence where a sentence
    fits (SEO-03); the Azure Foundation description itself is rewritten to ~155 characters in wm-content.
  - **BreadcrumbList JSON-LD** (Home > Courses > course) on every course page (SEO-04).
  - **Search terms:** the Azure Foundation SEO title and the first line of its description use the words people
    search ("Azure course", "hands-on labs", "AZ-104"). The course name and H1 stay "Azure Foundation" (it is on
    certificates and orders); renaming is an owner question (Y-38). No price in the copy: it would go stale when
    the price changes, and the price is in the Offer markup (SEO-05).
  - **Search Console** (read-only service account) once its credentials arrive: not-indexed reasons and search
    queries, reported to the owner (SEO-06). Page weight (~490 KB of HTML) comes later (SEO-07).
- **The 7 GitHub courses' content is not changed**; code changes reach their pages like every other course page.

### Complete learning paths, certification paths and a jobs section (`PATH-xx`) · improved before building (v87)

Owner (24 Dec): "Go through all the learning paths, certification paths, career path, and make sure that we have
all the relevant courses added to them. If there is any course which is not planned, plan those courses as coming
soon and place it at least. And also work on this job wala thing" (a "jobs this path prepares you for" section,
for marketing).

- **Found on 24 Dec:** 15 learning paths (9 career, 6 technology), 39 certification pages, 58 published and 6
  Coming-soon courses. **12 published courses are in no learning path** (all 12 new courses of the catalog plan:
  the five GitHub exam preps, LFCS, PCA, CAPA, Vault, Google Cloud DevOps Engineer, AWS Security Specialty,
  Interview Prep). Several career paths miss courses the role needs (FDE: Python, Git, AI coding assistants,
  LLMOps). **14 of 15 path pages have no outcomes, audience, prerequisites, FAQs or stages** (only FDE, #312).
  13 certification pages list only the exam course, with no prerequisite steps; GH-900, GH-200, GH-300 and GH-500
  have courses but no certification page. The jobs board has about 20 live jobs, matched to courses by skill tags;
  path pages show nothing about jobs.
- **Plan:**
  1. **Evidence first** (PATH-02): for each career path, 10–25 real job ads (India first, then global): role
     titles, top skills, experience asked. A skill most ads ask for and no course teaches becomes a planned course.
  2. **Planned courses as Coming soon** (PATH-04): a Coming-soon course page (title, description, price, "Notify
     me"), no lessons yet, built later as a normal course build (CB). Candidates, kept only if PATH-02 backs them:
     APIs, SQL and Integrations for AI Engineers; AI Agents and MCP; Cloud Security Fundamentals; Jenkins: Zero to
     Pro; Cloud Architecture and System Design. Prices follow the rule (₹129 medium, ₹149 exam prep or large), so no
     page shows ₹0.
  3. **Every path complete** (PATH-05): courses, order and stages (Foundations → core skills → deploy and run →
     certify → get hired); technology paths start with the topic's leader course as "Start here" (SEO-08). Every
     path gets outcomes, audience, prerequisites and FAQs, written plainly, with no job guarantees. A new
     **GitHub** technology path holds the five GitHub exam preps. All through admin scripts with a dry run first.
  4. **Every certification page has a route** (PATH-06, PATH-07): prerequisite courses before the exam course
     (an expert exam lists its associate course); certification pages for GH-900, GH-200, GH-300 and GH-500 with
     exam facts checked against the official pages (mock packs are a later build). The 6 duplicate pages (AUD-06)
     get the same steps, so whichever survives the merge is right.
  5. **"Jobs this path prepares you for"** (PATH-08..10) on every learning path and certification page:
     - the roles it leads to (title, one line on the work, typical experience), researched in PATH-02;
     - live jobs from our board that match: by role title or by at least two of the path's skills; count and up to
       3 examples (title, company, city; no apply links, as on course pages); hidden when there are none;
     - companies currently hiring on our board (names only, no logos);
     - a "See matching jobs" button (Premium shows match scores and apply links).
     No salary figures until we have sourced numbers. Admins can edit the roles in the path and certification
     editors.
- **Not touched:** course content, prices of existing courses, publish states of existing courses, videos.
- **Tested:** typecheck, lint, backend import, migration up/down, API checks, Playwright on desktop and iPhone 13
  (no horizontal scroll), report in `docs/testing/`, an independent review.

### Lab coverage: enough hands-on practice in every course (`LAB-xx`) · improved before building (v86)

Owner (24 Dec): too few labs; someone preparing for e.g. the Professional Agentic Architect exam doesn't get the
hands-on practice they need. Write the guides and labs now; the owner records the videos later.

- **Found on 24 Dec:** 931 labs in the 53 wm-content courses (the live catalog matches). Ratios run from 1 lab per
  lesson (Azure Foundation) to 1 per 10 (Professional Cloud Architect); 30 exam domains in 22 courses have fewer
  than 2 labs. The Agentic course meets the ratio (17 for 53 lessons) but its exam has a hands-on part 2 and 6 of
  its objectives have no lab.
- **Target:** at least 1 lab per 3.5 lessons, at least 2 labs per exam domain, and for the Agentic course every
  objective practised once. Not padded: 17 courses already meet it and get none.
- **Result: 264 new labs in 36 courses (931 → 1,195).** Per course, the gaps and the Agentic lab list:
  [`labs-plan.md`](labs-plan.md).
- **Order:** the Agentic course first (owner's example), then highest gap first. Streams by cloud (GCP 60, AWS 84,
  Azure 67, CNCF and other 47, GitHub 6), run in parallel child sessions; a different agent reviews each batch
  for technical accuracy before merge.
- **How:** written in-session (no API key, the 22 Dec rule), same files as today's labs (`guide.md` + `meta.json`,
  attached with `after_lesson`), each with goal, cost, prerequisites, steps with exact commands and expected
  output, verification, clean-up and troubleshooting; free tier or a few rupees; current product names checked
  against official docs. wm-content checks ("Library checks", "Import to the site" dry run) must pass; merging
  imports them into the published courses in place (added, nothing removed).
- **Videos:** none now. A lab without a video already shows just its guide, so no new marker is needed; every new
  lab goes into [`labs-to-record.md`](labs-to-record.md) (lab, course, environment).
- **Not touched:** lesson videos, renders, prices; no site code needed.

### Lab videos for every course (`LV-xx`) · improved before building (v102)

Owner (30 Dec): lab videos for the labs on all 63 live courses. Detail, numbers and costs:
[`lab-videos-plan.md`](lab-videos-plan.md).

- **Found on 30 Dec:** 1,380 labs; only Azure Foundation's 42 have a video (recorded on the lab VM, P9-31). The
  158 old YouTube lab videos are off the site (P8-40). The daily pipeline renders lessons only and its queue is
  empty. 770 labs are terminal-first, 610 mostly clicking in a web console. The Azure Foundation lab cards say
  "Azure Foundation · Hands-on lab", against the 22 Dec rule.
- **Owner decides the approach (Y-55, LV-00):** (a) generated narrated videos for every lab (₹0, no owner time,
  console steps shown as click paths); (b) owner records every lab (~700–800 hours); (c) generated for terminal
  labs, recorded for the 610 UI labs (~300 hours); (d, recommended) generated for every lab now, recordings later
  replace the most-watched UI labs. Also: English first or with Hindi.
- **Improved before building** (applies to (a), (c) and (d)):
  - Lab jobs in the renderer's daily pipeline (`jobs/labs/<course>/<nnn>-<lab_id>.json`, `kind: "lab"`), uploaded
    to the P9-30 lab endpoints; published state per lab id in `state/published.json` like lessons, so
    `only`, re-render and reconcile work unchanged. Takes over P10-21's generated cards (title and end card from
    lab data; no `cards.js`).
  - New scenes `terminal` (typed command, the guide's expected output, step counter) and `clicks` (breadcrumb
    click path, fields and values, the success message); no vendor screenshots.
  - Scripts live next to the guide (`labs/<key>/video.json`, the lesson format) and reach the renderer through
    wm-content's Sync to renderer, which now also reads the course's lab ids (`/ids` → `labs`).
  - **Gate:** a lab's script is written only once the shared per-lab status `testing/lab-test-results.json`
    (kept by the lab test run, LT-xx; a lab moves there only after its wm-content fix merged) says `pass` or `fixed`,
    and from wm-content `main`. A `"how": "static"` pass (console labs read, not run) is enough only for a script the
    owner records; a generated video, which shows exact output, needs `"how": "run"`.
  - No course name anywhere in a lab video; the renderer refuses a `course_title` and the sync writes none.
  - Order: courses by active learners; batches of one course, merged, then the next daily run renders them (no
    pre-queued runs).
  - Done means stills from the start, middle and end of every video and a test report in `docs/testing/`.
- **Not changing:** the lab recording VM; the renderer's history (no force-push).
- **Owner answer (Y-55, v103):** generated videos for every lab, one course at a time, the course named by the owner;
  English first. Until a course is named: shared support and one sample only.
- **Standing rule (owner, 30 Dec, v103):** big picture first, the why of every component, the result running at the
  end (URL, the whole flow, `curl`, evidence in each component), then clean-up shown. In `labs-plan.md` ("Rules for
  each new lab") and `lab-videos-plan.md`; every generated lab video follows it.

### Docker: Zero to Pro lab videos (`LV-17..LV-19`) · improved before building (v107)

Owner (2 Jan): start on this course's lab videos. 17 labs, all terminal-first, all `pass` or `fixed` with `how: run`.

- **Generated, English, one video per lab** (Y-55). 01-1 to 13-1, in course order.
- **Output from a fresh real run**, not typed from the guide: every guide runs in the labs' own dev container on a
  temporary GitHub runner job. The site's VM is not used (it serves production and is short of disk).
- **What a run without a GitHub account can't show** (GHCR login and push, Actions runs, package pages) is drawn as
  click paths with the guide's own wording, never as invented output.
- **Each video:** what is being built and how a request flows (a diagram), why each part is there, the steps, the
  result running, "done when", clean-up. No course name.

### Docker lab videos as real screen recordings (`LV-20..LV-23`) · improved before building (v108)

Owner (2 Jan), after the 17 generated videos went live: they replay commands in a drawn terminal and never open the
container. They will be replaced by real screen recordings.

- **Where:** a Linux desktop on a new Azure machine, used only for this, where each lab is done end to end (owner,
  2 Jan). SSH only from our server, shut down every night, deleted after the last lab. Not the site's VM and not the
  lab recording VM.
- **What is on screen:** VS Code attached to the lab's own dev container, which looks like the Codespace learners
  use, including the Ports tab; commands typed and run live; every web container opened in a real browser.
- **Say where it runs** (owner, later on 2 Jan): the video names the Azure machine, and says any other cloud or your
  own laptop with Docker Desktop works too. The guides offer the same choices; Codespaces stays as one of them
  (this widens the earlier "guides stay on Codespaces" answer). Steps on github.com need an account (Y-54 is deferred), so they
  stay as click cards until the owner gives one.
- **Kept:** the reviewed narration, the big-picture diagram, recap and captions. Long waits are cut or sped up.
- **One sample first (01-1)**; the other 16 start after the owner approves it. Live videos stay until replaced.

### ShopKart capstone: big picture, why, running app (`LV-10..LV-16`) · improved before building (v103)

Owner (30 Dec) on Azure Foundation's capstone (`azure-foundation.capstone-shopkart-1/2/3`, lesson
`azure-foundation.42`): "What are we exactly building?", the why of each component is missing, and the deployed app
is never opened. Fix the guides and the videos.

- **Found on 30 Dec:** there is no ShopKart app. Part 2 deploys Microsoft's quickstart image (a placeholder page),
  so nothing reads the images or the secret; the identity's roles are never exercised; part 3 is a query and a
  written review. The four `shopkart-network-*` labs are a separate multi-lab build (LV-16).
- **Improved before building:**
  1. **A real ShopKart** (small, ours): a Python web app with a product page (products and images read from the
     private `product-images` container with the managed identity), a cart, and checkout that writes the order to
     an `orders` container and returns an order receipt signed with the Key Vault secret (renamed
     `order-signing-key`, read through the identity by the Container Apps Key Vault reference). `/healthz` says
     which identity read storage and that the secret loaded (never its value). About 150 lines, in the guide.
  2. **Part 1 opens with the big picture:** what ShopKart is, the architecture diagram (shopper → Container Apps
     ingress → ShopKart → Blob `product-images` / `orders`, Key Vault, managed identity, Log Analytics), how one
     checkout flows, and which part builds what. Each component gets what / why / what breaks without it / the
     alternative not chosen (e.g. Key Vault vs an app setting, a user-assigned vs system-assigned identity, Blob vs a
     database for this size, Container Apps vs App Service or a VM). The identity gets Reader on images and
     Contributor scoped to the `orders` container only (least privilege, explained).
  3. **Part 2 builds and runs it** (superseded 31 Dec: the code is zip-deployed to App Service, no image; see the decision row): the image pulled from a ready public image (Y-56: `az acr build` is blocked on free-credit and student subscriptions and Cloud Shell has no Docker; the guide still shows the app's code and Dockerfile so learners see exactly what runs), deployed with the
     identity, the secret reference and env vars; then the URL opened and the whole flow walked (browse → add to
     cart → checkout → receipt), `curl` on `/healthz`, `/api/products` and `POST /api/orders`, and evidence: the
     order blob in `orders`, the log stream lines for each request, the secret reference resolved by the identity,
     and an anonymous image URL still refused. "Check your work" runs against the live URL.
  4. **Part 3** keeps the fleet query and the design review, adds a last live check, then clean-up shown step by
     step (group, purged vault, the empty list). Lesson 42 opens with the same big picture and the diagram.
  5. **Videos:** generated (Y-55), not the lab VM. Scenes: the architecture `diagram`, `clicks` for portal steps,
     `terminal` for commands with output from a real run, and a new renderer `browser` scene: a browser frame with
     the URL bar and a screenshot of our own ShopKart pages (no vendor screenshots) captured from that real run.
     Output is copied from the test run's real deploy (LT session, Azure test subscription, about ₹30-50 per run
     with clean-up the same day); without a real run there is no generated video and the owner gets a short
     recording script instead.
  6. **Replacing the three published lab videos:** the site refuses a new pipeline video on a lab whose video is
     older than 3 days (409). A lab "replace" path for the pipeline (admin-approved per lab, like lesson
     re-renders) is added with the videos; the old proxies stay in Blob.
- **Not changing:** the lab recording VM; other Azure Foundation lab videos and their cards (LV-09, not approved).

### SEO strategy: promote the best course in each topic (`SEO-08..15`) · improved before building (v84)

Owner (24 Dec): many courses, more being published; good courses should be promoted more than weak ones;
**Azure Foundation is the face of all the Azure courses**.

- **Why:** Google gives a topic only a few places. When ten Azure pages all say "Azure course", they split the
  signals and none ranks. One leader page per topic gets the broad search and most internal links; every other
  page owns one narrower search (its exam code) and points to the leader.
- **Found on 24 Dec:** 58 published courses, all complete from the outside (lessons, labs, quizzes), no learner
  ratings yet anywhere, so outside data can't tell good from weak; the signals are inside the site. A hub
  already exists, `/learning-paths/azure-cloud-path` ("Microsoft Azure"), but it lists Cloud Computing
  Fundamentals first. SEO-05 put "AZ-104" in Azure Foundation's description although the AZ-104 course (389
  learners) should own that search: fixed by the keyword map.
- **Plan:**
  1. **Leader per topic** (SEO-08, v85): the owner left the choice to Claude. **Azure: Azure Foundation**, on
     merit: the broadest beginner course, 42 labs (one per lesson; the exam courses have 10–16), and "Azure course"
     searches come mostly from beginners; the AZ-900, AZ-104, AZ-204, AZ-305, AZ-500 and AZ-400 courses keep their
     exam-code searches and link to it. Others: AWS Solutions Architect Associate (AWS Foundation is thin: 2
     quizzes, ~4 h), Google Cloud Foundation, DevOps CI/CD, Docker: Zero to Pro, Kubernetes for Beginners, Linux
     for Beginners, Terraform for Beginners, AI for Beginners, DevSecOps. Revisited when SEO-11 has data.
     **v92 (25 Dec): leaders checked again on today's content.** AWS: **AWS Foundation** now (rebuilt: 17 h, 56
     lessons, 19 labs, 13 quizzes; it starts the AWS path, so the "Start with" card and the search phrase agree);
     Solutions Architect Associate keeps "SAA-C03 course". DevOps: the **DevOps path page** owns "DevOps course"
     (DevOps is many tools; no single course is it). The rest unchanged. Leader search titles start with the
     phrase and stay under ~40 characters (wm-content). Topic paths made mostly of exam courses are titled
     "<topic> Certification Path" (SEO-25): Google showed the homepage for "aws certification" (1,009 impressions,
     position 7) because no page claimed it. Old classroom pages forward to their topic's path, not the catalog
     (SEO-24): "devops training online" ranked 6th on one.
  2. **Keyword map** (SEO-09): one search phrase per course page, in `docs/seo/keyword-map.md`; leaders get the
     broad phrase ("Azure course"), exam courses their code ("AZ-104 course"). SEO titles ≤ 40 characters,
     descriptions ≤ 160. Azure Foundation's description points to all the Azure exams, not AZ-104 alone.
  3. **Links point to the leader** (SEO-10): the topic path page shows the leader first as "Start here" and
     targets "<topic> learning path" (the leader owns "<topic> course"; SEO-22); each course in the topic links to the leader ("New to Azure? Start with Azure
     Foundation"); the homepage and menu feature leaders; blog posts link their topic's leader.
  4. **Quality score** (SEO-11): admin-only, from data the site has: completion rate, lesson ratings, refunds,
     videos and recorded labs, enrolments; later Search Console clicks. High scores get the featured places;
     weak courses aren't featured and go on a fix list (Y-40 decides whether they also leave Google). An admin
     "Leader of its topic" switch overrides the score.
  5. **Launch checklist for new courses** (SEO-12): search phrase from the map, title and description lengths,
     placed in its path, linked from two related courses, in the sitemap.
  6. **Reviews** (SEO-13): ask learners who finished a course for a rating; stars on the page help people click.
  7. **Measure monthly** (SEO-14): Search Console impressions, clicks and position per leader page; adjust.
  8. **Search Console through the API, full access** (SEO-15, SEO-16, v85): Google refuses new service accounts
     ("email not found", a known Google bug since May 2026), so access is the owner's own sign-in (OAuth, scope
     `webmasters`), set up once with `ops/search-console/connect.py`; the refresh token stays in
     `~/.config/wmi/` on the dev VM. The API reads search data, inspects URLs and adds or removes sitemaps;
     requesting indexing, removals and "Validate fix" exist only in the Search Console website.
  9. **Free questions on the practice-test page** (SEO-27, v98): the pages that rank for "<exam> practice test"
     show 20–50 free questions with answers and no login; ours showed 5 on the landing page and 16–45 more spread
     over topic pages. The landing page now shows **up to 25** (21 on AI-901) (`landing_questions` in `services/mock_readiness.py`): the
     5 samples, then the topic pages' questions one per topic in turn. **Only questions that are already public**
     (owner, 25 Dec): nothing more of the paid exams is given away, the readiness check is untouched, and the
     topic pages stay (Google already knows them). The title carries the year and the count: "<exam code>
     Practice Test <year>: 25 Free Questions" (the count is dropped when the exam name is long; from December the next year, since that is what people type);
     the exam code already carries the version (SAA-C03, Terraform Associate (004)).
  10. **Articles that rank** (SEO-28, v99): six blog posts for searches small sites win, each answering the
     question fully on the page and linking its topic's main page and the matching practice test: DevOps
     roadmap 2027 (India) → DevOps path; DevOps course syllabus → DevOps path; AWS certification path →
     AWS path and AWS Foundation; AZ-104 30-day study plan → AZ-104 course and practice test; CKA exam
     questions (task-style) → CKA course and practice test; Terraform Associate 004 (what changed from 003) →
     Terraform courses and practice test. Exam facts are checked against the official exam pages (dated), never
     guessed; prices in USD with a rupee estimate only where the price is in USD. Published by a re-runnable
     script (`create_seo_blog_posts`, like the AI series: an existing slug is left alone), one category per
     topic. Search title = post title (≤ 60 characters with the phrase first); excerpt ≤ 160 characters.
     **v104 (31 Dec): one a day** (owner, 25 Dec: "a schedule to post one article every day"; answers: 9:00 IST,
     a daily writer plus automatic publishing, Sonnet). Each post has a `publish_on` date; the workflow
     "Publish the day's article" runs the script at 9:00 IST and publishes what is due, so a missed writer day
     doesn't skip a post while the queue has articles. A cloud scheduled task writes the next topic from
     `docs/seo/article-queue.md` by `docs/seo/article-brief.md` each day and merges its PR when checks pass.
     The first six go out 1–5 Jan (the roadmap and syllabus link each other, so they share 1 Jan).

### Mock tests: Google Cloud Professional Agentic Architect · improved before building (v34)

Owner, 22 Dec: "if you have not created the mock test, create it, and then on the course page it should come as a
recommendation to purchase it." The course page and the lesson Jobs tab already show a mock-test card for a course
linked to a certification with a published pack, and the certification is already linked to the course, so this
needs only the pack. While Premium is on, the card says "Included in Premium" and leads to Premium: packs aren't
sold on their own.
- **Exam facts only from Google:** 2 hours, 50 to 60 multiple-choice questions, US$200 plus tax, Pearson online or
  onsite, then hands-on labs in Google Skills for those who pass, plus the five sections and their weights
  (13/17/33/22/15). Google publishes no exam code and no pass mark. The code is the exam's short name
  ("Agentic Architect"), and `pass_percent` is left out, so the site's default practice target applies.
- **Two practice exams of 60 questions**, the top of the real range. Questions per section follow the weights:
  8/10/20/13/9.
- **Written by the Claude API** with the wm-content key, through a new `mock` stage of the Curriculum workflow:
  - One live call per section and exam. Exam 2 sees exam 1's questions, so it doesn't repeat them.
  - Checks (counts, 4 options, or 5 for "Choose two", answer positions, allowed reference hosts) and one retry.
  - Reference links that don't load are dropped.
  - The dry run estimates about US$4.4.
- **Independent review** for accuracy before import.
- **The certification's exam facts are empty** (as for every certification), and the importer never changes an
  existing one. A new optional file flag `certification_fill_empty` fills only its empty fields and never
  overwrites, so the pack page gets "About the exam".
- **Import** with `import_mock_tests` after the merge. Then a live check of the course page, a lesson page and
  `/mock-tests/google-cloud-professional-agentic-architect` on desktop and iPhone 13.

### Video player: next lesson in full screen (`VP-xx`) · improved before building (v35)

Owner, 22 Dec: "in the lesson video player, add a way to go to the next lesson while the player is in full-screen
mode." Today a learner watching full screen must leave it to find the next lesson.
- **Where:** the site's own player (`components/lesson-viewer/video-player/`), on lesson and lab pages. The next item
  is the page's existing next curriculum item (a lesson, lab or quiz), so the player, the "Next: …" button and the
  → key always agree. No next item (the course's last one): no control, no prompt.
- **Control:** a "Next" button (skip icon) in the control bar after ±10 s on a wide player; on a phone-sized player,
  next to the big centre ±10 / play buttons (the bar has no room). Shown inline and in full screen. Tooltip and label
  name the item ("Next: Lab · Set up a VPC"). Keyboard: **Shift+N** (as on YouTube), whenever the player has focus
  or is full screen.
- **"Up next" card:** top right of the video in the last 15 seconds (only past half way, so short videos aren't
  covered from the start) and at the end: "Up next", the item's title, a "Play next" button (or "Open lab" /
  "Start quiz") and a close button. At the end it shows again even if closed. Announced politely to screen readers.
  No automatic countdown: moving on stays the learner's choice.
- **Locked next item** (a learner on a free preview lesson): the button and card show a lock and say "Enroll to
  unlock"; following it opens the usual "Enrollment required" page (full screen ends because that page has no
  video). Locked = not enrolled in the whole course and the item isn't a free preview (same rule as the sidebar).
- **Staying in full screen:** a page change replaces the player, which ends full screen. The player notes (in
  session storage, for 10 seconds) that the learner left full screen to go next; the next page's player asks for
  full screen again straight away, which browsers allow while the click or key press is recent (Chrome, Edge,
  Firefox: 5 seconds). The next lesson is prefetched when the card appears or full screen starts, so it's quick.
  If the browser refuses (slow network, Safari), a "Continue in full screen" button shows on the new video for
  8 seconds. Going next from the player also starts the next video (when the browser allows sound without a tap).
- **iPhone:** Safari on iPhone has no element full screen; only the video itself goes full screen (Apple's own
  player), so no site button can appear there. What we do: when the video ends in iPhone full screen and there's a
  next item, the player leaves full screen so the "Up next" card and Next button are right there; once the video
  has ended, the lock screen / Control Center "next track" button goes to the next item (Media Session; only then,
  because on iPhone it replaces the ±10 s buttons while the video plays). The new lesson can't re-enter full
  screen on its own (Apple requires a tap). iPad uses element full screen, so it works as on desktop.
- **Completion unchanged:** going next from the player doesn't mark the lesson done (like → and the sidebar);
  watching to the end still does.
- Tests: Playwright on desktop and phone (inline, full screen, card, locked next, last lesson, Shift+N, re-entry),
  no horizontal scroll; report `docs/testing/vp-next-lesson-fullscreen.md`; independent review.

### Website review fixes (`SR-xx`) · improved before building (v58)

From the website review (`reviews/2026-12-22-site-review.md`, P9-05). The owner said yes to the top three (23 Dec).

- **SR-01 `/pricing` shows what we sell.** The old Trial / Standard ₹800 / Premium plan cards go. The page becomes
  "Ways to learn": **Premium** (₹499/month auto-pay or ₹2,999/year, everything included, the main card, linking to
  `/premium?from=pricing`), **one course** (from the lowest live course price, one-time, lifetime access), **one mock
  test** (₹199, one-time, yours for good) and **free** (readiness check, free preview lessons, sample questions).
  Prices come from the live data (Premium status, catalog, mock packs), never hard-coded. A short FAQ (FAQPage
  JSON-LD) answers "monthly or one-time?", "cancel?", "what does a single course or mock test include?". A learner on
  an old Trial/Standard subscription still sees "You're on the Standard plan" and a link to manage it in their
  profile. The page no longer depends on the `subscriptions_enabled` switch (it isn't a subscription page any more);
  cards whose product is switched off (Premium off, store closed, no published packs) are left out. The page title
  and description change to match.
- **SR-02 One Premium price phrase.** A shared `premiumPrice(premium)` gives "₹499/month" while monthly auto-pay is
  offered and "₹499 / 30 days" only when it isn't (then the 30-day pass is what's sold). Every upgrade prompt, the
  header's Premium link and the Premium share image use it.
- **SR-03 Ads.** Owner decision (24 Dec, v89): **no ads on the website.** Remove the AdSense script from the root
  layout, `lib/adsense.ts`, `public/ads.txt`, the AdSense hosts in the security policy (script, connect, frame) and
  the `ads.txt` proxy exclusion; the privacy policy says we show no ads and use no advertising cookies. Admin-pasted
  head snippets (GA/GTM) are unchanged. Check: no `googlesyndication` request or tag on live pages.

### Mock tests: buy one pack alongside Premium (`MT-xx`) · improved before building (v47)

Owner, 22 Dec: "buy-just-this option. Lets build this." A learner can buy a single mock-test pack without
Premium, next to Premium (not instead of it). Price (owner): **₹199 per pack, every published pack**.
- **Per-pack switch** `sold_separately` (new column, on by default) with the pack's own price. A pack is on sale
  when Premium is off (as before), or when Premium is on, the pack is switched on and its price is above 0.
  `POST /api/mock-tests/{id}/order` follows that rule instead of answering 409 whenever Premium is on. Past
  buyers, referral credits and the closed-store rule (P6-26) are unchanged.
- **Prices:** the migration sets every existing pack to ₹199 and the default for new packs (and the importer's
  new packs) becomes ₹199. The admin edits the price and the switch per pack.
- **What a buyer gets:** the pack's full exams and every explanation, for good (as past buyers). The AI tutor and
  study plan stay Premium.
- **Pack page:** for a learner without access, Premium stays the main prompt (Get Premium, ₹499 / month, every
  mock test, career tools); under it a secondary **Buy just this mock test · ₹199** (outline button, with the
  existing Razorpay checkout). One upgrade prompt per page: the two choices sit in the same card.
- **Course / lesson "Practice for …" card:** a secondary "or buy just this mock test for ₹199" link to the pack
  page's buy option, under the Premium button.
- **Admin → Mock Tests:** the price field shows again with Premium on, plus a "Sell on its own" switch per pack,
  with help text saying it sits next to Premium.
- **Locked full exam (402):** says "Get Premium, or buy this mock test" when the pack is on sale.
- Docs: `mock-tests.md`, learner and admin guides, CHANGELOG. Tests: backend DB tests for the sale rule; Playwright
  screenshots of the pack page, the course card and admin on desktop and phone; report
  `docs/testing/mt-pack-purchase.md`; independent review.

### Marketing repository (`MK-xx`) · improved before building (v106)

Owner (1 Jan): a new repository for the marketing rules, with the images in Azure Blob Storage; private.
Improved before building: images are rendered from source in CI, so git holds no image files; the render fails if text
falls under the WhatsApp caption; blob names carry a content hash, so a posted link never changes; the upload secret
can write only to the `marketing` container, not to the course files. Blob links are public to anyone who has them.

### Marketing: WhatsApp Status video for Premium (`MV-xx`) · improved before building (v69)

Owner (23 Dec): a WhatsApp Status video that sells Premium. Improved before building:
- **Formats:** 1080×1920 H.264 + AAC MP4, 30 s or less (one Status clip), a 15 s cut and a 1080×1920 poster PNG.
- **Rendered in the session's container, no paid services:** HTML scenes in the site's brand (dark `#0b1120`,
  amber `#fbbf24`/`#f5a800`, Geist from `frontend/public/fonts/og`, the cloud icon + "WebMagic / Informatica"
  wordmark), captured frame by frame with Playwright's Chromium and encoded with ffmpeg. No Anthropic API or paid TTS
  without the owner's yes and a stated cost.
- **Captions carry the story** (most people watch muted); the key message in the first 2 s; text kept inside a safe
  area (top 14 % and bottom 16 % kept free of key text, where WhatsApp draws its own bars).
- **Every claim checked live on the day** (API `/api/catalog/courses`, `/api/mock-tests`, `/premium`, `/pricing`):
  38 courses all in Premium, 26 certification mock-test packs, ₹499/month auto-pay or ₹2,999 for a year. No
  testimonials, learner counts, ratings or discounts (the footer's "10K+ / 4.8 / 50+" are not used: not checked).
  No vendor logos; exam codes as plain text only.
- **Only what's sold now** (rule 10): courses, labs, mock tests, Premium Career tools. No live classes or events.
- **Concepts first:** 2–3 hook + storyboard options go to the owner; render only the one picked.
- **Check before handing over:** stills of every scene for typos, clipping and safe margins; ffprobe for size,
  codec and length. Files go in `docs/marketing/whatsapp-status/` with a caption note. Nothing is posted.

### Tool logos readable in both themes (`UI-01..05`) · improved before building (v90)

Owner (24 Dec): dark logos (GitHub, Anthropic…) vanish in the dark theme; light logos should change in the light
theme; logos that read well in both stay as they are.

- **Where logos come from.** Every tool and certification logo is `tools.icon_url` in the database: a Simple Icons
  CDN link from the auto-match, or an official file uploaded to blob storage. They are drawn by one component,
  `ToolAvatar` (cards, course pages, collections, admin), plus the white logo tiles on the home page rail.
- **Improved before building.** Instead of a hand-kept list of "dark" logos, the backend **measures each logo
  once**: it renders the file (SVG or bitmap), composites its pixels on the light card colour (`#ffffff`) and the
  dark one (`#131b2e`), and counts how much of the logo **melts into the page**: parts under 1.8:1 contrast that
  touch the open background (a white fill inside a coloured ring, as in Azure Key Vault, doesn't melt). Result per
  logo URL: `dark` (under 45% still reads on the dark card), `light` (under 30% reads on white: official files are
  drawn for white pages, so the light side is stricter) or `ok`. Logos that fill their own square
  (avatars with a background) are always `ok`. The tone is stored with the URL it was measured for, so a new or
  changed logo is re-measured automatically (on save, and by a sweep every 10 minutes that also catches scripts).
- **Theme treatment.** `dark` logos get `invert(1) hue-rotate(180deg)` in the dark theme; `light` logos get the
  same in the light theme. For one-colour logos this is exactly the brand's own white/black variant; for coloured
  ones it flips lightness and keeps the hue. `ok` logos are never touched. No drawn or generated logos (P10-46).
- **Not doing.** No per-brand variant files to maintain; no client-side canvas sampling (cross-origin images and
  work on every page view).

### Contact form CAPTCHA (`CF-xx`) · improved before building (v105)

Owner, 31 Dec: the Contact us page gets fake, bot and marketing leads; "I want captcha". Cloudflare showed about a
dozen messages got through in two weeks, mostly from US data centres, and another ~110 attempts from Russia and
the Netherlands that failed.

- **CF-01 Turnstile (Cloudflare's CAPTCHA)** on the contact form. Chosen because the site is already on Cloudflare,
  it is free, and most real visitors only see a tick, with no picture puzzles. The backend checks the token
  (`services/captcha.py`), so calling `/api/contact` directly doesn't get around it. Off until both keys are set
  (`NEXT_PUBLIC_TURNSTILE_SITE_KEY` build arg, `TURNSTILE_SECRET_KEY` on the server). If Cloudflare can't be
  reached, the message goes through: losing a real enquiry is worse.
- **CF-02 hidden trap field** ("website"), live straight away, keys or not. Bots fill it in; they get a normal
  "thanks" and nothing is saved or emailed.
- **CF-03 rollout**: keys passed through `deploy.yml` (secret only written when set), CSP allows
  `challenges.cloudflare.com`, compact widget on screens under 300 px.
- Not doing: CAPTCHA on sign-up or the other public forms (lead forms, course waitlist, newsletter), which
  haven't been reported. They feed the same Google Contacts sync, so if bots move there, reuse `verify_turnstile`,
  `<Turnstile>` and the trap field (review finding).

### Website traffic: people and bots (`TR-xx`) · improved before building (v99)

Owner (30 Dec): look at yesterday's traffic; then "instead of leaving bots out of the report, add a filter". On
29 Dec the site counted a record 1,459 visitors, but Cloudflare shows `/login` alone got 7,489 page loads, almost
all from US and Singapore data centres posing as desktop Chrome (only 2 failed logins: not an attack). These run
JavaScript, so the visit beacon counts them; bots that name themselves are thrown away.

- **TR-01 Record everything, labelled.** `site_visitors.kind` and `site_page_views.kind` (`person` or `bot`).
  A bot that names itself (the existing user-agent pattern) is now stored as `bot` instead of skipped. Staff pages
  stay skipped. Existing rows are `person`.
- **TR-02 "Likely bot" at query time**, so it also works on old days: a `person` visitor whose whole day was one
  view of `/login` or `/signup` with no referrer. Real people who log in go on to other pages; someone arriving
  from the homepage has `/` as first page. People's page views for a path = person views minus those visitors.
- **TR-03 Admin › Website traffic** (`/admin/traffic`, Overview group): range picker (7/30/90 days, custom),
  **People / Bots / All** filter (default People; Bots = named + likely), tiles (visitors, page views, bot share),
  a per-day bar chart with people and bots, top pages, landing pages and referrers for the filter. Phone-first.
- **TR-04 Dashboard and morning email** show people (filter default) with "+N bots" beside them; the dashboard's
  Visitors tiles link to Website traffic. Premium funnel counts people only.
- **TR-05 robots.txt** always also disallows `/login` and `/signup` in every `User-agent` group (lesson pages
  redirect crawlers to `/login?next=…`), whatever the admin's robots text says. Learner pages (`/student`,
  `/cart`, …) stay crawlable on purpose: they carry `noindex`, which crawlers can only read if they may fetch
  the page (`models/seo_settings.py`; review finding). It only stops crawlers that obey robots.txt.
- **TR-06 Tests, screenshots (desktop, phone, 320 px), review, docs** (admin guide, HANDOFF, CHANGELOG).

Not doing: blocking bots at Cloudflare (Bot Fight Mode can challenge Razorpay's webhooks and API clients).

### Buy a whole career path once (`CP-xx`) · improved before building (v108)

Owner, 2 Jan (marketing chat, "Okay, then let's build it"): sell each career path as one purchase, next to single
courses and Premium. Prices (INR, once, for good): AI-Powered Professional 499; Forward Deployed Engineer, AI
Solutions Architect, Generative AI Engineer, Cloud Solutions Architect, Cloud Security Engineer 799; Cloud
Administrator, Platform Engineer / SRE, DevOps Engineer 1,299. Career tracks only; the technology paths have no price.

Improved before building:
- **One order, not a cart.** `learning_paths.price` (empty = not sold) and `orders.learning_path_id`. A path purchase
  is one Order, so it goes through the same `settle_order` (verify, webhook, reconcile loop) as every other purchase.
  The cart code is switched off and isn't covered by the reconcile loop, so it is not the base.
- **What was bought is written down.** `order_courses` (order, course, amount) lists the path's courses when checkout
  starts, with the amount paid split over the open courses the buyer didn't own, by list price. Editing the path later
  never changes an old purchase, and a removed course stays with its buyers.
- **Coming-soon courses** get their enrolment at purchase, so they open by themselves on publishing. My Learning
  shows them as "Coming soon".
- **Credit (rule 4):** what the learner really paid, in paid orders, for courses on the path they still own. Courses
  from Premium, ₹0 enrolments or a grant take nothing off. Worked out on the server, at checkout.
- **Credit reaches the price:** nothing left to pay, so the remaining courses are added for ₹0 with one click.
  The same rule covers courses added to a path later: an earlier path buyer's payment counts, so they add them for ₹0
  while the price is unchanged (and pay only the difference if it went up).
- **Everything open already owned:** "You own this path", no buy button.
- **The price on the page is the price charged:** the button sends the amount it showed; if it changed, checkout
  refuses and the page reloads.
- **Refunds:** the money goes back in Razorpay, as today. Admin → Orders gets **Undo** on
  course and path orders: the order becomes Cancelled (out of revenue, no credit) and the courses it gave are removed,
  except ones another paid order covers or Premium opens. `order_credits` records which payments a path's discount came
  from, so undoing one also undoes the ₹0 path orders it covered and puts a note on partly paid ones (found in review).
- **Payments that no longer add up** (paid twice from two tabs, a course bought while the window was open): the
  learner always gets the courses, and the order gets a note for the admin.
- **Reports:** a path order counts once, under "Career path"; it is not spread into the per-course revenue table.
- **Premium's extras stay in Premium** (mock tests, jobs, CV builder, mock interviews), and the page says so.
- **Launch:** price and FAQ wording sit together in the path's data file, so `update_learning_path` switches on both
  at once. Forward Deployed Engineer first; the other eight in a second change after the live check.

### Lab test run: every lab guide run end to end (`LT-xx`) · improved before building (v101)

Owner (30 Dec): "test-run the lab guides for every live course, then fix whatever is wrong." 63 live courses,
1,314 labs on the site (1,195 counted by the lab coverage plan plus the courses outside it); none had been run
end to end. Guides live in wm-content (`labs/<key>/guide.md`, `meta.json`).

- **Inventory (30 Dec, catalog API + wm-content):** by `env`: Codespaces 369, AWS console 293, local 173,
  GitHub UI 160, Azure/GCP Cloud Shell 107, Google Cloud 104, Azure portal 67, Azure Foundation (HTML) 42,
  browser/AI chat 41, documents 19, other 5. About **540 can run here at no cost** (Linux, Git, Docker, kind,
  Terraform with local providers, Ansible, Prometheus/Grafana, Python, n8n, Argo, Vault dev mode).
- **Order:** courses by `enrollment_count` (Docker 620, SAA-C03 507, AZ-104 389 … then the exam-prep courses
  with no learners yet).
- **LT-10..LT-16 Run locally.** Parallel streams (one per tool family), each in its own wm-content worktree and
  branch. Every command is run in this container (Docker 29.10 daemon; Ubuntu 24.04 containers stand in for
  Codespaces and for Multipass VMs, kind for clusters); expected output, "Check your work" and clean-up are
  checked; wrong commands, versions, flags and outputs are fixed in the guide (and `meta.json` when its steps,
  `done_when` or `cleanup` change). Steps that need something this container doesn't have (a real VM kernel,
  a GitHub account, a paid key) are run as far as possible and marked.
- **LT-20..LT-24 Static check** for cloud, GitHub-UI and browser labs until sandbox accounts exist: service
  and console names, CLI flags, retired models and APIs, regions, free-tier claims and clean-up completeness,
  against the official docs as of 30 Dec 2026.
- **LT-30 Cloud runs** only after the owner sets up a separate lab account per cloud with a budget alert (Y-53);
  credentials only through the session's credential form or GitHub secrets. Every clean-up step is run and the
  account checked for leftovers.
- **Results** per lab: `docs/testing/lab-test-run/results/<stream>.csv` (`key, course, env, mode, result,
  notes, rerecord`; result `pass` / `fixed` / `blocked`), report `docs/testing/lab-test-run.md`.
- **Fixes ship as wm-content PRs** (validator and unit tests green, the "Import to the site" dry run on the PR,
  then merge = import). A different agent reviews each batch before merge. Lab keys, lesson keys, prices and
  publish states don't change; no new labs, lab videos or lab page UI (other sessions). A fix that changes what a
  recorded lab video shows goes on the re-record list in the report. The lab recording VM is not touched.
### More labs: thin spots, capstone projects and timed exam sets (`LM-xx`) · improved before building (v100)

Owner (30 Dec): more labs, on top of the 264 added on 24–29 Dec (LAB-xx). Three parts, proposed with numbers;
the owner chose the recommended options on 30 Dec (LM-00, v101). Per-lab detail: [`labs-plan.md`](labs-plan.md), "More labs (LM-xx)".

- **Found on 30 Dec** (wm-content `courses/*.yaml`, counted section by section):
  - The 24 Dec count skipped courses "at target". Most really are well covered (Git 42 labs / 60 lessons, Linux
    26/38, DevSecOps 44/77, CI/CD 37/62, n8n 22/47, GH-900 27/59, Interview Prep, FDE, Azure Foundation: every
    section has a lab). **Thin spots remain in 12 courses**: GH-200 has only composite actions (the exam also
    asks JavaScript and Docker container actions) and no autoscaling runners; Kubernetes: Zero to Pro has one lab
    for security and one for packaging; **Terraform Associate has 16 labs for 59 lessons and objectives 1, 2, 3
    and 5 have one lab each** (its course file has no exam block, so the 24 Dec domain rule never ran on it);
    **none of the 32 Terraform labs (both courses) creates anything on a real cloud** (Docker and local providers in a Codespace; HCP Terraform for remote runs); Google Cloud Foundation has no
    Pub/Sub, Cloud SQL or IAP lab; AWS Foundation has one lab each for messaging, operations and security;
    Docker, Python, AI Builder, AI Coding Assistants, GH-500 and LFCS (users and PAM) have one section each with
    one lab for 4–8 lessons.
  - **Capstones:** 10 courses end with a capstone, all inside one tool (Git, Docker, Terraform, Kubernetes,
    CI/CD, DevSecOps, n8n, AI Builder, Linux, Platform). **None of the 9 career paths has a cross-tool,
    portfolio-sized project** (for example Terraform + CI/CD + monitoring on a real cloud).
  - **Exam sets:** CKA, CKAD, CKS and LFCS each have **one** mini mock (40–60 minutes, about 8 tasks); the real
    exams are 2 hours with 15–20 tasks. Terraform Associate (004) is **multiple choice, 1 hour** (HashiCorp's
    certification page, checked 30 Dec), so it gets timed drills, not a performance set.
- **Proposal: 77 new labs.**
  1. **Thin spots: 31 labs in 12 courses** (GH-200 3, GH-500 2, LFCS 1, Kubernetes 3, Terraform Associate 5,
     Terraform: Zero to Pro 3, Python 2, AI Coding Assistants 2, Google Cloud Foundation 3, Docker 2, AI Builder 2,
     AWS Foundation 3). Nothing for the 9 courses that are covered.
  2. **Capstone projects: 9, one per career path, 4 milestone labs each (36 labs)**, placed in the path's anchor
     course: DevOps on AWS (Terraform 3-tier app + GitHub Actions OIDC + CloudWatch, DOP-C02), DevOps on Azure
     (Bicep + pipeline + Application Insights, AZ-401), a secured Kubernetes platform (Argo CD, Kyverno,
     cert-manager, SLO alerts, Platform Engineering), a secure AWS baseline (SCPs, org trail, GuardDuty, Security
     Hub, auto-remediation, SCS-C03), Azure operations (hub-spoke, scale set, backup and restore, policy,
     AZ-104), a reviewed Google Cloud architecture (Cloud Run, Firestore, Pub/Sub, load balancer, Cloud Armor, a DR
     drill, Professional Cloud Architect), a GenAI app on Bedrock (RAG, guardrails, evals in CI, AIP-C01), a
     multi-agent system on Google Cloud (ADK, A2A, Model Armor, Agentic Architect), and an FDE customer pilot
     (messy data to a deployed, evaluated assistant, FDE Playbook). Each: a brief (the story and the architecture),
     milestones, acceptance checks per milestone, a stretch goal, the cost and clean-up. The AI-Powered
     Professional path gets none (n8n's capstone already fits it).
  3. **Timed exam sets: 10 labs.** Two full-length sets each for CKA, CKAD, CKS and LFCS (120 minutes, 15–17
     weighted tasks, a setup script that seeds the scenario and a check script that scores it), and two 30-minute
     Terraform Associate drills (predict the plan, fix the configuration).
- **Rules (as LAB-xx):** `guide.md` + `meta.json`, next free key in the section, existing keys never change;
  free tier or a few rupees (a capstone states its cost; target under ₹100 if finished in one sitting);
  clean-up steps; product names and UI checked against the official docs on the day; each lab added to
  `labs-to-record.md`; wm-content "Library checks" and an "Import to the site" dry run pass; a different agent
  reviews each batch for technical accuracy before merge; the test-run session is told every new key. Written in
  session (no API key, 22 Dec rule). No lab page or renderer changes, no site code.
- **Order (proposed):** exam sets (part 3) → thin spots (part 1) → capstones (part 2); one PR per course or capstone.

## 3. Decisions agreed

| Date | Decision |
|---|---|
| 2 Jan | **Buy a whole career path once (owner, CP-00, v108):** the 9 career tracks at ₹499 / ₹799 / ₹1,299, once, for good; no Premium extras; coming-soon courses included; what was paid for the path's courses comes off; Forward Deployed Engineer first. |
| 2 Jan | **Career path launch (owner, CP-00b):** merge and launch; no live payment test before the other eight; refund policy page unchanged, path refunds case by case. |
| 2 Jan | **Lab videos: Docker: Zero to Pro is the first course (owner, LV-17..LV-19, v107):** generated English videos for its 17 labs. |
| 2 Jan | **Docker lab videos become real screen recordings (owner, LV-20..LV-23, v108):** recorded on a separate Linux desktop with the container opened in a browser; guides stay on Codespaces; one sample first. |
| 2 Jan | **Rules for every lab in every course (owner, LV-25, v110):** [`lab-rules.md`](lab-rules.md), from the approved Docker lab 1 sample: teach a complete beginner, real machine, real browser, explain before running. Real recordings replace generated lab videos (Y-55) for new work. |
| 1 Jan | **Marketing repository (MK-00, v106):** private `webmagicinformatica/wm-marketing` for marketing rules, captions and image sources; its CI renders the images and uploads them to their own Azure Blob container `marketing` with a secret limited to that container. Finished images are not kept in git. |
| 25 Dec | **Daily articles (SEO-28):** one article a day at **9:00 IST**; a daily cloud Claude task (Sonnet) writes the next topic into a dated queue and merges it, and a GitHub workflow publishes what is due each morning, so a missed writer day doesn't skip a post. |
| 31 Dec | **Hindi paused (owner):** new videos are English only; no new Hindi tracks or Hindi scripts until the owner says otherwise. The ShopKart capstone videos are recorded and rendered in English only, and the old Hindi track on those three labs is removed when the new video replaces it (it would describe the old capstone). |
| 31 Dec | **Where the ShopKart videos are recorded (owner):** Claude records them, never the owner. The owner signs in once to the Azure portal in a browser this chat runs, shared through a Cloudflare tunnel locked to the owner's email (owner approved). The lab VM is not used. The lab-videos chat swaps the published videos. |
| 31 Dec | **ShopKart capstone videos (owner, answering Y-56):** "re-record those videos with proper application deployment, and then showing them how to access the application": the three ShopKart labs are **recorded** on a real Azure deployment the way the other Azure Foundation lab videos were (lab VM, `lab-render`), not generated; learners deploy the app's code from Cloud Shell straight to App Service (a zip deploy: no registry or image, so it works on free-credit, trial and student subscriptions, where registry builds are paused; parent, 31 Dec); the old videos are replaced through the admin-approved `rerender_video_labs`. Don't ask the owner implementation questions; pick the sound default. |
| 30 Dec | **Lab test run (LT-00b, v101):** cloud sandboxes (Y-53) decided later, so AWS, Azure and Google Cloud labs are static-checked against the official docs; yes to a throwaway GitHub org (Y-54), used through the Claude GitHub App (no token), private repos only, deleted after the runs. |
| 30 Dec | **Lab videos (Y-55, LV-00):** every lab gets a generated narrated video, **one course at a time, the owner names the course and when**; Claude finishes the shared renderer support and one sample, then waits; English first (no Hindi asked). LV-09 (neutral cards for the 42 Azure Foundation videos) is not approved yet: ask again when Azure Foundation comes up. |
| 30 Dec | **Big picture, why, running result (owner, 30 Dec, standing rule for every lab and lab video):** (1) open with what is being built and what the learner has at the end: an architecture diagram of every component, how one request flows through them, and which lab builds which part; (2) for every component as it is added: what it is, why this app needs it, what breaks without it, and the alternative not chosen and why; (3) end with the result running: get its URL, open it and walk the whole user flow, a `curl` check of the endpoints, and evidence that the request reached each component (logs or metrics, the stored data, the secret read through the identity); "Check your work" is against the live URL; (4) then clean up, and show it. Applies to the Azure Foundation ShopKart capstone first (guides and videos, LV-10..LV-15), then every capstone and multi-lab build (LV-16). |
| 30 Dec | **More labs (LM-00, v101):** owner "go with recommended": all three parts (77 labs: 31 thin spots, 9 capstones × 4 milestone labs, 10 timed exam sets); a capstone's labs sit at the end of its anchor course's last section (no site code); up to about ₹100 per capstone, stated up front, with clean-up. Order: exam sets, thin spots, capstones. |
| 25 Dec | **SEO owner answers (Y-51 and SEO-27/29):** the CI/CD with GitHub Actions course's search title becomes "CI/CD Course with GitHub Actions" (only the title; the course is untouched), so GH-200 searches go to the GH-200 course; practice-test pages show **25 free questions, using only questions already public** on the topic pages (not new ones, which would make about half of small packs like CKA free); **learner Google reviews: not now**; **listings on course sites: skip for now**. |
| 25 Dec | **Ansible: Zero to Pro (CB47): replace the old lessons (brief rule, v97):** `course_learner_records` (run 51726374682) showed 30 active enrolments (29 manual, 1 free from a ₹0 order), no money taken and no learner records, so the 26 old placeholder lessons are replaced on the safe import path (backup first); everyone enrolled keeps access and the count is checked after the import. Written in the session, no API key, English only, ₹129 by size. |
| 25 Dec | **Observability (CB49): nothing to replace (brief rule, v96):** `course_learner_records` (run 51726335214) showed an empty Coming-soon shell (no lessons, enrolments, orders or learner records), so the import fills it; no shorter duplicate course to retire. Written in the session, no API key, English only, ₹149 by size. |
| 25 Dec | **Platform Engineering and SRE (CB50): nothing to replace (brief rule, v94):** `course_learner_records` (run 51726302095) showed an empty Coming-soon shell (no lessons, enrolments, orders or learner records), so the import fills it; no older SRE or platform course to retire. Written in the session, no API key, English only, ₹129 by size. |
| 25 Dec | **Terraform Associate (004) (CB46): replace the old lessons and retire the second page (brief rule, audit C7, v93):** `course_learner_records` (runs 51726421278, 51726431743) showed 8 + 1 active enrolments, only ₹0 orders paid (one ₹5,000 order created, never paid) and no progress, quiz attempts, lab progress, notes, bookmarks, ratings or posts, so the 45 old lessons are replaced on the safe import path with a backup first, everyone enrolled keeps access, and `terraform-associate-004-prep` is retired into the main slug. |
| 25 Dec | **GitOps with Argo CD (CB48): nothing to replace (brief rule, v95):** `course_learner_records` (run 51726323694) showed an empty Coming-soon shell (no lessons, enrolments, orders or learner records), so the import fills it; no shorter duplicate course to retire (CAPA is the exam course). Written in the session, no API key, English only, ₹149 by size. |
| 24 Dec | **SEO choices** (owner, Y-40 and two more): weak courses **stay on Google but aren't promoted** (no homepage, menu or "Start here" places; they go on a fix list); **old Thane-centre searches are ignored**: the focus is India-wide online searches; the Google sign-in client secret that passed through chat **is left as it is** (a Desktop app secret isn't confidential). |
| 24 Dec | **Lab coverage (LAB-00, v86):** every course gets at least 1 lab per 3.5 lessons and 2 labs per exam domain; the Professional Agentic Architect course every exam objective; 264 new labs written in-session, guides first, videos recorded later by the owner (`labs-to-record.md`). |
| 24 Dec | **Claude picks the leader course for each topic** (owner: "You choose… I'll leave it to you"); Azure: Azure Foundation, on merit. **Search Console: full API access for Claude** through the owner's sign-in (OAuth), not the service account Google refuses. |
| 24 Dec | **Azure Foundation is the face of all the Azure courses** (owner): the leader page for Azure searches; its name stays. Leaders for the other topics and what happens to weak courses wait on Y-40. |
| 24 Dec | **Terraform: Zero to Pro (CB45): replace the old lessons (brief rule, v83):** `course_learner_records` (run 51498085420) showed 147 active enrolments (146 manual, 1 free from a ₹0 order), no money taken and no progress, quiz attempts, lab progress, notes, bookmarks, ratings or posts, so the 21 old lessons are replaced on the safe import path with a backup first; every enrolled learner keeps access and the enrolment count is checked after the import. |
| 24 Dec | **Professional Cloud Architect (CB41): replace the old lessons (brief rule, v82):** `course_learner_records` (run 51498221629) showed 93 active enrolments (92 manual, 1 free from a ₹0 order), no money taken and no learner records, so the 50 old lessons are replaced on the safe import path (backup first) and everyone enrolled keeps access. |
| 24 Dec | **Networking for Cloud and DevOps (CB43): nothing to replace (brief rule, v81):** `course_learner_records` (run 51498325269) showed an empty Coming-soon shell (no lessons, enrolments, orders or learner records), so the import fills it; no shorter duplicate course to retire. |
| 24 Dec | **Python for Cloud, DevOps and AI (CB42): replace the old lessons (brief rule, v80):** `course_learner_records` showed 1 manual enrolment, no orders and no progress, quiz attempts, lab progress, notes, bookmarks or ratings (1 community post), so the broken placeholder lessons are replaced on the safe import path with a backup first; the enrolled learner keeps access and the count is checked after the import. If the community post blocks the replace, the parent session is told and the build waits. Written in the session, no API key, English only, ₹129 by size. |
| 24 Dec | **Associate Cloud Engineer (CB40): replace the old lessons (brief rule, v78):** `course_learner_records` showed 93 active enrolments (90 manual, 3 free from ₹0 orders), no money taken and no learner records, so the 125 old lessons are replaced on the safe import path with a backup first; everyone enrolled keeps access and the count is checked after the import. Written in the session, no API key, English only, a new ACE mock pack, ₹149 by size. |
| 24 Dec | **AZ-500 course retargeted to SC-500, enrolled learners keep access (CB36, v77):** Microsoft retired AZ-500 on 31 Aug 2026; SC-500 (Cloud and AI Security Engineer Associate) replaced it. Same slug `microsoft-azure-security-technologies`, retitled "Cloud and AI Security Engineer (SC-500) Exam Prep". The old 42-lesson course (288 enrolments, no money taken, no progress) is replaced through the safe import under "Same rule for all"; all 288 keep access at no charge. |
| 24 Dec | **Google Cloud Foundation (CB38): nothing to replace (brief rule, v76):** `course_learner_records` (run 51482293946) showed a Coming-soon shell with no lessons, enrolments, orders or progress, so the import fills it; CB38 owns the shared `gcp-core.*` lessons (registry `gcp-shared.md`) that CB39 and CB40 reuse. |
| 23 Dec | **Kubernetes: Zero to Pro (CB31): replace the old lessons (brief rule, v73):** `course_learner_records` showed 173 active enrolments (172 manual, 1 free), one ₹0 order and no progress, quiz attempts, lab progress, notes, bookmarks, ratings or posts, so the old 32 lessons are replaced on the safe import path with a backup first; every enrolled learner keeps access and the enrolment count is checked after the import. |
| 23 Dec | **Retire the short `kubernetes-essentials-cka-ckad` course into CKA Exam Prep (CB33)** (owner brief `docs/briefs/cb33.md`): it had 35 lessons without videos and one free enrolment with no progress, so `retire_course` moves it to `cka-exam-prep`; the old URL redirects through `RETIRED_COURSES` (site PR sent to the parent). CKA is written in the session, no API key, English only, ₹149 by size. |
| 23 Dec | **AZ-305 (CB27): replace the old lessons** (owner, via the parent: "Replace; tiny progress is fine"): replace on the safe import path, backup first; clear the 1 lesson-progress row and the 1 quiz attempt; everyone keeps access; enrolments checked still 317. Standing rule for course builds: stop and ask only if real money was paid or more than about 10 learners have progress. |
| 23 Dec | **FDE learning path** (review `reviews/2026-12-22-fde-learning-path.md`): fill the path page (outcomes, audience, prerequisites, FAQs), reorder it (AI for Beginners optional; Build AI products → Deploy them anywhere → Work with customers), fix the GCP Agentic Architect lab guides before they are recorded (retired `gemini-2.5-flash` → `gemini-3.8-flash`, model calls at `global`). The owner questioned the value of the Playbook course; CB15 had already written it and published it the same day, so it stays as the last step (REV-FDE-03). |
| 22 Dec | **Real product logos only, never drawn** (owner: "Don't draw product logo. Try to find a product logo and use it."): lesson videos show official logo files (AWS, Azure and Google Cloud icon kits, CNCF artwork, vendor marks via Simple Icons and devicon), each with its source recorded in the renderer's `assets/logos/`; a product with no official file gets no logo. Lab screen recordings are out of scope (P10-45, P10-46). |
| 22 Dec | **Mock-test packs are sold one by one again, alongside Premium** (owner: "buy-just-this option"): **₹199 per pack, every published pack**, price and on/off editable per pack in admin; Premium stays the main offer and still includes every pack (MT-00). |
| 22 Dec | **AWS Certified Security – Specialty (SCS-C03) is written in this session with subagents, not with the API key** (owner: "use claude code usage"); English only; mock-test pack written in session; published at ₹149 (86 lessons, large) once every lesson has its video and the live checks pass (CB5-00). |
| 22 Dec | **Google Cloud Professional Cloud DevOps Engineer is written in Claude sessions, not with the API** (owner: "no don't use keys for it, use Claude Code usage"): subagents write and review it in the generator's file formats, mock-test pack included; English only; published by size at ₹99–149 once every lesson has its video (CB11-00). |
| 22 Dec | **No video names a course** (owner, after a GCP Agentic Architect lesson played a GH-200 video): one lesson's video plays in every course that lists it, and the lesson page shows the course. Every video drops the course line on its title card and closes with "See you in the next lesson"; the renderer ignores `course_title`. All existing videos (554 English, 80 Hindi) are re-rendered, the GCP Agentic Architect course first (P10-41, P10-43). Before any course is published, every reused lesson's video is checked (P10-42). |
| 22 Dec | **AWS Certified AI Practitioner (AIF-C01) is written by the Claude API** from the wm-content Curriculum workflow (as CB2), **English only**, with a mock-test pack also written by the API; price and publish stay with the owner (CB3-00). |
| 22 Dec | **AWS Certified AI Practitioner (AIF-C01) Exam Prep is priced at ₹149 and published** (owner: "149"), after every lesson had its video, no video named a course (CB3-07) and the AIF-C01 mock tests were live (CB3-11) |
| 22 Dec | **Google Cloud Professional Agentic Architect is written by the Claude API from the GitHub Actions Curriculum workflow in wm-content**, with the key as the wm-content Actions secret `ANTHROPIC_API_KEY` (cloud sessions can't hold an Anthropic key as a network secret). **No Hindi for this course** (owner: "I don't want Hindi"). |
| 22 Dec | **Google Cloud Professional Agentic Architect Exam Prep: ₹149, published once every lesson had its video** (owner: "once lesson attached to the course, you can publish it with the price you're recommending"); the top of the ₹50–150 range for its size (53 lessons). |
| 22 Dec | **Course writing uses Claude Code sessions, not the Anthropic API key** (owner: "no dont use keys for it, use claude code usage"): waves 2 and 3 (CB4–CB13) are written in their own sessions as CB1 was, in the generator's file formats; the paid Curriculum workflow and `mock` stage are not run for them. |
| 20 Dec | **Publish every course whose lessons all have videos; lab videos follow over time** (owner): the written lab guides are enough to launch, which replaces "Coming soon until the labs are recorded" (Y-33). The 8 qualifying courses (Linux, Git, CI/CD, DevSecOps, GH-200, GH-500, GH-300, GH-900) are published with the launch email. **Course prices sit in the ₹50–150 range, by size:** ₹99 Linux, GH-500, GH-300, GH-900; ₹129 Git, CI/CD, GH-200; ₹149 DevSecOps; live Azure Foundation ₹75 → ₹129 and AI at Work ₹49 → ₹59 (Docker, AWS Foundation, AI for Beginners and AI Builder unchanged). |
| 20 Dec | **The 145 two-video shared-lesson copies stay as they are** (Y-35): each course keeps its own copy and video; only copies without a second video are merged (P10-12). |
| 19 Dec | **Published courses update from wm-content by "safe auto-update"**: the content token also updates Published courses (Azure Foundation included), in place only: no `replace`, nothing removed, learner records untouched; removals from a live course are a manual admin job. Draft and archived courses stay refused. |
| 13 Dec | **The curriculum generator and the master copy of outlines and lessons live in the private wm-lms repo** (`tools/curriculum`, `curriculum/`, its own Curriculum workflow and `ANTHROPIC_API_KEY` secret); the public renderer gets only job files and the `hold` switch. |
| 13 Dec | **Pilot import replaces** the old CI/CD with GitHub Actions content (`import_course_outline --replace`, backup first); the refusal when learner records point at old items stays. |
| 13 Dec | **Course writing on the Anthropic API** (P9-21): `claude-opus-5-5` on the owner's own API key writes outlines, lesson scripts and notes, 10-question section quizzes and full labs, in the renderer's "Curriculum" workflow (dry run by default, output as a PR). This is a separate path from the studio's Azure-credit rule above. Courses go live as **Coming soon with the full outline**; pilot `devops-continuous-integration-and-deployment` first, other courses only when the owner says go. |
| 13 Dec | Azure labs are UI-driven (70–80% portal, 20–30% CLI); Claude records them in the portal with identity blurred, and the steps follow the recordings. |
| 13 Dec | Azure Foundation: guided labs in the learner's own free Azure account (Cloud Shell), and one 10-question quiz per section. |
| 29 Nov | Jobs come only from companies' official public job boards (Greenhouse, Lever, Ashby, SmartRecruiters, Workable). No LinkedIn scraping, no Adzuna. Admin approves every job before it's published. |
| 29 Nov | AI runs on Azure OpenAI `gpt-4.1-mini` on the owner's credits; daily caps keep spend predictable. |
| 29 Nov | Premium Career is the only paid plan sold (plus mock-test packs). |
| 29 Nov | Claude may open PRs, merge and deploy without asking each time. |
| 29 Nov | The student sidebar stays short; related pages are hubs with tabs. |
| 29 Nov | (Replaces the earlier rule) A learning path, career track or certification track is the learner's only after they **start it** (explicit Start track). Tracks they've touched through courses are shown separately as suggestions with their progress. |
| 29 Nov | Process: this blueprint + tracker + changelog + guides as .md files in GitHub (not Claude artifacts). |
| 29 Nov | Phase 2 order: 2a plan visibility → 2b locked AI assistant → 2c jobs and CV inside learning → 2d upgrade moments. |
| 29 Nov | Free learners see the AI assistant as a locked tab with one sample question and answer and an Upgrade button (no AI cost for free users). |
| 29 Nov | Builds use multiple agents with model routing; a different agent reviews finished work. |
| 29 Nov | `CLAUDE.md` updated with this process. |
| 29 Nov | Premium notifications: build all five parts (welcome + checklist, first-week nudges, value alerts, pass-expiry reminders with renew link and yearly upsell, rules/preferences + admin note). |
| 29 Nov | Re-send the come-back reminders that failed on 29 Nov; unpublish the 4 sample jobs (kept as drafts); web search for jobs stays parked. |
| 30 Nov | Phase 6 approved: PR checks, Node/deps upgrade, conversion funnel, prep courses, search pages, YouTube embeds, admin 2FA, error alerts, polish. No trial pass / Premium days for now. |
| 30 Nov | Practice pages: one per exam topic with 7+ questions left after the readiness set and samples, 5–8 shown; Quiz structured data (not FAQPage). |
| 30 Nov | The four Phase 6 prep courses are free (like Docker Zero to Pro) and lead into the readiness check and Premium mock exams. |
| 30 Nov | Footer links are checked at build time against the pages that exist; outside links always kept. |
| 30 Nov | Mock tests get their own top-bar link (Learn, Mock tests, Jobs, Blog, Premium last). Admins keep seeing the site without the Premium sales parts; use a private window to see the visitor view. |
| 30 Nov | Premium monthly auto-pay (Razorpay subscription, UPI AutoPay / card / e-mandate) as the highlighted choice; one-time 30-day and 1-year passes stay. |
| 29 Nov | The YouTube subscribe link keeps the channel `@dabeerai` (the one allowed exception to "no mention of Dabeer"). |
| 29 Nov | Courses show the **WebMagic Informatica team** as instructor (no personal name). Learner count and trust claims are kept but come from one admin setting (default 10K+) so they match everywhere. Onboarding adds CTC, skill self-rating and weak areas, optional WhatsApp, education. |
| 29 Nov | Mock tests are **Premium-only** (no more ₹499 packs; existing buyers keep access); free 15-question readiness check per certification; Premium adds an AI tutor and study plan; build packs for CLF-C02, AZ-900, AZ-104, CKA, CKAD, Terraform Associate, AI-900. |
| 29 Nov | Student sidebar: Rewards and Refer a friend live on the dashboard (not in the sidebar); Certificates sit under Learn and in the My Learning tabs. |
| 12 Dec | AI course studio: text on Azure AI Foundry (owner's credit, capped in the LMS); videos from scene templates with Kokoro `am_fenrir` narration (no cloned voice), rendered on GitHub Actions in the public repo `webmagicinformatica/wm-course-renderer`; WebMagic Informatica branding on the dabeer.ai YouTube channel; Blob copy deleted once YouTube has the video. |
| 13 Dec | All AI course text runs on models the **Azure credit pays for** (no card spend): **GPT-5.5** in Foundry. Claude is out because Foundry sells it through Marketplace (card). Course generation gets a monthly cap so the website keeps its share (~₹4,500/month). Each step's model stays a setting. |
| 13 Dec | The AI tools live **inside the existing editors** (course editor, new course, paths and certifications), not on a separate studio page. For existing courses: fill empty lessons, make videos, add sections, improve lessons (each change kept only when the admin chooses). |
| 13 Dec | **Video pipeline (8d), no Azure credit:** Claude writes the scripts and outlines, GitHub Actions renders them (free on the public renderer repository), and YouTube hosts the videos (**unlisted**, with a title, a description and a link back to the course). It runs at **30 a day** by default (a setting up to 100). Only gaps are filled; outlines for empty courses go in without review. |
| 13 Dec | AI for **learning paths and certification tracks**: build from a goal using existing courses, create the missing courses with the studio, improve an existing path or certification, and map exam domains to the lessons that cover them. |
| 13 Dec | **No YouTube (8e).** Videos stay in our Blob storage and play in the site's own player: core controls, chapters, phone gestures and picture-in-picture, and an email watermark. The 9 Azure lessons on YouTube are re-rendered into Blob, then deleted from YouTube. The old courses' YouTube videos move to Blob through a Google Takeout export. |
| 13 Dec | **No watermark** on the video player (owner: "I don't like it"). Removed. |
| 13 Dec | **Phase 9:** Premium includes every course at **₹499 / month** (auto-pay or 30-day pass) and **₹2,999 / year**; single courses stay on sale with a "Premium is better value" pop-up; the plan is called just **Premium**, with its benefits on the homepage; the menu shows a plain **Pricing** item and no Mock tests item; no "free on YouTube" promotions; captions off by default and never in the picture; Hindi narration in **Hinglish** with the free **Kokoro Hindi** voice; streamlining starts with a review page the owner ticks. |
| 14 Dec | **Pilot import (P9-25):** the replace of the old CI/CD content was refused by 17 learner lesson-progress rows on old lessons. Back them up, then clear them (`--clear-progress`); every other learner record still blocks a replace. |
| 14 Dec | **Short labs (P9-28):** labs were too long (25-90 minutes, one at the end of each section). The owner teaches lesson, lab, one or two lessons, lab: each lab 10-15 minutes (never over 20), placed right after the lesson it practises (`after_lesson`), and a section's labs build on each other toward the same goal. The generator writes them this way; the 7 written courses had their labs split by Claude in the session (the API was at its limit). |
| 15 Dec | **Azure Foundation labs first (P9-29..31):** before anything else, Azure Foundation's labs are split into short labs and recorded with English and Hindi narration. Its old long labs are **deleted** when replaced (few learners; owner OK). Lab videos need site support (pipeline upload and a Hindi track for labs). |
| 19 Dec | **Content library (Phase 10):** a new private repo `wm-content` holds lessons, labs, quizzes, course lists and the generator. The website repo and image carry code only, and content changes don't re-deploy the site. Video scripts are copied automatically into the public renderer. A lesson shared by several courses is one lesson with one video. |
| 20 Dec | **Labs and quizzes count toward progress** (P10-27): a course is done when every lesson, lab and quiz is done (quiz = passed real attempt). Certificates need all items from now on; issued ones stay. Labs get a "Complete and continue" button like lessons. Counts read split ("12 lessons · 5 labs · 3 quizzes"). |
| 19 Dec | Labs get a **Mark lab done** button and count toward progress and certificates. The **AI course studio is retired**. The public renderer history keeps the VM name; new commits must not add it. The lab recording VM stays as it is. The remaining ~50 courses are written **both** by a daily Claude session and by the generator when the API limit allows. |
| 22 Dec | **Courses written in Claude sessions, not with the API key** (owner, CB6 and wave 2: "no dont use keys for it / use claude code usage"): no paid Curriculum or `mock` runs; lessons, scripts, quizzes, labs and packs are written in session in the generator's formats (as CB1); free dry runs are fine. Cloud and DevOps Interview Prep is priced ₹129 (45 lessons) and published once every lesson has its video
| 23 Dec | **Old courses off YouTube by re-rendering their own source** (owner: "just change the logo and get it re-rendered"): the five YouTube courses are re-rendered from the private source repo with WebMagic branding; lines in the owner's voice that mention dabeer.ai, YouTube or "free" are cut, never re-voiced; Kokoro lessons may be re-voiced in the same voice. Lab screen recordings have no source and stay on YouTube until the owner decides. Nothing is deleted from YouTube without the owner's OK. |
| 23 Dec | **P8-27 changes (owner, v49):** (1) no video may say or show "dabeer.ai" in any form or "subscribe" (narration, screen, captions, chapters); (2) every re-rendered lesson is narrated with Kokoro `am_fenrir`, never the owner's voice clone, and the clone's recordings are never uploaded or published; (3) old lab screen recordings come off the site when their course switches (old links kept to put back) and are recorded again later with WebMagic branding. |
| 23 Dec | **Free previews and paid AI courses (owner, v53):** (1) **free previews for all courses**: lesson 1 and lab 1 of every Published and Coming-soon course, set automatically by the importer and `set_course_price_and_publish` for new courses; previews of a Coming-soon course stay closed until it is published; (2) **wm-content stays public** (both repos public since 23 Dec, so GitHub Actions is free; Y-41 closed); (3) **AI for Beginners, Prompting for Professionals and AI Builder stay paid**: every "free" wording about these courses is removed; prices and videos unchanged. |
| 23 Dec | **AZ-900 existing learners (CB30-01a, owner via parent):** "Replace; tiny progress is fine". The old lessons are replaced on the safe path (backup first, the 2 progress rows and 1 bookmark cleared, all 305 enrolments kept). Standing rule for course rebuilds: stop only if real money was paid or more than about 10 learners have progress. |
| 23 Dec | **No "free" on any paid course (owner, later on 23 Dec, v53):** the "free" wording clean-up covers every paid course, not only the three AI courses (Docker: Zero to Pro, AWS Foundation, the Kubernetes, CLF-C02, AZ-900 and Terraform prep courses and any other): `remove_free_wording --all --site`. "Free" about other things (a free Azure or GitHub account, the free readiness check) stays. |
| 23 Dec | **SAA-C03 course replaced, enrolled learners keep access (owner, CB21, v57):** the old 191-lesson `aws-certified-solutions-architect-associate` (507 manual enrolments, no purchases, one learner with progress on 6 lessons) is replaced by the new course through the safe import (`replace` + `clear_progress`, backup first); no enrolment is removed or downgraded, so the 507 learners get the new version at no charge; old lesson progress may be lost. |
| 23 Dec | **DVA-C03 course replaced, enrolled learners keep access (owner, CB23, v60):** the old 27-lesson `aws-certified-developer-associate` (Coming soon; 179 active enrolments: 178 manual, 1 free; no purchases beyond a ₹0 free order; no progress) is replaced by the new 71-lesson DVA-C03 course through the safe import (`replace`, backup first); no enrolment is removed or downgraded, so all 179 learners get the new version at no charge; the enrolment count is checked again afterwards. |
| 24 Dec | **Cloud Digital Leader course replaced, enrolled learners keep access (CB39, v75, owner's standing rule "Replace; tiny progress is fine"):** the old 42-lesson `google-cloud-digital-leader` (Coming soon; 9 manual enrolments; 0 orders; 1 progress row) is replaced by the new 60-lesson course on the August 2026 guide through the safe import (`replace` + `clear_progress`, backup first); no enrolment is removed, so all 9 keep access at no charge, checked again afterwards. |
| 24 Dec | **AZ-204 course becomes AI-200, enrolled learners keep access (CB37, v74, owner's standing rule "Replace; tiny progress is fine"):** AZ-204 is retired; `microsoft-certified-azure-developer-associate` is renamed "Azure AI Cloud Developer (AI-200) Exam Prep" and its 45 old lessons replaced on the safe path (backup first, the 1 progress row cleared, all 308 enrolments kept, no money was taken). |
| 23 Dec | **SOA-C03 course replaced, enrolled learners keep access (owner, CB22, v61):** the old 29-lesson `aws-certified-sysops-administrator` (Coming soon; 181 active enrolments: 180 manual, 1 free; no purchases beyond a ₹0 free order; no progress) is replaced by the new 74-lesson SOA-C03 course through the safe import (`replace`, backup first); no enrolment is removed or downgraded, so all 181 learners get the new version at no charge; the enrolment count was checked again afterwards (181). |
| 23 Dec | **AZ-400 course retargeted to AZ-401, enrolled learners keep access (owner, CB28, v66):** Microsoft retires AZ-400 on 1 Feb 2027; the owner chose "Switch to AZ-401" (option A of three: retarget, build AZ-400 anyway, or both). Same slug `designing-and-implementing-microsoft-devops-solutions`, retitled "Agentic DevOps Engineer Expert (AZ-401) Exam Prep", beta status said on the page, one lesson on the AZ-400 retirement, an AZ-401 mock pack. The old 109-lesson course (106 enrolments, no money taken, no progress) is replaced through the safe import; all 106 keep access at no charge. |
| 23 Dec | **CLF-C02 course replaced, enrolled learners keep access (owner rule "Same rule for all", CB29, v67):** the old 130-lesson `aws-certified-cloud-practitioner` (Coming soon; 69 active enrolments: 67 manual, 2 free; no money taken: 1 unpaid order, 2 ₹0 free orders; no progress) is replaced by the new 79-lesson CLF-C02 course through the safe import (`replace`, backup first); no enrolment is removed, so all 69 keep access at no charge, checked again afterwards. The short `aws-cloud-practitioner-clf-c02-prep` (no learners) is archived and redirected here. |
| 23 Dec | **DOP-C02 course built new, no learners to move (owner rule "Same rule for all", CB25, v68):** `aws-devops-engineer-professional-exam-prep` had no lessons, enrolments or orders, so the new course imports without a replace; it teaches the current state of retired services (OpsWorks, Incident Manager, CodeGuru Security, CloudTrail Lake for new customers) and reused course-only lessons from other courses get shared-style outros. |
| 23 Dec | **SAP-C03 course built new, no learners to move (owner rule "Same rule for all", CB24, v62):** `aws-solutions-architect-professional-exam-prep` had no lessons, enrolments or orders, so the new SAP-C03 course imports without a replace; the exam taught is SAP-C03 (SAP-C02 retired 16 Nov 2026). |
| 23 Dec | **WhatsApp Status video (MV-00, v69):** concept C "Learn → Prove → Get hired"; Kokoro TTS voice Fenrir, rendered in the cloud container (no paid TTS); English captions only. |
| 23 Dec | **CKAD course content replaced, no learners to move (owner rule "Replace; tiny progress is fine", CB34, v71):** `ckad-exam-prep` was a Coming-soon shell with 0 lessons, enrolments or orders (`course_learner_records` run 51433556903), so it is rebuilt in place against curriculum v1.37 with 18 shared `k8s-dev.*` lessons; the `kubernetes-ckad` mock pack is refreshed in place; price by size (66 lessons: ₹149) |

## 4. How we work

1. **Plan first.** Before a phase is built, improve its plan here ("Improved before building"), bump the
   version, and turn it into tracker items.
2. **One tracker.** Every work item, its status (`todo`, `in_progress`, `blocked`, `done`) and anything
   waiting on the owner lives in `TRACKER.md`. Update it when work starts and when it ships.
3. **Owner decisions as questions with options.** Record the answer in "Decisions agreed" and as a
   decision row in the tracker.
4. **Documentation ships with the code**: internal (`HANDOFF.md`, feature docs), external
   (`guides/learner-guide.md`, `guides/admin-guide.md`), admin help text, `CHANGELOG.md`.
5. **Tested before it's called done**: typecheck, lint, backend import check, migrations up, API checks,
   Playwright screenshots on desktop and phone (no horizontal scroll), a manual test report in
   `docs/testing/`, and an independent review of the change; findings are fixed and re-checked.
6. **The UI has to impress**: polished, consistent with the site's design, great on phones.
7. **Work autonomously, phase by phase.** Keep going without waiting; anything only the owner can do goes
   to "Waiting on you" and work continues around it.
8. **Ship**: feature branch → PR (template headings) → merge → deploy (merge to `main`) → tracker shows the
   PR number.
