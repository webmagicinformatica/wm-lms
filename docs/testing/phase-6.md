# Phase 6 integration test report (30 Nov 2026)

Branches merged into `claude/ecstatic-mendel-e2mmkl`: `wip/p6-platform` (P6-01, P6-02, P6-08),
`wip/p6-funnel-security` (P6-03, P6-07), `wip/p6-growth` (P6-05, P6-06, P6-09), `wip/p6-course-aws-az` and
`wip/p6-course-tf-k8s` (P6-04). Each feature branch had an independent review by a different agent and a fix
round; each course branch had every lesson and quiz checked by a second agent. Their reports:
`p6-platform.md`, `p6-funnel-security.md`, `p6-growth.md`.

## Fixed during integration
- **Migrations:** the three new revisions all built on `f1c5a7d3e9b2`. Re-chained:
  `f1c5a7d3e9b2 → a6e2f8c4d0b1 (error alerts) → a6c3e9f1b7d4 (2FA + funnel) → a6e2c8f4b1d7 (YouTube)`.
- **Review findings the fix rounds skipped.** Each fixer took the owner's "skip fifth" (meaning improvement 5, the
  trial) as "skip review finding 5". All three are now fixed:
  - Error alerts: `pg_try_advisory_xact_lock(0x45525241, hashtext(fp))`, which is namespaced and doesn't block.
  - 2FA reset by an admin emails the account (new `two_step_reset` trigger, seeded in `a6c3e9f1b7d4`). The
    `reset_two_factor` script awaits the same email.
  - `normalize_youtube_url` refuses values that aren't strings with the editor message (422, not 500).
- **Merge conflicts:** `run-course-script.yml` now lists both `clear_error_logs` and `reset_two_factor`, plus the
  four prep course scripts. In `mailer.py` both sample contexts are kept: they share `{{place}}`, which is set per
  trigger. In `CHANGELOG.md` both sides are kept.
- **`google-sign-in-button.tsx`:** a lint auto-fix had turned `let cancelled` into `const`, which tsc refuses.
  Put back to `let`.

## Checks
| Check | Result |
|---|---|
| Backend import (`app.main`, new scripts) | ok |
| `alembic heads` | one head, `a6e2c8f4b1d7` |
| Alembic upgrade → downgrade -3 → upgrade (local copy of the DB) | ok |
| pytest (`requirements-dev.txt`) | 17 passed |
| `npm ci` on Node 22, `tsc --noEmit`, `eslint src` | clean |
| `next build` with `API_URL` pointing at a closed port | exit 0 |
| Four prep course scripts on the local DB | created and linked to their certifications |
| Sitemap | 29 practice pages listed |
| Playwright at 1280 and 390: home, pack page, practice page, two prep courses, login | all 200, no horizontal scroll, no page errors |

Screenshots: `docs/screenshots/p6-integration/`.

## Not checked here
- Docker images on `node:22-alpine` aren't built locally (no Docker daemon); the deploy is the first real build.
- The Caddyfile header stripping isn't run through a Caddy binary.
