# P6-22..24 switches: test report (11 Dec 2026)

Local stack (Postgres 16, API, Next dev), all three switches OFF unless stated.

| Check | Result |
|---|---|
| Anonymous: /api/catalog/courses, learning-paths, certifications, course detail | 404 |
| Featured courses / nav-catalog / sitemap course URLs | [] / 0 courses (mock tests kept) / 0 |
| Anonymous free-preview lesson | 401 |
| Enrolled learner: own course page, own lesson | 200, 200 |
| Enrolled learner: course not enrolled in | 404 |
| New order / cart add (learner) | 403 "New enrolments are closed for now." |
| Admin: catalog | 200 |
| Register | 403 "New sign-ups are closed…" |
| Old-style PUT (without new fields) keeps them off | yes |
| Emails off: trigger, daily report, admin test | only admin test sent (on: all 3) |
| Browser, desktop 1366 + phone 390: `/` paused page, /courses, /learning-paths, /certifications 404, /signup closed, no Sign up buttons, no horizontal scroll | pass |
| Learner dashboard + own lesson page with courses hidden | pass (found and fixed: cart guard was on GET /cart, which crashed the header) |
| Typecheck, eslint, backend import, migration up | pass |

## P6-26 (mock tests, jobs, Premium)

| Check | Result |
|---|---|
| Visitor: /, /mock-tests, /premium, /jobs/locked | paused home, 404, 404, 404 |
| Header Mock tests / Jobs / Premium; footer course claims | hidden / hidden |
| Free learner: Premium order, mock-pack order | 403 "This isn't available right now." |
| Premium member: /mock-tests | 200 |
| Sitemap /mock-tests URLs | 0 |
| Desktop 1366 and phone 390 widths | no horizontal scroll |
