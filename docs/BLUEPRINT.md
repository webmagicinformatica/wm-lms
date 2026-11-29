# WebMagic LMS: blueprint

The plan everything is built from. Each phase gets an **"Improved before building"** section before work
starts; the version number goes up each time the plan changes. Work items and their status live in
[`TRACKER.md`](TRACKER.md); what shipped lives in [`CHANGELOG.md`](CHANGELOG.md).

**Version 2** · 29 Nov 2026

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

### Phase 2 plan (draft, to be improved before building)

- **2a Plan visibility** (proposal D): "Free plan" / "Premium · until …" badge in the header and profile
  menu; "Upgrade to Premium" in the profile menu; dashboard banner for free learners listing what they're
  missing; "Upgrade" in the site menu for signed-in free learners.
- **2b Locked AI assistant** (proposal A): every course lesson shows "Ask AI 🔒" to free learners with a
  sample question and answer and an upgrade button; Premium learners get the real assistant.
- **2c Jobs and CV inside learning** (proposal E): course pages show "Jobs this course prepares you for"
  (blurred for free learners) and "Skills you'll earn"; lessons get "Add these skills to my CV" after
  completion (AI for Premium, upgrade prompt for free).
- **2d Upgrade moments**: prompts after finishing a lesson/course, on mock-test results and on job pages,
  each saying the specific thing Premium adds there; never more than one prompt per page.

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
| 29 Nov | The student sidebar stays short; related pages are hubs with tabs. Being on a track = enrolled in any of its courses. |
| 29 Nov | Process: this blueprint + tracker + changelog + guides as .md files in GitHub (not Claude artifacts). |
| 29 Nov | Phase 2 order: 2a plan visibility → 2b locked AI assistant → 2c jobs and CV inside learning → 2d upgrade moments. |
| 29 Nov | Free learners see the AI assistant as a locked tab with one sample question and answer and an Upgrade button (no AI cost for free users). |
| 29 Nov | Builds use multiple agents with model routing; a different agent reviews finished work. |
| 29 Nov | `CLAUDE.md` updated with this process. |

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
