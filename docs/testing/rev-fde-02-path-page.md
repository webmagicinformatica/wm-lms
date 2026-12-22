# REV-FDE-02: learning path page wording (22 Dec 2026)

Change: `frontend/src/app/learning-paths/[slug]/page.tsx` (learner-count label, phone price tile, sign-in `next`).

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| `npx eslint src/app/learning-paths/[slug]/page.tsx` | Pass |
| Local `next dev` against the live public API, `/learning-paths/forward-deployed-engineer`, desktop 1440 px | 200; "694 learners in these courses"; no horizontal scroll (scrollWidth 1440 = clientWidth) |
| Same on iPhone 13 | 200; tile "₹75 / course 1"; no horizontal scroll (390 = 390) |
| Sign-in links | `/login?next=%2Flearning-paths%2Fforward-deployed-engineer` (and `#progress`) |
| Independent review (separate agent) | 1 finding: an all-free multi-course path would read "Free / course 1". Fixed (`priceHeadline !== "Free"`), re-typechecked and re-linted |
| Edge cases read in code | Coming-soon-only path keeps "Coming soon / price"; single-course paths keep "price"/"to start" and "students enrolled"; zero learners hides the line |

Screenshots: `docs/reviews/img/fde/after-desktop.png`, `docs/reviews/img/fde/after-iphone13.png` (before:
`desktop.png`, `iphone13.png`). Backend, migrations and API untouched (frontend-only change).
