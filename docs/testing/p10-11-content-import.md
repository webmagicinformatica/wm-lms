# P10-11 Content library import (wm-lms side): test report (19 Dec 2026)

What was built: a separate "content" service token (`service_tokens` table, migration `f6b2d8a4c1e7`), admin
endpoints and the Settings → Integrations → **Content import** page, the `/api/content-library` import API on
top of the existing importer, and a `paths` filter on `deploy.yml`. Nothing ran against production. No content
was removed from wm-lms (that comes later in P10-11).

## Backend

`backend/tests/test_content_library_db.py` against a disposable migrated Postgres (`lms_t4`), Blob faked:
**3 passed**. Whole suite on the same database: **104 passed, 0 skipped**.

| Test | What it proves |
|---|---|
| token admin, rotate, revoke, 401s | admin endpoints refuse no login (401) and a learner (403), unknown scope 404; with no token every content route is 401 with or without a header; a new token starts `wmc_`, only its sha256 and last 4 are stored, the list never returns the token or hash, `created_by_name` is the admin; `last_used_at` fills in on use; **the video pipeline token gets 401 on every content route** (in `X-Content-Token` or `X-Pipeline-Token`) and the content token gets 401 on the pipeline; a new token kills the old one at once (still one row); revoke kills it at once and is idempotent |
| import: dry run, real run, ids, errors | bundle problems return 422 with the `check_bundle` list (bad version, bad minutes), a path slug that isn't the bundle's is 422, a bundle of the wrong shape is 422 (not a crash), `clear_progress` without `replace` 422, a bad path slug 422 — table counts unchanged; the dry run (default) returns created/stats/log/mapping and changes **nothing** (counts equal, no course, ids 404); the real import creates the course **COMING_SOON** with its sections and keys, and the mapping matches the lesson ids; `GET ids` returns exactly the lesson keys → ids and the lab's global key; `GET courses` lists it with 2 sections, 3 lessons (3 keyed), 1 lab; a re-run keeps every id |
| replace: backup and 409 | a dry-run replace reports `removed sections` and "would back up" and uploads/removes nothing; the real replace uploads one `course-backups/<slug>-…` JSON first and leaves only the bundle's section; `replace` on a PUBLISHED course is 409 with the importer's reason, nothing changed, no new backup |

Other checks:

- `import app.main` OK.
- Migration: `alembic upgrade head` → `downgrade -1` → `upgrade head` clean; single head `f6b2d8a4c1e7`.
  `alembic check` shows only drift that predates this change (nothing about `service_tokens`).
- The existing importer tests still pass: refusals are now `ImportRefused`, a `SystemExit` subclass, so the
  command line behaves exactly as before.
- `ruff` on the new files: only B008 (`Depends` in defaults), the codebase's normal FastAPI pattern.

## Frontend

- `npx tsc --noEmit`: clean. `npx eslint src`: clean.
- `npx next build` (`API_URL=http://127.0.0.1:9 JWT_SECRET_KEY=x`): OK; `/admin/integrations` is a dynamic route.
- Playwright (Chromium) against `next start` and the real backend on the test database, signed in as a test
  admin: desktop 1440×900 and iPhone 13. Flow: not set → Generate → confirm → token shown once → the shown token
  is used once against `GET /api/content-library/courses` (200) → reload shows Active, hint, created by and last
  used → Revoke → confirm → Not set, and the token now gets 401. **No horizontal scroll** at any step
  (scrollWidth = clientWidth: 1440 and 390), **no console errors**.
- Found and fixed during the run: a `key` on the card remounted it after `router.refresh()`, which hid the
  one-time token straight after generating it. The key is gone; the card reads its props directly.

Screenshots (`docs/testing/screenshots/`; the token shown is a throwaway on the local test database, revoked
in the same run):

- `p10-11-desktop-not-set.png`, `p10-11-desktop-confirm.png`, `p10-11-desktop-token-shown.png`,
  `p10-11-desktop-active.png`, `p10-11-desktop-revoke-confirm.png`
- `p10-11-phone-not-set.png`, `p10-11-phone-confirm.png`, `p10-11-phone-token-shown.png`,
  `p10-11-phone-active.png`, `p10-11-phone-revoke-confirm.png`

## Deploy filter

`deploy.yml` parses (YAML checked): `push` to `main` with `paths` `backend/**`, `!backend/tests/**`,
`frontend/**`, `docker-compose.prod.yml`, `Caddyfile`, `.github/workflows/deploy.yml`, plus
`workflow_dispatch`. Those are everything the workflow builds (`./backend` and `./frontend` contexts) or copies
to the VM. It takes effect on the first merge to `main`, so it can only be confirmed there.

## Not done here

- An independent review by a different agent (CLAUDE.md rule 5) is left to the coordinating session.
- The `wm-content` workflow that calls this API is built in that repo.

## Independent review (separate agent) and fixes

No high findings.

| Finding | Severity | Outcome |
|---|---|---|
| M1 the token could rewrite any course (published lesson text and quiz answers) and flip a draft/archived course to Coming soon | medium | fixed: the API passes `library_only`; only a new or Coming soon course may change, others get 409 and stay as they are; help text corrected; test covers published, draft, archived |
| L1 a failing dry run wrote the error log (and could email) | low | fixed: dry runs don't call `record_error` |
| L2 wrong types in a bundle crashed as 500 | low | fixed: `_shape_problems` in `check_bundle` makes them 422; test added |
| L3 the in-process lock didn't cover the admin script | low | fixed: Postgres advisory lock per course in `import_outline`; 524 caveat documented |
| L4 `ImportRefused(SystemExit)` fragile | low | fixed: it is an `Exception`; `main()` turns it into the exit message |
| L5 two first-time token creations at once → 500 | low | fixed: retry once on IntegrityError |
| L6 large unauthenticated bodies parsed before auth (FastAPI-wide) | low | tracked: a Caddy body-size limit on `api.*` (P10-07) |
| L7 a dry run's `mapping` holds rolled-back ids | low | documented in HANDOFF (wm-content must not store it) |
| L8 a dry run with replace briefly locks rows it would remove | low | accepted (Coming soon courses only now) |

After the fixes: backend 104 passed (0 skipped), `tsc` and `eslint` clean.
