# Checkout: Razorpay ReadTimeout (RZ-01..03), 23 Dec 2026

## The alert

"Server error alert": `ReadTimeout` on `POST /api/orders`, in `services/razorpay_client.py: request`, first seen
14 Dec 2026 4:00 PM IST, last seen 23 Dec 2026 4:44 PM IST, 7 times.

Live error log (Actions → Show error log, 12 days, run 51321694400): the only Razorpay errors are those 7, all
`HTTPSConnectionPool(host='api.razorpay.com'): Read timed out. (read timeout=20)`, all from the single-course
"Buy" path (`payments.py _create_course_order` → `create_order`). Nothing from Premium, mock tests or the cart.

## Cause

1. **No retry.** `create_order` made one attempt. A read timeout went up as an unhandled exception: a 500, and
   the buyer saw "Couldn't start enrollment. Please try again."
2. **Long wait on a dead connection (most likely trigger).** The Razorpay client is one long-lived
   `requests.Session`, so it reuses pooled keep-alive connections. On a low-traffic site a connection often sits
   idle for minutes between purchases; Azure's network silently forgets idle TCP flows after about 4 minutes, and
   a request written to such a socket gets no answer at all, so it waits out the full 20 s read timeout. The
   pattern fits: rare, spread over days, always a read timeout and never a connect error. (Razorpay having slow
   moments is the other possible cause; the fix covers both.)
3. **The wait blocked the server.** The SDK is blocking and was called straight from an `async` route, so for up
   to 20 s every other request on that worker waited too.

Order creation was already tagged with our own id as Razorpay's `receipt`, but Razorpay doesn't refuse a second
order with the same receipt, so a blind retry could have created two orders for one checkout.

## Fix

- `razorpay_client.py`: timeouts `(4, 6)` s; a pooled connection idle over 60 s is closed before the next call;
  `create_order` retries **only** timeouts and connection errors, up to 3 attempts within a 24 s budget (inside
  the checkout button's 30 s limit), and **before each retry looks up the order by receipt** (amount, currency and
  status `created` must match) and reuses it, so one checkout never gets two orders. A failed lookup still retries
  (an unpaid duplicate order is harmless: nobody is sent to pay it). Other errors (4xx, 5xx, bad data) are not
  retried. The SDK's own retry stays off.
- `create_order_async` (thread) is used by every async caller: course and classroom orders, cart checkout, mock
  test packs, Premium passes.
- When every attempt fails: `RazorpayUnavailable` → `main.py` answers **503** `{"detail": "Payment service is
  slow, please try again.", "code": "payment_provider_slow"}` and still logs it to the Error log (source
  `razorpay`). The course, Premium and mock-test checkout actions show that text
  (`frontend/src/lib/payment-errors.ts`); other 5xx keep their generic message.
- No change to prices, amounts or the payment flow: same order data, same verify and webhook paths.

## Did anyone pay without being enrolled?

By the code path, no: when `create_order` timed out, the API returned before sending any Razorpay order id to the
browser, so the payment window never opened and nothing could be charged. The single-course order row was
flushed, not committed, so it rolled back; no half-made order was left.

To confirm on real data, the read-only admin script `payment_reconcile_check` compares Razorpay's captured
payments with the site's orders, cart checkouts and auto-pay charges, lists paid course orders with no enrolment,
and counts checkouts that never got a Razorpay order. It prints counts and dates only. Result on the live site:
see "Live check" below.

## Tests

| Check | Result |
|---|---|
| `tests/test_razorpay_client.py` (new, 17 tests, Razorpay mocked): success without lookup; read timeout then success; retry reuses the order found by receipt; lookup ignores other receipts, amounts, currencies, paid orders; failed lookup still retries; 3 attempts on connection errors then `RazorpayUnavailable`; time budget stops after 2 read timeouts (< 30 s); 4xx/5xx, certificate, proxy and other errors not retried; worst case under 30 s; async wrapper; session timeout and idle reset; API returns 503 + message and logs it | pass |
| Full backend suite locally (DB tests need CI Postgres) | 75 passed, DB tests skipped locally; CI runs them |
| `test_premium_autopay.py::test_razorpay_calls_have_a_timeout` updated to the new `(4, 6)` | pass |
| `python -c "import app.main"`, script import, pyflakes | pass |
| Frontend `tsc --noEmit`, `eslint` on the changed files | pass |
| Migrations | none in this change |
| Screenshots | not taken: no layout change, only the text of the existing error line under the buy button |
| Independent review | see below |

## Independent review

A separate agent reviewed the diff and found nothing blocking. It checked the SDK call path of the receipt lookup,
that no double order or charge is possible, thread safety of the shared session and idle reset, that the 503
handler wins over the generic 500 one, that all 5 callers are async, and that the script prints no personal data.
Fixed after review:
- the retry budget now counts connect time too (read 6 s, lookup (3, 3)), so the worst case is about 23 s, under
  the button's 30 s
- certificate and proxy errors are no longer retried
- the script rejects a bad days argument

Left as is: the old cart checkout (`createCartCheckoutAction`) still shows its generic message. Cart, monthly plans
and classrooms are switched off; the live buy buttons (course, Premium, mock test) all show the new text.

## Live check

23 Dec, after the #301 deploy (deploy run 51328848013): `payment_reconcile_check 30` (run 51330055647), 23 Nov to
23 Dec:

| Check | Result |
|---|---|
| Razorpay captured payments | 21 |
| Matched to a PAID order on the site | 18 |
| Premium auto-pay charges | 0 |
| **Paid at Razorpay, order not PAID on the site** | **3, all on 19 Dec 2026** |
| Paid course orders with no enrolment | 0 |
| Razorpay rows CAPTURED whose order isn't PAID | 0 |
| Cart checkouts that never got a Razorpay order | 0 |

The 3 are **not** caused by the ReadTimeouts. Each has a Razorpay order the site created and sent to the browser,
so order creation worked; the payment was then captured, but neither the browser's verify call nor the webhook
marked the order PAID. Not looked into further and nobody's enrolment changed: tracker RZ-04 is waiting on the
owner.
