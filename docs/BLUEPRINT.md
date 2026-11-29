# WebMagic LMS: blueprint

The plan everything is built from. Each phase gets an **"Improved before building"** section before work
starts; the version number goes up each time the plan changes. Work items and their status live in
[`TRACKER.md`](TRACKER.md); what shipped lives in [`CHANGELOG.md`](CHANGELOG.md).

**Version 4** · 29 Nov 2026

## 1. What we're building

webmagicinformatica.com: self-paced Cloud, DevOps and AI courses (free), certification mock tests (paid),
and **Premium Career** (₹399 / 30 days, ₹1,999 / year): everything that turns a learner into a hire —
jobs matched to their skills, readiness checks, CV builder and ATS check, cover letters, application
tracker with weekly job alerts, mock interviews and the AI course assistant.

**The business goal right now: more learners buy Premium.** Free courses bring people in; Premium has to
be visible, understood and wanted at the moments learners feel its value.

Not in scope unless the owner asks: live classes, classrooms, events, advisors, the old Trial/Standard
monthly plans.

## 2. Roadmap

| Phase | Goal | Status |
|---|---|---|
| 1 | **Career engine**: jobs feed from company career pages with AI review and approval queue; ATS check, cover letter, application tracker, weekly alerts, mock interviews; student area regrouped | Done (PRs #108–#110) |
| 2 | **Premium awareness and conversion**: learners always know their plan, see what Premium adds at the right moments, and meet locked Premium value inside courses and lessons | Next |
| 3 | **Admin clarity**: one Premium area instead of old/new subscriptions; one "is Premium" rule; admin menu regrouped so every setting has one home | Planned |
| 4 | **Onboarding and Career home**: Premium onboarding collects everything the career tools need; members land on a Career home | Planned |
| 5 | **Trust and growth fixes** from [`growth-plan.md`](growth-plan.md): homepage honesty (one learner count, verified logos/reviews), instructor profile, empty paths hidden, WhatsApp share, old-URL redirects, page caching | Planned |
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

### Phase 3 plan (draft)

- One **Admin → Premium** page: Members (passes, onboarding status, grant/extend/cancel), Plan & prices,
  Revenue (pass sales, not MRR). Old Trial/Standard UI hidden while not sold; data kept.
- One rule for "is Premium" in code: an active, unexpired Premium pass, or an admin.
- Admin menu: Overview · Learning · Learners · Revenue · Careers · Settings; one settings hub; each setting
  in one place; items for switched-off features hidden.

### Phase 4 plan (draft)

- Onboarding adds: current and expected CTC (numbers), skill self-rating, weak areas, job-alert
  preference, optional WhatsApp, education and graduation year.
- After onboarding, Premium members land on a **Career home**: matched jobs, CV score, next mock
  interview, applications.

## 3. Decisions agreed

| Date | Decision |
|---|---|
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
| 29 Nov | Student sidebar: Rewards and Refer a friend live on the dashboard (not in the sidebar); Certificates sit under Learn and in the My Learning tabs. |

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
