# PAY-01: payments not going through, and no UPI on Premium auto-pay (24 Dec 2026)

Owner report (24 Dec): (1) the ₹499 Premium monthly checkout shows only **Cards** and **EMandate**, no UPI;
(2) "a lot of people" say course payments don't go through. Investigation first. Payment code is owner-only:
fixes went to the owner as PRs. #416 (payment code) was approved and merged by the owner on 24 Dec; #415 waits for a GitHub secret. All figures below are counts
from read-only checks: no learner, payment or order is named.

## Summary

| # | Root cause | Evidence | Fix | Who |
|---|---|---|---|---|
| 1 | **UPI AutoPay isn't enabled for Subscriptions on the Razorpay account.** Our code sets no method limits | Account checkout flags: one-time `upi: true`, but the `recurring` section has only credit and prepaid cards (no UPI, no debit cards). Razorpay docs: on Subscriptions Cards always show, eMandate is on by default, UPI is "early access" and must be enabled for the account. ₹499 is far below the ₹15,000 UPI cap | Razorpay dashboard / support | Owner |
| 2 | **Every deploy breaks checkout on every open page.** Next.js makes new Server Action ids on every build, and the buy and verify buttons are Server Actions | 131 deploys in 14 days (43 on 23 Dec). Deploy #413 changed no frontend file, yet the course checkout actions got new ids, and the old id answers **409 "Server Action unavailable"** on the live site. Clean local builds: same key → same ids, no key → new ids | #415 (stable ids) + #416 (buttons recover, merged) | #415 needs a GitHub secret |
| 3 | **The payment webhook isn't completing orders**, so only the browser's verify call can mark an order paid | No order has ever been marked paid by the payment webhook (all 16 PAID orders in the window: verify). The 3 payments captured on 19 Dec were never marked PAID, though Razorpay retries webhooks for 24 h | Owner checks Razorpay → Webhooks; #416 adds a reconcile loop that doesn't depend on it | Owner + PR |
| 4 | **When verify is lost after payment, nothing recovers it**, and the button just spins | Course / Premium / mock-pack `handler` had no try/catch; a stale action or restart leaves "Enrolling…" with no message. This fits the 3 on 19 Dec (17 deploys that day; not investigated further, RZ-04) | #416 (merged) | Done |
| 5 | **Verify + webhook could fulfil one order twice** (read-then-write, no lock): e.g. double Premium days | Code reading | #416 (one conditional UPDATE, merged) | Done |
| 6 | Ordinary payment failures at the payer's side | 8 failed payments: 6 wallet (5 declined by the issuer, 1 gateway error), 2 UPI not approved in time; 9 site orders never had a payment attempted | Nothing in our code; see "Options" | — |

## 1. No UPI on the ₹499 auto-pay

**Code (no limit set):** `razorpay_client.create_subscription` sends only `plan_id`, `total_count` 120,
`customer_notify`, `notes`, `expire_by`. The plan is monthly, ₹499, INR. Checkout (`premium-checkout.tsx`)
passes `key`, `subscription_id`, `name`, `description`, `handler`, `modal`: no `method`, `config` or
`display` block. Nothing in our code can hide UPI.

**Razorpay (current docs, Subscriptions FAQ and supported methods):** Cards "are always shown"; "Emandate is
automatically enabled"; UPI is listed as **early access**; methods are switched on under **Subscriptions →
Settings**, and "contact our support team if a payment method is not available for Subscriptions on your
account". UPI is hidden only when the plan (+ upfront) amount is over ₹15,000. ₹499 is well under that.

**Live account (public checkout preferences, the call checkout.js makes in every buyer's browser):**
`upi: true`, `upi_intent: true` for one-time payments; `recurring.card.credit` and `recurring.card.prepaid`
only, with no recurring UPI and no recurring debit card. The owner's screenshot (Cards + EMandate) is exactly
that. Note: without UPI AutoPay most Indian buyers can't use auto-pay at all (debit cards aren't enabled for
recurring either).

**Live data:** 2 auto-pay checkouts in 14 days (1 abandoned, 1 never authorised); **0 auto-pay charges ever**.

**Owner action (Razorpay):** Dashboard → Subscriptions → Settings → turn on **UPI** (and debit cards if offered).
If there's no UPI toggle, ask Razorpay support to **enable UPI AutoPay on Subscriptions** (and recurring
debit cards) for the account. Existing tracker item Y-17.

## 2. Deploys break open checkouts

