# Test report: Pricing page and Premium wording (SR-01..02)

Date: 23 Dec 2026 · Branch `claude/site-review-fixes` · Plan: BLUEPRINT v48 · From the website review (P9-05)

## What changed

- **`/pricing`** now shows what's sold, using live prices:
  - Premium (monthly auto-pay or one year);
  - one course (from the lowest live price);
  - one mock test (the lowest on-sale price above ₹0);
  - what's free;
  - a FAQ.

  The old Trial and Standard ₹800 cards are gone. A learner still on an old plan sees a note with the plan's end date
  and a contact link. The page returns 404 only while the store is closed.
- **`premiumPrice()`** writes Premium's price the same way everywhere: "₹499/month" while auto-pay is offered,
  "₹499 / 30 days" when it isn't. It's used in every upgrade prompt, the header, the dashboards and the Premium share
  image.
- **Leftovers removed:**
  - the dormant "Unlock with a subscription" card on course pages;
  - "Upgrade to Premium" links that went to `/pricing` now go to `/premium`;
  - the admin help text no longer says the old plans are on `/pricing`.

## Checks

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint src` | Clean |
| Playwright, auto-pay offered (the live setup): desktop and iPhone 13, visitor and learner | 42 of 42 |
| Playwright, auto-pay not offered (30-day pass wording) | 40 of 40 |
| 320 px phone, `/pricing` and a course page: status 200, no sideways scroll | Pass |

Each run checks:
- no old plans on the page;
- the right Premium price phrase;
- the yearly price and saving;
- one mock test at ₹199 and one course "from ₹…";
- the links: Get Premium goes to `/premium?from=pricing`, and start free goes to sign-up or the readiness check;
- the FAQPage JSON-LD;
- no sideways scroll;
- no page errors;
- the pack page's "Get Premium · ₹499/month".

## Independent review

10 findings, none high.

**Fixed:**
1. The old-plan note depended on the Subscriptions switch, and its link went to a profile that can't manage the plan
   while Premium is on. It now always shows, with the end date and a contact link.
2. Links still pointed at the old plans: the course page's subscription card (removed), the ask-instructor upgrade
   link (now `/premium`), and the admin help text (updated).
3. A ₹0 pack could show as the mock-test price. Packs priced 0 are now skipped.
4. With "All courses free" on, the copy promised "one-time". The course card and FAQ now say it's free.
6. Safari showed a second arrow on the FAQ. The default marker is now hidden.
7. The price boxes were cramped at 320 px. They now stack below 360 px, with smaller text on phones.
9. A code comment had been misplaced in `premium-status.ts`. Moved back.

**Not changed:**
- (5) The lowest course price reads only the first 100 courses. There are 16 today.
- (8) The FAQ rich result: Google limits it to some sites, but the markup is harmless.
- (10) A cancelled old plan still shows until its end date. That's correct: the plan does run until then.

One review claim was wrong: it said the Subscriptions switch is off in production. It's on, because the old
`/pricing` page loaded, and that page returns 404 when the switch is off. The fix doesn't depend on the switch either
way.

## Screenshots

`screenshots/sr-pricing-*.png`:
- `autopay-desktop-visitor`: desktop, signed out;
- `autopay-phone-learner`: phone, signed in;
- `pass-desktop-learner`: the 30-day pass wording;
- `320`: a 320 px phone.
