# Test report: Phase 2 · Premium awareness and conversion

Date: 29 Nov 2026. Branch `claude/ecstatic-mendel-e2mmkl`. Screenshots: [`../screenshots/phase-2/`](../screenshots/phase-2/).

## How it was built

Three parallel build streams in separate git worktrees (2a plan visibility; 2b locked AI + upgrade
moments; 2c jobs and CV in learning), each reviewed by an independent agent and fixed, then a docs agent
updated the guides. Integrated by merging the four branches (no conflicts). Owner feedback during the
phase added P2-15 (prominent Ask AI) and P2-16 (Careers tab becomes Jobs), built after integration and
reviewed separately.

## Automated checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` (frontend) | Pass |
| `npx eslint` on every changed file | Pass, no warnings |
| `python -c "import app.main"` (backend) | Pass |
| Migrations | None in this phase |

## Independent review findings (fixed before integration)

| Stream | Findings | Outcome |
|---|---|---|
| 2a | 2 important (three upgrade prompts on the dashboard; a Premium pass shown as "renews"), 3 minor | All fixed: one prompt per page (job card link and sidebar link step back while the banner shows); passes show "until <date>" |
| 2b | 4 minor (perks promising things the product doesn't do, button wording, sample copy, heading order) | All fixed |
| 2c | 1 important (lesson tab hidden when no job matched, so "Add skills to CV" was unreachable), 5 minor (inactive courses reachable, role checks, overlap with the locked AI prompt) | All fixed |

| P2-10/15/16 (late changes, reviewed separately) | 3 important (date-range regex could stall the server on a crafted CV: 30 s → 0.4 ms after fix; layout copy of two-column PDFs lost its column gaps; floating Ask AI button covered the Ask button and Next link on phones), 5 minor (false columnar detection, scroll offset under the phone bar, lock emoji not announced, starter question dropped while busy, Premium saw the same jobs twice) | All fixed; floating button verified hidden on the Ask AI tab and shown elsewhere (phone) |

## Manual walk-through (local stack, Playwright, desktop 1280 px and phone 390 px)

| Scenario | Result |
|---|---|
| Free learner, dashboard | "You're on the free plan" banner with perks, price and Get Premium; Free pill in header; "Free plan" in sidebar card |
| Free learner, desktop header width | **Found:** page 1,324 px wide at 1,280 px (Go Premium link + Free pill). **Fixed:** Go Premium nav link only for logged-out visitors. Re-check: 1,280 px on all pages |
| Free learner, lesson | Ask AI card under the title with three starter questions marked Premium; floating Ask AI 🔒 button; Ask AI 🔒 tab with sample answer and Unlock with Premium |
| Premium learner, lesson | Tapping "Explain this lesson simply" opens the Ask AI tab and sends the question (verified the question bubble appears) |
| Premium learner, lesson Jobs tab | "Finishing Intro to Python makes you eligible for these jobs", 3 role cards, skills you'll earn, Add skills to CV, match cards |
| Course page | Skills you'll earn and jobs teaser (blurred for free learners) |
| Phone 390 px | No horizontal scroll on dashboard, lesson, course page |

## Not covered

- Mock-test result prompt and course-completion prompt were checked in code review only (no completed
  mock attempt or finished course in the local data).
- Live site: all Phase 2 surfaces appear only while Premium is switched on (owner item Y-03); the locked
  Ask AI tab also needs the AI assistant switch (Y-08).
