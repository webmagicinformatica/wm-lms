# SEO-27: 25 free questions on practice-test pages (25 Dec 2026)

**Change.** `GET /api/mock-tests/{slug}` fills `samples` from `landing_questions` (services/mock_readiness.py):
the 5 samples, then the topic pages' questions one per topic in turn, up to 25. Every question shown was
already public on a topic page (owner decision, 25 Dec), so the paid exams and the readiness check are unchanged.
The page title becomes "<exam code> Practice Test <year>: <n> Free Questions" (December counts as next year).

## Checks

| Check | Result |
|---|---|
| `pytest tests/test_p6_growth.py` (python:3.12 container) | 7 passed; new: 25 unique, all already public, none in the readiness set, samples first, one per topic in turn, deterministic; small pack shows only what is public |
| `python -c "import app.main"` | OK |
| `tsc --noEmit`, `eslint` on the page | clean |
| `next build` (API_URL unreachable, as CI) | OK |
| Local page, API stand-in built with the same rule from the live samples and topic pages | CKA and AZ-104: 25 questions; title "CKA Practice Test 2027: 25 Free Questions \| WebMagic Informatica"; description 25 questions, no login |
| Playwright 1280 and 390, answer opened on question 7 | renders, no horizontal scroll (0 px) on both pages and widths |
| Free total per pack | unchanged (samples + topic pages, e.g. CKA 26, AZ-104 32, Terraform 47; the landing page shows 25 of them) |

Screenshots: `docs/screenshots/seo-27/`.

## Independent review

See below.
