# CP-01..04: Buy a whole career path once (2 Jan 2027)

Plan: BLUEPRINT v108. Branch `claude/path-purchase`. Everything ran on a local copy (Postgres 16, the nine career
paths as the public catalog shows them, made-up learners). Razorpay's order creation was faked; **no real payment was
made, and nothing has been checked on the live site yet** (CP-05).

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint`, `next build` (production) | clean |
| Backend import, migration `c4f1a7d9e2b6` up, down, up | ok, one head |
| Full backend suite, with 23 tests in `test_path_purchase_db.py` | 234 passed |
| `update_learning_path forward-deployed-engineer` dry run and `--apply` (local) | price and FAQs set, courses unchanged |
| Playwright on the production build, desktop 1360 and phone 390, dark and light | 34 of 34 in each theme |

Playwright covered: visitor sees ₹799 and goes through login; buying on a phone with the real signature check; closing
the payment window; ₹129 credit making the price ₹670; the ₹0 claim; the owned page; My Learning with coming-soon
courses; the admin Price tab, Orders, Undo (11 courses removed, path for sale again) and the order note; no horizontal
scroll on any page; no server errors. In the first light-theme run one check missed and its output wasn't kept; the
rerun passed all 34.

## Independent review (a different agent, three passes)

- **First pass:** 8 findings, fixed. The serious ones: a refunded buyer could keep courses through a ₹0 order, refunded
  money could still discount another path, a refunded course could count twice, a retry after a failed payment could
  open a second payable order.
- **Second pass:** 5 follow-on findings, fixed. **Third pass:** no blockers.
- **Left open (CP-07):** a *partial* refund made in Razorpay isn't recorded on the site, so revenue and credit keep the
  full amount. It needs a learner to buy a course in one tab while paying for its path in another.

Screenshots: [`cp-path-purchase/`](cp-path-purchase/).
