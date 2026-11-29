# WebMagic LMS: tracker

**Current: Phase 2 · Premium awareness and conversion** (building) · Updated 29 Nov 2026
Plan: [`BLUEPRINT.md`](BLUEPRINT.md) · Shipped: [`CHANGELOG.md`](CHANGELOG.md) · Rules: [`CLAUDE.md`](../CLAUDE.md), BLUEPRINT §4

| Done | In progress | To do | Waiting on you |
|---:|---:|---:|---:|
| 18 | 9 | 10 | 7 |

Statuses: `blocked` (waiting on you) · `in_progress` · `todo` · `done`. Owner: **Claude** or **You**.
Before starting an item Claude sets it to `in_progress`; when it ships it becomes `done` with its PR number.

## Waiting on you

| ID | What's needed | Where |
|---|---|---|
| Y-08 | Switch on the AI course assistant (needed for the locked "Ask AI" tab and for Premium learners to use it) | Admin → Settings → Site Features |
| Y-01 | **Change the admin password** (it was shared in chat) | Your profile |
| Y-02 | Review the first jobs from the feed: approve the good ones, reject the rest | Admin → Careers & Sales → Job Feed & Approvals |
| Y-03 | Turn on Premium Career when ready to sell (Phase 2 upgrade prompts only show while it's on) | Admin → Premium & Subscriptions → Plan & prices |
| Y-04 | Your monthly Visual Studio credit, to match the ₹8,000 Azure budget | Azure portal → Subscriptions |
| Y-05 | Unpublish the 4 sample jobs (Acme Corp, CloudNine Systems, PixelForge, NeuralWorks AI)? | Admin → Jobs & Candidates |
| Y-06 | Tell Claude when AdSense is approved (to add ad placements) | – |

## Phase 2 · Premium awareness and conversion

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P2-01 | done | Decisions: order 2a→2b→2c→2d; free learners get a locked AI tab with a sample answer; multi-agent builds with model routing; `CLAUDE.md` updated | Decision | You |
| P2-02 | done | Phase 2 plan improved (BLUEPRINT v3) | Planning | Claude |
| P2-03 | in_progress | 2a Plan badge in header and profile menu; "Upgrade to Premium" in profile menu; Upgrade in site menu | Frontend | Claude |
| P2-04 | in_progress | 2a Dashboard banner for free learners: what Premium adds for them | Frontend | Claude |
| P2-05 | in_progress | 2b Locked "Ask AI" in lessons for free learners (sample Q&A + upgrade) | Full stack | Claude |
| P2-06 | in_progress | 2c "Jobs this course prepares you for" + "Skills you'll earn" on course pages | Full stack | Claude |
| P2-07 | in_progress | 2c Lesson "Add these skills to my CV" (AI for Premium, upgrade for free) | Full stack | Claude |
| P2-08 | in_progress | 2d Upgrade moments: lesson/course completion, mock-test results, job pages | Frontend | Claude |
| P2-09 | todo | Learner and admin guides, changelog, test report, screenshots | Docs / Quality | Claude |

## Phase 2b · CV builder and job page fixes (owner feedback 29 Nov)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P2-10 | in_progress | CV upload doesn't extract experience at different companies properly (seen on account dab8106) | Backend / AI | Claude |
| P2-11 | todo | CV Builder: each column must scroll on its own | Frontend | Claude |
| P2-12 | todo | Better CV templates (current ones look poor) | Frontend | Claude |
| P2-13 | todo | CV creator reworked into a proper editor (layout, live preview, flow) | Frontend | Claude |
| P2-15 | in_progress | Lessons: make Ask AI prominent (not just a tab) so learners are tempted to use it | Frontend | Claude |
| P2-16 | in_progress | Lessons: rename the "Careers" tab to "Jobs" and lead with "this course makes you eligible for these jobs" | Frontend | Claude |
| P2-14 | todo | Job "Am I eligible?" page: too much white space; use the desktop width properly | Frontend | Claude |

## Phase 3 · Admin clarity

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P3-01 | todo | One Admin → Premium page (Members / Plan & prices / Revenue); old plans hidden | Full stack | Claude |
| P3-02 | todo | One "is Premium" rule in code (replaces the three current definitions) | Backend | Claude |
| P3-03 | todo | Admin menu regrouped; one settings hub; one home per setting | Frontend | Claude |

## Phase 4 · Onboarding and Career home

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P4-01 | todo | Onboarding: CTC, skill self-rating, weak areas, alert preference, WhatsApp, education | Full stack | Claude |
| P4-02 | todo | Career home for Premium members | Frontend | Claude |

## Parked

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| X-01 | blocked | Web search for jobs beyond the company list. Bing Search API is retired; Azure "Grounding with Bing" needs an AI Foundry project, a Bing grounding resource and an Entra ID service principal (no API keys), billed per search. Meanwhile Companies → Find board adds any company in a few clicks | Backend | You |

## Phase 1 · Career engine (done)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P1-01 | done | Job feed from company career pages, AI review, approval queue, Companies, Feed settings, `fetch_jobs` (#108) | Full stack | Claude |
| P1-02 | done | ATS check + AI cover letter on the job readiness page (#109) | Full stack | Claude |
| P1-03 | done | Application tracker + weekly job alerts (#109) | Full stack | Claude |
| P1-04 | done | AI mock interviews (#109) | Full stack | Claude |
| P1-05 | done | Student area regrouped: 10-item sidebar, hub tabs, Paths & tracks with progress and recommendations (#110) | Frontend | Claude |
| P1-06 | done | Decision: jobs only from official company boards, admin approves each (no LinkedIn, no Adzuna) | Decision | You |
| P1-07 | done | Decision: process = blueprint + tracker + changelog + guides as .md files in GitHub | Decision | You |

## Phase 0 · Foundations (done, before 29 Nov)

| ID | Status | Work item | Area | Owner |
|---|---|---|---|---|
| P0-01 | done | Self-paced mode, mock tests with Razorpay, referrals, LinkedIn certificate sharing (#77–#80) | Full stack | Claude |
| P0-02 | done | AI course assistant, AI Models admin, Azure OpenAI connection (#81, #82, #90) | Full stack | Claude |
| P0-03 | done | Premium Career plan, verified skills, job matching, AI assessments, coach (#85–#87) | Full stack | Claude |
| P0-04 | done | CV upload + CV builder, Premium onboarding, Mock Tests admin, admin regroup v1 (#88, #89) | Full stack | Claude |
| P0-05 | done | Premium Career as the single PREMIUM plan definition (#92) | Full stack | Claude |
| P0-06 | done | Azure OpenAI resource and budgets; live AI verified | Azure | Claude |
| P0-07 | done | `grant_premium` script; test user `dab8106` has Premium until 29 Nov 2027 (#102) | Backend | Claude |
| P0-08 | done | `HANDOFF.md`; branch clean-up (#104, #106) | Docs | Claude |
| P0-09 | done | AWS SAA-C03 mock bank, certifications by vendor, 12 AI blog posts, homepage revamp, SEO, push notifications | Content | Claude |
