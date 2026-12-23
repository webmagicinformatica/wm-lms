# REV-FDE-05: FDE path page text and order (23 Dec 2026)

Change: new admin script `backend/app/scripts/update_learning_path.py` and its data file
`backend/app/scripts/data/learning_paths/forward-deployed-engineer.json`; script added to the "Run a course setup
script" workflow. No migration, no API or frontend change.

| Check | Result |
|---|---|
| Local Postgres 16, `alembic upgrade head`, a seeded copy of the path (6 courses in the live order) | OK |
| `update_learning_path forward-deployed-engineer` (dry run) | Prints old/new for outcomes, audience, prerequisites, FAQs and the course order with stages; "Dry run: nothing saved"; database unchanged |
| Same with `--apply` | "Saved."; order 0–5 and stages as in the file |
| Re-run (dry) | Every field "unchanged" (safe to re-run) |
| Guard: `courses` not matching the path's courses | Stops before saving, naming the missing and extra slugs (read in code) |
| FAQs | Validated with the admin form's `LearningPathFaq` limits |
| Page preview: local backend + `next dev` on that database, desktop 1440 px and iPhone 13 | "What you'll be able to do", "Who it's for", "Before you start", grouped roadmap (4 stage labels) and the FAQ render; no horizontal scroll (1440 = 1440, 390 = 390). Screenshots `docs/reviews/img/fde/v2-desktop.png`, `v2-iphone13.png` (local test data: course titles show as slugs and prices as free) |
| Live run | Dry run, then `--apply`, through Actions → "Run a course setup script"; result in the PR |

**Live, after `update_learning_path forward-deployed-engineer --apply` (23 Dec, run 51339162860):** HTTP 200 on
desktop 1440 px and iPhone 13; no horizontal scroll (1440 = 1440, 390 = 390); the overview, the four stage labels
and the FAQ show. Screenshots `docs/reviews/img/fde/live-desktop.png`, `live-iphone13.png`.
