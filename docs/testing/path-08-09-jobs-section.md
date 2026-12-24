# PATH-08 / PATH-09: "Jobs this path prepares you for" (24 Dec 2026)

Branch `claude/path-jobs`. Local stack: Postgres 16 (scratch cluster), API on :8011, `next dev` on :3011.

## Static checks
| Check | Result |
|---|---|
| `npx tsc --noEmit` (frontend) | clean |
| `npm run lint` (frontend) | clean |
| `python -c "import app.main"` | ok |
| `pytest -q tests` (no DB) | 82 passed, 81 skipped (DB tests need `TEST_DATABASE_URL`); new `tests/test_path_jobs.py`: 7 passed |
| `alembic upgrade head` → `downgrade -1` → `upgrade head` | ok; both tables get `job_roles` / `job_keywords` `json NOT NULL DEFAULT '[]'` |

## API checks (seeded data)
Seed: path `devops-engineer` (career track, 4 roles, keywords `devops, site reliability, sre`; courses tagged
Linux+Docker, Kubernetes, Terraform+AWS (coming soon)); certification `aws-saa` (2 roles, keywords `cloud, solutions
architect`); 6 jobs: "Junior DevOps Engineer" (title match, 0 shared skills), "Platform Engineer" (3 shared),
"Backend Developer" (1 shared), "Cloud Support Associate" (2 shared), "Frontend Developer" (none), a draft DevOps job.

| Request | Result |
|---|---|
| `GET /api/catalog/learning-paths/devops-engineer/jobs` | 200; `job_count` 3: Junior DevOps Engineer (title), Platform Engineer (3 skills), Cloud Support Associate (2 skills). Backend Developer (1 skill), Frontend and the draft job excluded. `companies` `["Globex","Acme Cloud"]` (most matches first) |
| `GET /api/catalog/certifications/aws-saa/jobs` | 200; 2 jobs (Cloud Support Associate by title, Platform Engineer by 2 skills), `companies` `["Globex"]` |
| path with no roles, no matches | 200 `{roles: [], job_count: 0, jobs: [], companies: []}` |
| draft path | 404 |
| Premium switched off | 200, roles returned, `job_count` 0, `jobs` and `companies` empty |
| response contains `apply`, `slug`, `example.com` | no |
| admin PATCH title only / `outcomes`+`faqs` only / `job_roles: null` | roles and keywords unchanged |
| admin PATCH 7 roles, or a 41-character keyword | 422 |
| admin PATCH keywords `[" Cloud ", "", "SOLUTIONS  Architect", "cloud"]` | stored `["cloud", "solutions architect"]` |
| admin POST with `job_roles`/`job_keywords` | stored, trimmed and lowercased |
| Admin **Jobs** tab: edit keywords in the browser and Save | saved (lowercased) and shown again after reload |

## Screenshots (`img/path-jobs/`)
Desktop 1440 and iPhone 13 (390 px), light and dark. `document.documentElement.scrollWidth === clientWidth` on every
page and theme (no horizontal scroll). The "Jobs" item appears in the page nav when the section shows and not on the
empty path (`path-empty-*`), where the section is hidden.

- `path-desktop-full.png`, `path-iphone13-full.png`, `path-{desktop,iphone13}-{light,dark}-section.png`
- `cert-desktop-full.png`, `cert-iphone13-full.png`, `cert-{desktop,iphone13}-{light,dark}-section.png`
- `path-empty-desktop-full.png`, `path-empty-iphone13-full.png`
- `admin-path-jobs-tab.png`

## Notes
- Career tracks say "Jobs this track prepares you for", matching the page's own wording ("This track includes").
- The Premium line is the only upgrade prompt on both pages; it's hidden for Premium members, admins and instructors.
- Not covered: a DB-backed pytest for the two endpoints (checked by hand above against Postgres).
