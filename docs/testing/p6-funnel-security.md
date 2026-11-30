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
- Rotating `JWT_SECRET_KEY` makes stored TOTP secrets unreadable (same as AI keys): every 2FA user needs a reset with
  the `reset_two_factor` script.

## Review round 1: fixes and re-check (30 Nov)

An independent review found 3 important and 7 minor issues. Fixed:

| # | Finding | Fix |
|---|---|---|
| 1 | No way back in for a locked-out sole admin | `backend/app/scripts/reset_two_factor.py <email>` (calls `clear_two_factor`, logs it), added to `run-course-script.yml` (options + case), `docs/admin-scripts.md`, HANDOFF §P6-07 (incl. the `JWT_SECRET_KEY` warning), admin guide, and the verify page's help line |
| 2 | Public API trusted `X-Client-*` / `X-Anon-Id` | Caddyfile `api.` block strips `X-Client-Country`, `X-Client-UA`, `X-Anon-Id`, `X-Device-Token`; `rate_limit.py` docstring corrected |
| 3 | Funnel % compared unlike counts | Clicks = distinct (India day, person) like visitors (hint: people / clicks); readiness steps restricted to sign-ups in the window; Paid = distinct buyers (hint splits new / renewal passes), % = buyers with a tracked click ÷ people who clicked; all % capped at 100; steps carry `adjacent` and `subset` flags; per-source paid = distinct buyers |
| 4 | Code-attempt limits reset on restart | `users.totp_failed_count` / `totp_locked_until` (same migration): 10 wrong codes in a row lock code entry for 15 min (429), reset on success, email via new editable trigger `two_step_failures` |
| 6 | Old `mfa` sessions survive re-enrolment / new phone | `mfa_at` claim (kept through refresh); `token_satisfies_mfa` requires `mfa_at >= totp_enabled_at`, which is set on every enrolment and replacement |
| 7 | Clicks lost with an expired access token | Next route always creates `wm_aid` and sends `X-Anon-Id`; backend uses the user when the token is valid, else the anon hash |
| 8 | Funnel chart hard to read; table scrolls on phones | Bars scaled to the compared step (labelled %); non-adjacent wording "x% of visitors (anyone can click)"; source cards on phones (paid + conversion first); "No tracked click" row shown even with no sources |
| 9 | "No third-party trackers" overstated | Learner guide narrowed to click counting; privacy policy Cookies section names `wm_aid` (180 days, hashed, clicks only) and `wm_device` (staff, sign-in alerts) |
| 10 | `user_devices` grows; repeated alerts | Rows not seen for 400 days deleted when a new row is added; one new-device email per account per 10 minutes for the same browser label |

Not done:
- **#5 (email the user when an admin resets their 2FA)**: skipped on the owner's instruction for this run ("skip
  fifth"). The reset still writes a server log line.
- #6's optional "tokens valid after" on password reset: not added (older behaviour, unchanged; noted in HANDOFF).

Re-check (scratch DB `p6fs3`, a copy of `lms`, dropped afterwards):

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on changed frontend files (`premium-funnel.tsx`, `premium-click/route.ts`, `privacy-policy/page.tsx`, `login/verify/page.tsx`) | Pass |
| Backend import (`app.main`, `app.scripts.reset_two_factor`) | Pass |
| Alembic upgrade → downgrade -1 → upgrade | Pass; both triggers (`new_device_signin`, `two_step_failures`) inserted once |
| API checks (29): funnel shape, % ≤ 100, `adjacent`/`subset` flags, readiness ≤ sign-ups; expired-token click stored anonymously; enrol → token has `mfa` + `mfa_at`; pre-2FA session refused; refresh keeps `mfa_at`; replace authenticator → old access and refresh tokens refused, new ones work; wrong code persisted in the DB; reset script (works, idempotent, needs full email); 10 wrong codes → lock + `two_step_failures` email, correct code refused while locked (429), success resets the count; cookieless sign-ins add rows | 29/29 pass |
| Device check: same browser twice within 10 min → one email, different browser → email; 401-day-old row pruned | Pass |
| Funnel with seeded data (2,400 visitor-days, 46 sign-ups, 14/9 readiness, 73 clicker-days, 6 buyers incl. 1 renewal without a click) | 1.9% / 30.4% / 64.3% / 3% / 6.8%; "No tracked click" 1 |
| Phone 390 px horizontal overflow (funnel card light/dark, privacy policy) | 0 px |
| Caddyfile | Not validated with a Caddy binary (none here); `request_header -Field` is standard syntax |

Screenshots: 21-22 funnel card desktop (light, dark), 23-24 funnel card phone with source cards (light, dark), 25
privacy policy cookies (phone).
