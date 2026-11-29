# Test report: P2-23 Premium notifications

Date: 29 Nov 2026. Local stack: API on :8401, web on :3401, shared local Postgres. Local mail has no channel, so
sends were checked with mail and push monkeypatched to record calls (not committed).

## Static checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| `npx eslint` on changed frontend files | Pass, no warnings |
| `python -c "import app.main"` | Pass |
| `alembic upgrade head` → `downgrade -1` → `upgrade head` (e4b8c2d6f1a9) | Pass; nine triggers seeded, removed and re-seeded |

## Behaviour (verification script, throwaway users with backdated passes, deleted afterwards)

All 41 assertions passed:

- **Purchase**: first paid pass sends only `premium_welcome` (no generic confirmation) with ₹ amount, period, valid
  until (India date), features and the three first-step links; a second pass while live sends `premium_renewed`;
  the same order fulfilled twice sends nothing more; no welcome for admins.
- **Quiet hours**: the hourly run at 22:00 and 07:00 IST sends nothing.
- **Nudges**: day 1 setup (onboarding not done); day 3 with setup done gets the CV nudge; day 3 with setup missing
  gets the setup nudge and the CV nudge the next day (one email a day).
- **Priority**: a learner with expiry and a nudge due on the same day gets the expiry email only.
- **Expiry**: 3 days left → `premium_expiring` with the 1-year price/saving for a 30-day buyer and the
  `/premium?from=expiry-email` link; not repeated the next day; the 1-day stage once; `premium_expired` on day 0
  and +3 only; nothing for a learner who renewed.
- **Follow-up**: Applied unchanged 8 days → `application_followup` once; job title markup stripped, "&" kept.
- **Preferences / audience**: switches off → nothing; admins and free learners → nothing.
- **Job published**: member with push gets a push and no email; member without push gets `premium_job_match`;
  re-publishing is deduped; at night both are queued and the next morning's run delivers them, leaving no queued rows.
- **Course finished**: one "add these skills to your CV" push linking to `/student/cv`, once per course; none for
  free learners.
- **Daily report**: lists the new member with plan and amount under "New Premium members (N)".

## API checks (:8401)

| Call | Premium learner | Free learner | Admin |
|---|---|---|---|
| `GET /api/premium/getting-started` | `show: true`, 5 steps from real data | `show: false` | `show: false` |
| `POST /api/premium/getting-started/dismiss` then GET | 204, then `show: false` (reset afterwards) | | |
| `PUT /api/me/notification-preferences {"premium_tips_email": false}` | saved, others unchanged (restored) | | |

## UI

Dashboard Getting started card (4 of 5 done, steps ticked from real data, dismiss button) and My Profile →
Notifications (Premium Career rows) checked with Playwright at 1440 px and 390 px: both render, no horizontal scroll
(scrollWidth − innerWidth = 0 on all four). Five steps sit in one row on desktop and stack as tappable rows on phones.
The dev-overlay "1 Issue" badge on phone screenshots is the existing hydration warning seen on every page.

## Notes

- The hourly run takes a Postgres advisory lock so two app instances can't each pick a different "today's email".
- Scheduled sends stop while Premium is switched off in Site features; receipts always go.

## Review fixes (second pass)

Re-checked after the independent review. Static checks: `tsc` pass, `eslint` on the changed frontend files pass with no
warnings, `import app.main` pass. Migrations: the shared local database had moved to a sibling head
(`e3a7c9d1f5b2`, ACS email settings, also off `d1e5f8a2b3c4`), so `upgrade head` → `downgrade -1` → `upgrade head`
was run on a scratch database (`d1e5f8a2b3c4` → `e4b8c2d6f1a9`, with the new partial index
`ix_premium_notices_queued`); the shared database was left untouched. The two heads need a merge revision when both
branches land.

Verification script on a copy of the local data, mail and push monkeypatched: 39 of 39 assertions passed.

- **Receipts**: new buyer gets "Welcome to Premium Career" with amount, paid-on date and `Order WM-XXXXXXXX`, and the
  push opens setup; a returning member gets "Welcome back", only the steps they haven't done, and the push opens the
  first of those; an admin grant says "A gift from the WebMagic team" with no amount and no "nothing more will be
  charged"; an admin extension says "Your pass has been extended" and "Good news…" in the push.
- **Escaping**: a name with `<b>`, quotes and `&` is HTML-escaped (quotes too) in the body and plain in the subject.
- **Job alerts**: two matches in one approval → one push "2 new jobs match you" to `/student/career`; an email member
  gets one email for the best match and the rest queued; a target-role match says "Matches your target role" (no 50%)
  and "published on {date}"; push rows are written as sent, never NULL while in flight; a second batch within 4 hours
  is queued, and after the gap the hourly run sends the four queued jobs as one push; one member's failure doesn't
  stop the others; the statement count grows by about 3 per extra matching member (lock, claim, commit), not by the
  skills lookups.
- **Hourly run**: a queued push that fails becomes a queued email, and an expiry reminder still wins that day's email;
  the second `premium_expired` has its own subject and counts the new matching jobs since the pass ended.
- **Daily limit**: three concurrent claims for one learner → exactly one sends.
- **Daily report**: rows tagged New, Renewal and Granted correctly. Jobs already alerted are left out of the weekly
  job-alert email.
