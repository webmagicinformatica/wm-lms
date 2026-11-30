# Test report: Premium funnel (P6-03) and admin two-step sign-in (P6-07)

Date: 30 Nov 2026. Branch `wip/p6-funnel-security`. Screenshots:
[`../screenshots/p6-funnel-security/`](../screenshots/p6-funnel-security/) (desktop 1280 px and phone 390 px, light
and dark).

Local setup: backend on :8422 against a scratch copy of the local database (`p6fs`, restored from `lms` and migrated
to the new head, with demo funnel rows: 2,400 visitor-days, readiness attempts, 90 clicks, one paid pass), frontend
on :4422 (`next dev --webpack`).

## What was built

| Item | Summary |
|---|---|
| P6-03 click log | `premium_clicks` table; `POST /api/public/premium-click {from, path}` (IP 60/h, person 20/h, bots skipped); Next route `/api/premium-click` adds the session or a random `wm_aid` cookie id (stored hashed); `PremiumClickBeacon` in the root layout catches every link to `/premium` and every `data-premium-click` element (the Premium page buttons, including "Log in to get Premium"). Untagged Premium links now carry `from=` (job match card, locked career pages, sidebar item, job readiness). |
| P6-03 funnel | `services/premium_funnel.py` + `GET /api/admin/analytics/premium-funnel?days=7/30/90`: visitors, sign-ups, readiness started/finished, Get Premium clickers, paid passes; conversion per step (clicks vs visitors, passes vs clicks) and share of visitors; per-source table with last-click attribution (30 days), unknown tags → "Other / untagged", passes without a click → "No tracked click". Card at the top of Admin → Analytics with its own range pills. |
| P6-07 2FA | TOTP (RFC 6238, stdlib) with QR (reportlab encoder → SVG path), secrets encrypted with `core/crypto`, 10 hashed one-time backup codes, replay guard. Challenge flow for password, Google and password-reset sign-in; `mfa` token claim enforced in `get_current_user`, the optional variant and refresh. Security page for admins and instructors (setup, backup codes once, regenerate, move to a new phone, instructors can turn off), `/login/verify`, admin banner (dismissible per session), admin reset from Users with a confirm dialog. |
| P6-07 new device | Signed `wm_device` cookie, `user_devices` table, `new_device_signin` email trigger (editable, seeded by migration `a6c3e9f1b7d4`, sample values for "Send test"), "Signed-in browsers" list on the Security page. |

## Bypasses considered (and checked)

| Attack | Result |
|---|---|
| Access/refresh token issued before 2FA was switched on | 401 on `/api/auth/me`, admin APIs and `/api/auth/refresh` (API checks) |
| Using the challenge (`mfa_token`) as a bearer or refresh token | 401 (type `mfa_challenge` is not `access`/`refresh`) |
| Password reset link to sign in | Returns a challenge, never tokens (API check) |
| Google sign-in for an admin with 2FA | Same `complete_first_step` path as password login: challenge |
| Guessing codes | 6 attempts / 5 min and 20 / hour per account, 30 / 5 min per IP; 7th attempt → 429 (API check) |
| Replaying a code | `totp_last_step`: the setup code and a used code are refused (API checks) |
| Reusing a backup code | Removed on use under a row lock; second use → 400 (API check) |
| Challenge after a password change | Bound to a marker of the password hash; void after change |
| Half-signed-in browser opening /admin | No session cookie until the code; proxy sends it to /login (browser check) |
| Stolen session resetting its own 2FA | Admins can't disable or reset their own; replacing the authenticator needs a current code |
| Forged device cookie to hide an alert | HMAC-signed; a forged value is replaced and treated as new (API check) |
| Junk `from=` values flooding the table | Normalised to `other`; per-IP and per-person limits |

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on all changed frontend files | Pass (fixed a pre-existing `prefer-const` in `google-sign-in-button.tsx`) |
| Backend import (`import app.main`) | Pass |
| `alembic heads` | One head, `a6c3e9f1b7d4` |
| Alembic upgrade → downgrade -1 → upgrade on the scratch database | Pass (`f1c5a7d3e9b2` ↔ `a6c3e9f1b7d4`; trigger row inserted once, removed on downgrade) |
| TOTP against RFC 6238 test vectors (T=59, 1111111109, 2000000000) | Pass |
| API checks (`requests` script, 57 checks: sign-in, setup, enforcement, challenge, backup codes, replay, rate limits, reset link, instructor setup + admin reset, device tokens, click beacon, funnel ranges, admin-only) | 57/57 pass |
| Browser flow (Playwright, 27 checks: device cookie, banner + dismissal, funnel + range pills, setup with wrong then right code, 10 codes, still signed in afterwards, code step for password sign-in, httpOnly challenge cookie scoped to `/api/auth`, backup and TOTP sign-in, instructor setup, admin reset dialog, Premium page `data-premium-click` tag) | 27/27 pass |
| Real-browser beacon with a normal user agent (anonymous click on `/mock-tests` → `/premium?from=nav`) | Row stored with source `nav`, hashed anon id, `wm_aid` cookie set. Headless Chrome's own user agent is (correctly) ignored as a bot. |
| Phone 390 px horizontal overflow (analytics, security, verify, security setup) | 0 px. The analytics page's existing custom-date form overflowed by 65 px at 390 px; it now wraps. |
| `next build` | Not run in this stream (no layout or data-fetching changes outside dynamic admin/auth pages). |

## Screenshots

01-04 funnel (desktop dark, card, phone dark), 05-09 Security (off, QR, backup codes, on, phone), 10-12 code step
(phone, backup code, desktop dark), 13 instructor Security, 14 user page 2FA card, 15 reset confirm dialog, 16-20
light theme (funnel desktop and phone, user page, admin banner on phone, setup on phone).

## Notes and follow-ups

- Clicks are counted from this release on; earlier periods show only the other funnel steps.
- A click made before signing in can't be linked to a later purchase (by design: only the user id or an unlinked
  hashed id is stored), so those passes show as "No tracked click".
- The first admin/instructor sign-in after release has no `wm_device` cookie yet, so each account gets one
  "new device" email.
- Rate limits are in-memory (single uvicorn worker), like the existing login limits.
- Rotating `JWT_SECRET_KEY` makes stored TOTP secrets unreadable (same as AI keys): every 2FA user would need a reset.
- Independent review by a second agent is pending (workflow step).
