# Test report: P2-34 Azure Communication Services settings in admin

Date: 29 Nov 2026. Screenshots: [`../screenshots/p2-34/`](../screenshots/p2-34/) (`off-` = not set up with
saved settings switched off, `server-` = set on the server, `admin-` = set in admin; `card` and `form` (Edit
settings open, access-key mode, Test run) on desktop 1280 px and phone 390 px).

## What was built

- `acs_email_settings` table (migration `e3a7c9d1f5b2`, after `d1e5f8a2b3c4`) and `AcsEmailSettings` model.
- `services/azure_email.py`: `resolve_config` (admin row on and complete → env vars → none), managed identity
  (unchanged) and access-key HMAC-SHA256 signing for the send call and the status poll; endpoint and sender
  validation; key kept out of repr and error messages; status poll only on the same ACS host.
- `services/mailer.py` `_resolve_channel` uses `resolve_config`, so every email (triggers, tests, reports) follows
  the same order: admin → server → Gmail → SMTP.
- Admin API `routes/admin_acs.py`: `GET/PUT /api/admin/mail/acs`, `POST /test`, `POST /disable`.
- Email sending page: Azure card with source badge, summary, Edit settings form (endpoint, sender, sign-in radio,
  key only in key mode, Test, Save), Use server settings, Notify email form kept.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on changed frontend files | Pass |
| Backend import (`import app.main`) | Pass |
| Alembic upgrade → downgrade -1 → upgrade on a fresh local database (`lms_p234`; the shared `lms` DB is at another branch's head) | Pass |
| `backend/scripts/verify_acs_signing.py` (signer vs independent computation and an openssl-derived vector; access-key send and poll signatures verify over the sent bytes; managed-identity request shape identical to before; 8 bad endpoints rejected; key not in repr or errors) | 30/30 pass |
| API: GET with nothing set → `source: none` | Pass |
| API: PUT with non-ACS endpoint / bad key / missing field / key mode without key | 422 with plain messages; the submitted key is never echoed |
| API: PUT valid → `source: admin`, key hint only; `/provider` → `source: admin` | Pass |
| API: test with saved key (blank on form) → real Azure answer (401 Denied for the fake key) returned as `ok: false` | Pass |
| API: test in managed-identity mode off Azure → clear "only works on the Azure VM" message | Pass |
| API: disable with env set → `source: server`, admin row kept but off | Pass |
| API: learner account on GET/PUT/test/disable | 403 on all |
| Access key absent from API and web server logs | Pass (0 matches) |
| Page at 1280 px and 390 px in all three states, form open | No horizontal scroll (0 px). Phone header first wrapped the badge into a narrow column; fixed (title stacks above buttons on phones, badge no-wrap) |

The dev overlay's "1 Issue" in screenshots is a pre-existing hydration warning from the root layout's theme and
ads scripts, unrelated to this page.

## Review fixes (round 2)

- Blank key + changed endpoint (or row not in access-key mode): `PUT` and `POST /test` return 422 "Paste the
  access key for this resource"; same endpoint keeps the saved key (checked with curl on :8601).
- Three concurrent first `PUT`s: all 200, one row (`singleton` unique column, insert-on-conflict + `FOR UPDATE`).
- `key_hint` skips `=` padding (saved hint matched the key's last 4 real characters).
- `verify_acs_signing.py` now also covers the status poll (401/403 raise; 500 and bad JSON count as accepted,
  one poll each) and the key hint: ALL PASSED. Pasted key never in the API log.
- Card: warning when saved admin settings are on but unusable (with "Use server settings" shown), confirm
  before saving untested values plus a "Send a test now" prompt, date formatted with a fixed locale and zone.
- tsc, eslint (changed files), backend import, alembic upgrade → downgrade → upgrade: all clean.
