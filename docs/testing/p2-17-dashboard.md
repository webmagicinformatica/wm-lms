# Test report: P2-17 · Student dashboard redesign

Date: 29 Nov 2026. Branch `wip/p2-17-dashboard`, rebased onto main after #113 (P2-18/P2-19).
Screenshots: [`../screenshots/p2-17/`](../screenshots/p2-17/).

## Automated checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` (frontend) | Pass |
| `npx eslint` on every changed file | Pass, no warnings |
| Backend changes / migrations | None |

## Manual walk-through (local stack, Playwright, deviceScaleFactor 1)

| Account | Viewports | What was checked |
|---|---|---|
| `student@example.com` (Premium, CV, applications, mock interviews) | 1280, 1536, 1024, 390 | Continue card fills the hero height (Up next in one column beside Today); Career snapshot numbers; Your tracks = started Full-Stack Developer plus a touched track marked "Suggested · you've started its courses" with Start this track; single recommendation beside a Browse the catalog tile; Rewards strip with Refer a friend (4 cells: 2 columns at md, 4 at xl); phone Career snapshot tiles as compact rows with Career hub under the tiles |
| `free@example.com` (free plan, Premium on) | 1280, 390 | Locked Career snapshot: all three blurred tiles visible, one Get Premium row under them (the only upgrade prompt); two touched tracks under "Tracks for you"; no streak repetition (subtitle "Here's where you left off.", no "1 lesson to go" chip) |
| New account signed up during the test | 1280, 1024, 390 | Welcome card with steps in rows below 1536 px and two suggested first courses; Today shows only the week (past days dashed, not missed) and one line; no stats grid; locked Career snapshot after tracks; no duplicate Recommended section |

1024 px check (review finding: week dots overlapping): the hero grid now gives the Today column at least
19rem and each dot sizes to its cell (`aspect-square w-full max-w-8`). At 1024 px the seven dots sit side
by side with today's ring clear of its neighbours (`dashboard-new-learner-1024.jpg`,
`dashboard-premium-1024.jpg`). Phone: no dashboard search (the site header has one), so Resume moves up.

No horizontal scroll at 1280, 1024 or 390 px. At 1536 px the page is 1,544 px wide for the Premium learner,
caused by the site header's right-hand group (Premium pill and long name); main has the same overflow on
every student page, so it is not part of this change.

## Not covered

- Dark theme was seen in passing only (the Premium shots ran in dark mode).
- Live sessions card appears locally because live training is on in the dev database; it is off on the live site.