- `deploy.yml` runs `up -d --force-recreate backend frontend` and `restart caddy` on every deploy. Measured
  outage on 24 Dec (deploy of #413, polled every ~3 s): 500/521/502 from 05:41:05 to 05:41:12 UTC (≈10–15 s).
  Also seen during the Playwright run at 05:22 (a burst of 502s on `/premium`).
- The bigger effect is **version skew**. Next 16 salts Server Action ids with `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`
  (`next/dist/build/webpack-config.js`: `serverReferenceHashSalt: encryptionKey`), random per build unless set
  (`server/app-render/encryption-utils-server.js`). Live, before/after the #413 deploy (no frontend change):
  `createCourseOrderAction` and `verifyCourseOrderAction` both got new ids, and a POST with the old id got
  `409`, `x-nextjs-action-not-found: 1`. Next's browser code then throws `UnrecognizedActionError`.
- What a learner saw (before #416):
  - page opened before a deploy, then **Buy**: "Something went wrong starting checkout. Please try again."
    **every time** until they reloaded the page; on `/premium` the raw Next error text.
  - deploy while paying (Razorpay window, or away in the UPI app): payment taken, then verify throws inside the
    Razorpay `handler` (no try/catch), so the button stays on "Enrolling…" for good. Only the webhook could finish
    the order, and it doesn't (3).
- These failures **leave no trace** in our data: a stale "Buy" never creates an order, and a 409 isn't logged.
- Frequency: 131 deploys 10–24 Dec (17 on 19 Dec, 43 on 23 Dec), mostly from course builds (course data lives
  under `backend/`, so each build deploys).

## 3. Payment webhook

The endpoint is reachable through Cloudflare and the app answers (400 "Invalid signature" to a probe, for both
`/api/payments/webhook` and `/api/subscriptions/webhook`). But `payment_health_check` [B]: **0 rows ever written
by a payment webhook**; all 16 PAID orders in the window were marked by verify. Alone that could mean "the webhook
is always second" (it changes nothing on an order already PAID). The 19 Dec case rules that out: 3 payments
captured at Razorpay, orders never PAID, and Razorpay retries a failing webhook for 24 h. So the webhook is either
not set up for these events, points elsewhere, or uses a different secret (a bad signature gets 400, which Razorpay
counts as failed). **Owner action:** Razorpay → Settings → Webhooks: URL
`https://api.webmagicinformatica.com/api/payments/webhook`, events `payment.captured` and `payment.failed`, secret
= `RAZORPAY_WEBHOOK_SECRET` in the server `.env`. The webhook page shows recent delivery attempts and their
responses, which also tells whether it was ever called.

## Live data (read-only, 10–24 Dec)

`payment_reconcile_check 14` (run 51516659189): 20 captured at Razorpay, 17 matched to a PAID order, 3 not PAID
(all 19 Dec, owner decision RZ-04: left alone), 0 paid orders without enrolment.

`payment_health_check 14` (new, #413; run 51520221345):

| | Count |
|---|---:|
| Online orders (all courses; no Premium pass or mock-pack orders) | 35: 18 PAID, 17 CREATED |
| Learners who started a checkout / paid at least once | 14 / 11 |
| PAID orders marked by verify / by webhook | 16 / 0 (webhook rows ever: 0) |
| Razorpay status of the site's orders | 19 paid, 9 never tried, 4 tried and failed |
| Razorpay payments | 28: 17 captured UPI, 3 captured wallet, 6 failed wallet, 2 failed UPI |
| Failed: issuer declined (payment_failed) / customer timed out in UPI / gateway | 5 / 2 / 1 |
| Authorized but not captured | 0 |
| Auto-pay subscriptions created / charged | 2 / 0 |
| Error log, payments | 7 × ReadTimeout on order create (14–23 Dec, fixed by #301) |

Per day, orders created (CREATED/PAID): 14 Dec 3/4, 15 Dec 1/1, 16 Dec 0/1, 17 Dec 1/1, 19 Dec 5/1, 21 Dec 0/1,
22 Dec 1/7, 23 Dec 6/2. Failed payments: 19 Dec 3, 23 Dec 5. UPI is the main way people pay (17 of 20 captured);
wallets failed 6 times out of 9.

## Code read end to end (one-time orders)

- `POST /api/orders` (course), `/api/premium/order` (pass), `/api/mock-tests/{id}/order` (pack): Order CREATED
  + Razorpay order (`payment_capture: 1`, receipt = our id, retried only on timeouts with a receipt lookup, #301).
- Checkout: `key`, `order_id`, `amount`, `name`, `description`, `handler`, `modal.ondismiss`; no `prefill`,
  no method limits. A closed window resets the button; nothing changes server-side (the order stays CREATED,
  harmless).
- `POST /api/orders/{id}/verify`: checks the Razorpay order id matches, verifies the signature, marks PAID,
  fulfils. Already-PAID returns "paid" (idempotent for repeats). A bad signature marks the order FAILED.
- `POST /api/payments/webhook`: HMAC check (400 if bad); `payment.captured` → PAID + fulfil if not PAID;
  `payment.failed` → FAILED if CREATED; unknown orders → 200 `ignored`. Before #416, verify and the webhook could
  both fulfil (5).
- Auto-pay: `POST /api/premium/autopay` → subscription; verify checks `payment_id|subscription_id`; renewals by
  `/api/subscriptions/webhook` (idempotent, P7). Not changed.

## Reproduced on the live site (Playwright, logged out)

Desktop 1280 and iPhone 13: course page (`aws-certified-ai-practitioner-exam-prep`) and `/premium` load with no
horizontal scroll; "Log in to enroll" / "Log in to get Premium" go to `/login?next=…` as they should. iPhone: no
console errors. Desktop: the run fell in a deploy (502s on `/premium`, see 2). **Not done:** opening the Razorpay
window needs a logged-in learner, and there is no test account (creating one on the live site, or logging in
from automation through Cloudflare, wasn't in scope). No payment was made. Screenshots:
`screenshots/pay-01-course-desktop.png`, `screenshots/pay-01-premium-iphone13.png`.

## Options for the owner (recommended first)

1. **Recommended: do all of A–D.** A and B are dashboard steps; C and D are PRs ready to merge.
   - **A. Razorpay: enable UPI AutoPay on Subscriptions** (and recurring debit cards). Fixes the screenshot. No
     code change.
   - **B. Razorpay: set up the payment webhook** (URL, two events, the same secret as the server). Orders then
     complete in seconds even when the page is lost.
   - **C. #416 (payment code), merged 24 Dec:** one atomic "mark paid" (no double fulfilment); a 10-minute reconcile loop that
     completes any order Razorpay captured in the last 48 h (never older: the 19 Dec payments stay untouched);
     buy buttons that reload a stale page, retry verify, and tell a paying learner it will be confirmed instead
     of spinning. Owner: nothing in Razorpay; just merge.
   - **D. #415 (deploy config):** stable Server Action ids. Owner: add a GitHub secret
     `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (`openssl rand -base64 32`) and merge. Without the secret it changes
     nothing.
2. **Minimum: A + B only.** Fixes UPI and lets lost payments complete through the webhook. Stale pages after a
   deploy still fail to start checkout until reloaded, and a lost verify still shows a spinning button.
3. **Also, optional: fewer and gentler deploys** (not payments; not built).
   - Fewer: batch data-only PRs (mock packs, covers, course imports). The parent session started doing this on 24 Dec.
   - Gentler, cheapest first: (i) stop `restart caddy` on every deploy (only when the Caddyfile changes) and give
     Caddy's `reverse_proxy` `lb_try_duration 30s` / `lb_try_interval 1s`, so requests made during the ~10–15 s
     container swap wait and then succeed instead of getting 502; (ii) a real rolling deploy (start the new
     backend/frontend next to the old, wait for health, switch Caddy, stop the old). That needs two sets of
     containers on the VM, which is short of memory and disk. With #415 and #416 in, (i) is enough.
4. **Optional, Razorpay:** look at the failed wallet payments (Payments → filter Failed). 6 of 9 wallet payments
   failed, mostly declined by the issuer. If one wallet causes them, it can be switched off in Checkout settings.

## Tests and review of the fixes

- #416: `tests/test_payment_settlement_db.py` (5 new), full backend suite on a local migrated Postgres 16: 153
  passed, 0 skipped. Frontend `tsc` + `eslint` clean. Helper exercised at runtime. Independent review (separate
  agent): the race fix holds across processes; its findings (commit PAID with the grant, per-order isolation,
  whole window, refunds, 4xx not retried, disabled button, reload guard, auto-pay wording) were fixed.
- #415: 3 clean local `next build`s: same key → identical ids for both checkout actions; no key → different.
- #413 (merged; read-only `payment_health_check`): independent review; its 2 findings (emails from mail error
  rows could print; per-day sort across New Year) fixed before merge.
- Screenshots: logged out only (see above).

## After #416 shipped (24 Dec, 06:59 UTC deploy, run 51530720551)

- Backend healthy (`/health` ok) straight after the deploy.
- Error log, last day (run 51531998776): no `payment_reconcile` rows; total rows unchanged at 988. A clean pass is
  silent by design (it logs only when it settles an order or fails), so this shows the loop didn't fail.
- `payment_health_check 3` (run 51532002618): Razorpay reports 8 paid course orders in the window and the site has
  the same 8 PAID (all by verify), so there was nothing for the first pass to settle, and none was settled
  (0 orders marked by neither verify nor webhook). The 19 Dec payments are outside the 48 h window and untouched.
- In the same window: 5 failed payments, all wallet, all declined by the issuer (23 Dec); 9 UPI payments captured.
