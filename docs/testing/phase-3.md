# Test report: Phase 3 · Admin clarity (P3-01, P3-02, P3-03)

Date: 29 Nov 2026. Screenshots: [`../screenshots/phase-3/`](../screenshots/phase-3/).

## How it was built

Three parallel streams in worktrees with clear ownership (Premium area / access rule / navigation), each
reviewed independently and fixed; a docs agent rewrote the admin guide. Merged onto `main` after #116
(one docstring conflict and the admin guide resolved by hand).

## Review findings and outcome

| Stream | Findings | Outcome |
|---|---|---|
| P3-01 Premium area | 2 important (Members could show an old cancelled pass instead of the latest one; dates in two timezones), 7 minor (search-aware counts, 422 messages, safer return URLs, old help text) | 8 fixed; the docs merge conflict was resolved at integration |
| P3-02 One rule | 1 important (comments/HANDOFF described the separate checks wrongly), 2 minor (duplicate pass query) | All fixed; no behaviour change beyond unifying "is Premium" |
| P3-03 Menu | 2 important (tab merge conflict with P3-01; palette entry to the old URL), 2 minor | All fixed (branch rebased onto P3-01) |

## Integration checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .`, eslint on changed files, backend import | Pass |
| No leftover `has_premium_access` / `/api/me/premium-access` in code | Confirmed |
| Premium gating by role: CV, interviews, `/api/premium` | Premium learner 200/active, free learner 402/inactive, admin 200/active |
| Free learner opens an enrolled lesson | Opens; Ask AI 🔒 and Jobs tabs present |
| Admin: Premium → Members / Plan & prices / Revenue; Settings hub; sidebar groups | Render correctly at 1280; Members works at 390 |
| Old URLs `/admin/subscriptions`, `?tab=plans`, `/admin/subscription-plans` | Redirect (via login for signed-out) |

## Notes

- API rename: `has_premium_access` → `is_premium`; `/api/me/premium-access` → `/api/me/old-plan-perks`
  (all frontend callers updated in the same change).
- Instructors no longer count as Premium in admin lists (one rule: an active, unexpired pass, or an admin).
