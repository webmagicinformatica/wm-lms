# Test report: buy one mock-test pack alongside Premium (MT-01..03)

Date: 22 Dec 2026 · Branch `claude/mock-pack-purchase` · Plan: BLUEPRINT v47

## What changed

- With Premium on, each published pack can also be bought on its own at **₹199** (owner decision). The new
  `sold_separately` column defaults to on, and migration `d7a3c9e1f5b2` sets every pack to ₹199.
- The rule is `pack_on_sale()`: with Premium off every pack is sold; with Premium on a pack is sold when
  `sold_separately` is on and its price is above 0. The order route, `sales_open` and the 402 wording all use it.
- The site shows the option in these places:
  - pack page: a secondary **Buy just this mock test · ₹199** under Get Premium, in the same card, plus a FAQ entry;
  - "Practice for …" card: a quiet link to the pack page;
  - readiness result: one line under the Premium prompt;
  - catalog: "or ₹199 on its own".
- Admin: the price is shown again while Premium is on, with a **Sold alone** switch (list) and an **Also sell on its
  own** tick box (pack page).

## Checks

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint src` | Clean |
| Backend import, Alembic up/down/up, one head (`d7a3c9e1f5b2`) | OK |
| `pytest` (with `TEST_DATABASE_URL`) | 123 passed |
| `tests/test_mock_pack_sale_db.py` | See the list below |
| Playwright, pack page + admin (desktop 1366 and iPhone 13) | 20 of 20 |
| Playwright, course card link lands on `#buy` | 8 of 8 |
| Playwright, catalog and readiness result | 4 of 4 |
| No horizontal scroll on any page checked, desktop and phone | Yes |

`test_mock_pack_sale_db.py` covers:
- `sales_open` and the ₹199 price;
- the 402 offers buying;
- the order is created at ₹199, and a retry reuses the open order;
- switching the pack off gives 409 and the Premium-only 402;
- a ₹0 price isn't sold;
- verify refuses a signature for another Razorpay order;
- the right payment gives `purchased` access and the exam starts;
- a repeat verify doesn't fulfil the order twice;
- a second purchase gives 409.

Checkout locally: Razorpay keys aren't set, so clicking Buy shows "Couldn't start checkout. Please try again." The
button then resets. This is the expected local result; the real checkout runs on the live site.

## Independent review (findings and fixes)

1. **High, existed before this change: `/api/orders/{id}/verify` didn't check that the Razorpay order ID matched the
   order.** Someone could pay for one item and then reuse that payment's valid signature to mark a different order
   as paid. **Fixed**: verify now refuses a mismatched ID with 400. An order that is already paid returns without
   being fulfilled again. The same check was added to cart checkout verify, which Premium uses.
2. Admin text still said packs weren't sold one by one (pack page, Site features). **Fixed.**
3. The readiness result, catalog and FAQ didn't mention the single-pack option. **Fixed**: added the line, the note
   and a FAQ entry. The certification page is left as it is, because it links to the pack page.
4. A blank price field saved ₹0. **Fixed**: a blank field keeps the saved price, and a warning shows if a pack is
   on sale at ₹0.
5. Two tabs could create two charges for one pack. **Fixed**: the learner's open order from the last 30 minutes is
   reused.
6. Tests were missing for verify and access. **Added** (listed above).

## Screenshots

`screenshots/mt-*.png`:
- `desktop-pack-learner`, `phone-pack-learner`: the pack page, with Premium first and the single pack under it;
- `phone-pack-visitor`: a visitor sees a login link;
- `phone-course-card`: the course card;
- `admin-list`, `admin-detail`: the admin pages;
- `desktop-catalog`: the catalog;
- `phone-readiness-result`: the readiness result.

The iPhone screenshots use Playwright's iPhone 13 emulation in Chromium.
