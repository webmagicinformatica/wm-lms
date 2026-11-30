# Test report: Phase 6 platform items (P6-01, P6-02, P6-08)

Date: 30 Nov 2026. Branch `wip/p6-platform`. Screenshots: [`../screenshots/p6-platform/`](../screenshots/p6-platform/)
(desktop 1280 px and phone 390 px, light and dark).

Local setup: backend on :8421 against a scratch copy of the local database (`p6plat_mig`, migrated to the new head),
frontend on :4421 (`next dev --webpack`, then the production standalone server from `next build`). A tiny local SMTP
sink on :8425 received the alert emails.

## What was built

| Item | Summary |
|---|---|
| P6-01 PR checks | `.github/workflows/pr-checks.yml` on `pull_request` to `main`. Frontend job: `npm ci`, `tsc`, `eslint src`, `next build` with `API_URL=http://127.0.0.1:9`. Backend job (Python 3.12 like the image, `postgres:16` service): `pip install -r requirements-dev.txt`, `import app.main`, exactly one `alembic heads`, upgrade → downgrade -1 → upgrade, mock-test pack validation with `app.services.mock_import.validate`, `pytest tests`. npm, pip and `.next/cache` cached; 15-minute timeouts; newer pushes cancel older runs. `backend/requirements-dev.txt` adds `pytest==9.2.0`. |
| P6-02 Runtime and deps | `frontend/Dockerfile` on `node:22-alpine`. Next.js 16.2.10 → 16.4.6 (+ `eslint-config-next`), Tiptap 3.27 → 3.35, `npm audit fix` (no `--force`): 48 issues (1 critical, 10 high) → 2 moderate (explained in HANDOFF 3c). Three files fixed for the newer lint rules. Backend: anyio, certifi, cryptography 50, dnspython, pillow 13, pyasn1, urllib3 bumped; two no-fix advisories explained. Actions: checkout v6, setup-buildx v4, login v4, build-push v7, github-script v8 (all Node 24). |
| P6-08 Error alerts | Migration `a6e2f8c4d0b1`: `app_error_logs.fingerprint`, `alerted_at`, index, trigger `server_error_alert`. `record_error` computes the fingerprint (type + route/source + top app frame) and emails the notify address when no row of that kind was alerted in 24 h (advisory lock, never raises, no re-alert loop). Admin Error log: India times, **Clear errors before** (count + confirm), **Clear all**. `GET /api/admin/errors/count`, `DELETE /api/admin/errors?before=`. Script `clear_error_logs` registered in `run-course-script.yml` and `docs/admin-scripts.md`. |

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` (frontend) | Pass |
| `npx eslint src` (whole `src`, what CI runs) | Pass, 0 problems (3 fixed after the Next.js bump) |
| `next build` with `API_URL` on a closed port, Node 22.23 | Pass (147 pages); the two Turbopack "dynamic filesystem access" warnings in `lib/static-image.ts` were there before |
| Standalone server (`node .next/standalone/server.js`, Node 22) | `/`, `/courses`, `/login`, `/premium`, `/mock-tests`, `/blog` all 200; admin Error log renders; theme toggle switches light/dark both ways |
| `npm audit` | 2 moderate (`postcss-selector-parser` via `@tailwindcss/typography`, build-time only) |
| Backend import (`python -c "import app.main"`), Python 3.12 venv with the bumped pins | Pass; `pip check` clean |
| Dependency smoke (Fernet, VAPID signing, HS256 JWT, Pillow, certificate PDF) | Pass |
| `pytest tests` | 9 passed (2 existing, 7 new in `test_error_fingerprint.py`) |
| Migrations on a copy of the local DB: upgrade → downgrade -1 → upgrade | Pass |
| Migrations on an empty DB (what CI does): upgrade head → downgrade -1 → upgrade head | Pass, ~4 s |
| The PR checks backend job, run locally step by step from the YAML on a fresh DB | Pass in 13 s (one head `a6e2f8c4d0b1`, 8 packs, 0 problems) |
| All workflow YAML parses | Pass |
| Docker image build | Not run: no Docker daemon in this environment. The image uses the same `npm ci` + `next build` + standalone steps verified above on Node 22; the deploy workflow builds it on merge |

### API checks (backend :8421)

| Request | Expected | Got |
|---|---|---|
| `GET /api/admin/errors/count?before=2026-11-30` (admin) | count of rows before 30 Nov IST | 200 `{"count": 16, "before": "2026-11-30"}` |
| `GET /api/admin/errors/count` (admin) | all rows | 200 `{"count": 32}` |
| `GET /api/admin/errors/count?before=bad` | 422 | 422 |
| `DELETE /api/admin/errors?before=…` as Premium student | 403 | 403 |
| `GET /api/admin/errors/count` signed out | 401 | 401 |
| `DELETE /api/admin/errors?before=2026-11-01` (admin) | deletes nothing older | 200 `{"count": 0}` |
| `GET /api/admin/errors` | unchanged shape | 200, same fields |
| `server_error_alert` in `GET /api/admin/mail/triggers` | listed, editable | listed |
| 500 handler passes the route template | `route="/api/…/{thing_id}"` | confirmed with a throwaway route |

### Alert behaviour (record_error against the scratch DB, SMTP sink on)

- 5 identical errors at the same time on `GET /api/x/{id}` (different ids) → one fingerprint, **one** email
  (`alerted_at` set on one row), "Times logged: 5".
- A different kind (`daily_report_loop`) → a second email; the same kind again a moment later → no email.
- Email (screenshots `alert-email-*.png`): subject "Server error: AttributeError in GET /api/x/{id}", type,
  message (HTML-escaped), place, code location `services/mock_import.py:validate`, first/last seen in IST, count,
  "Open the error log" → `/admin/errors`.
- SMTP sink stopped, alert memory reset: the alert send fails, the failure is logged as `mail · trigger`
  `server_error_alert: ops@example.com` with `EmailLog` FAILED, and it does **not** trigger another alert (no loop).
- `clear_error_logs --before 2026-11-30`: dry run lists 16 rows by kind, nothing deleted; missing `--before` exits
  with usage.

### UI (Playwright, Chromium)

| Screen | 1280 | 390 | Horizontal scroll |
|---|---|---|---|
| Admin → Error log, light | `errors-desktop-light.png` | `errors-phone-light.png` | none (scrollWidth = viewport) |
| Admin → Error log, dark | `errors-desktop-dark.png` | `errors-phone-dark.png` | none |
| After "Clear errors before 30 Nov" | | `errors-phone-after-clear.png` | none |
| Alert email | `alert-email-desktop.png` | `alert-email-phone.png` | none |

Clear-before flow: picked 30 Nov 2026 → confirm "Delete 16 errors logged before 30 Nov 2026 (India time)? This
cannot be undone." → toast "Deleted 16 errors logged before 30 Nov 2026.", rows before the cutoff gone, total
16 → DB count 16. On phones the date field and Clear share one row and the table scrolls inside its card.

## Review

Self-review done (alert path never raises, one connection, lock released before the email is queued, values
escaped in the email, India-day cutoffs consistent between page, API and script). An independent review by a
different agent is still due before merge (CLAUDE.md rule 5).

## Not done here / for the owner

- Making the two checks **required** for merging is a repo setting only the owner can change (HANDOFF 3b).
- Clearing the 29 Nov rows in production: run `clear_error_logs --before 2026-11-30` (then with `--apply`) after
  the P2-29 resend, or use Clear errors before in the admin.

## Review fixes (re-check, 30 Nov 2026)

An independent review raised seven minor findings. Six are fixed; the advisory-lock one was skipped on the owner's
instruction for this round.

| Finding | Change | Check |
|---|---|---|
| `?before=0001-01-01` gave a 500 (and an error row + alert) | `before` bounded to 2000-01-01..9998-12-31 on `GET /count` and `DELETE` (`MIN_DAY`/`MAX_DAY` in `services/error_log.py`); `clear_error_logs --before` checks the same range | `count?before=0001-01-01`, `9999-12-31`, `1999-12-31` and `DELETE ?before=0001-01-01` → 422; `2000-01-01` → 200 `{"count": 0}`; error log row count unchanged (16 → 16); script: `--before 0001-01-01` exits with "date must be between 2000-01-01 and 9998-12-31" |
| Alert email could carry a learner's email/phone from a DB error message | `{{message}}` removed from the default email ("The full error message is in the error log."); if an admin adds it, `safe_message()` cuts at `invalid input for query argument $N` / `[parameters:` / `[SQL:` / `DETAIL:` and masks emails and long numbers. Admin guide explains | unit test; alert check: an asyncpg-style message with an email → `… invalid input for query argument $1 (values hidden)` |
| Copy: "same line of code"; heading wrong for 24 h repeats | Trigger description says "same function in the code"; heading "Server error alert"; label "Admin: server error alert" (admin page, guide, CHANGELOG updated) | screenshots `alert-email-*.png` re-taken (no horizontal scroll at 1280/390) |
| All mail failures were one place | For `mail`, `google_calendar`, `google_contacts` the label before `:` in the path is added (`mail · trigger · password_reset`); id-only paths and other sources unchanged, emails never included | unit tests; alert check: welcome, password_reset, welcome again → 2 alerts (one per trigger), places `mail · trigger · welcome` / `· password_reset` |
| Advisory lock key space | **Skipped** (owner: skip the fifth finding) | n/a |
| Pack validation traceback; `alembic heads` failure reported as 0 heads | Each pack's `validate()` wrapped (`validator crashed (…)` as `::error::`); `out=$(alembic heads)` first so a failure fails the step | snippet run locally: 8 packs, 0 problems; a `questions: [null]` pack → `::error::bad.json: validator crashed (AttributeError(…))`, exit 1. Workflow YAML parses |
| Alert-send failure silences that kind for 24 h, undocumented | Admin guide and HANDOFF gotcha now say so (shows in Send logs and the Error log; that kind isn't emailed again for a day) | docs |

Re-run: `pytest tests` 12 passed (5 new tests); `import app.main` OK; migrations upgrade → downgrade -1 → upgrade on a
scratch copy of the local DB (`p6fix_mig`, dropped after), one head `a6e2f8c4d0b1`, trigger row has the new label and
heading; `tsc --noEmit` and `eslint` on the changed page pass; Admin → Error log screenshots re-taken at 1280 and 390,
light and dark, scrollWidth = viewport.
