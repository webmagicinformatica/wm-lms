# Test report: P2-21 homepage Premium Career section

Date: 29 Nov 2026. Screenshots: [`../screenshots/p2-21-home-premium/`](../screenshots/p2-21-home-premium/).

## How it was built

One build agent in a worktree (spec: BLUEPRINT "Phase 2c · Upsell and site navigation", P2-21), an
independent review (8 findings), then a fix pass by a separate agent.

## Review findings (8) and outcome

- **Important**: mock interview visual showed invented categories and an "8.1/10" overall, and the copy promised
  speaking out loud → fixed: the visual now draws the real result screen (overall out of 100, three questions
  scored out of 10, same green/amber colouring as the real page); copy says answers are scored out of 10 with
  feedback and a model answer.
- **Important**: mock tests visual listed exams that may not exist → fixed: the homepage fetches
  `GET /api/mock-tests` (in the existing `Promise.all`, failures fall back to `[]`) and shows up to 3 real packs;
  with none it shows the AWS SAA-C03 pack that ships with the site, plus "More exams added regularly" when fewer
  than 3.
- **Important**: empty gaps in tiles and text cut off with "…" on phones → fixed: each visual sits in a centred
  176 px box so headings line up per row; phone tiles are `w-[86%] max-w-[320px]`; visual strings shortened
  (Bengaluru, Cover letter, "Kubernetes interview" on phones; ATS checks wrap). A script checks every `.truncate`
  element in the section: none overflow at any width.
- **Minor**: price block → "One-time payment · no auto-renewal · 1 year ≈ ₹167/month" (phrases kept whole), prices
  use `formatMoney` ("₹1,999") like /premium.
- **Minor**: faint small gold text in light mode → pill, AI badge and the members-strip icon use
  `text-amber-700 dark:text-accent`. The large "job offer" highlight is unchanged (matches the hero).
- **Minor**: content order → header grid `lg:items-center`; on phones the order is headline, swipeable tiles,
  then the price card and the one Get Premium button.
- **Minor**: accessibility/consistency → the tile list is focusable (`tabIndex=0`, `aria-label="Premium
  benefits"`) so keyboard users can scroll it; members strip uses CheckCircleIcon for Applications and "Mock
  Interviews" like the student sidebar; "Screens shown are examples." under the tiles.
- **Minor**: docs → this report, a CHANGELOG entry and the learner guide. TRACKER is updated by the orchestrator
  when it integrates and opens the PR.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .`, eslint on changed files | Pass |
| Visitor | Full section after Popular courses; one Get Premium button |
| Free learner (free@example.com) | Full section |
| Premium learner (student@example.com) | "Your Premium tools" strip: Jobs for you, CV Builder, Applications, Mock Interviews |
| Admin | No section |
| Premium switched off | No section and no strip (`shouldUpsell` / `enabled` gate in page.tsx; not toggled on the shared dev server) |
| 390 / 768 / 1280 / 1536 px, light and dark, all four roles | No horizontal scroll; no truncated text in the section |
| Phone tiles | Each of the six tiles fully readable when swiped to (see `tiles-390-*.png`) |
| Mock tests visual with an empty pack list (local DB) | AWS Solutions Architect · SAA-C03 + "More exams added regularly" |

Note: the dev overlay shows one pre-existing hydration warning from the theme script in `app/layout.tsx`
(not from this section).
