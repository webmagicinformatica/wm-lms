# Test report: P2-17 student dashboard redesign (+ P2-18 Refer a friend on the dashboard)

Date: 29 Nov 2026. Screenshots: [`../screenshots/p2-17-dashboard/`](../screenshots/p2-17-dashboard/).

## How it was built

One build agent in a worktree (plan: BLUEPRINT v4 "P2-17"), then two independent reviewers in parallel
(a product designer and a senior engineer), then a fix pass; integrated on top of PR #113.

## Review findings (18) and outcome

- **Blocker**: no Refer a friend on the dashboard although it left the sidebar → fixed: a Refer a friend
  cell in the Rewards strip with live referral progress and "Share your link".
- **Important**: tracks section ignored the new "started vs touched" rule; a suggestion looked like a
  followed track; a brand-new learner saw a wall of zeros; empty band in the Continue card; locked
  career overlay hid the sample tiles; a new learner saw the upgrade card second → all fixed (tracks fill
  from started → touched → recommended with "Suggested" labels and Start this track; quiet new-learner
  Today panel; locked snapshot moved below learning for new learners; tiles visible behind a compact row).
- **Minor** (layout at low counts, cramped welcome steps, phone stacking, search pushing Resume down,
  learner-guide merge conflict) → fixed.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .`, eslint on changed files | Pass |
| Page width 1024 / 1280 / 1440 / 1536 / 1700 / 1920 px (Premium and free) | No overflow. **Found** at 1536: the header was 8 px too wide (pre-existing). **Fixed**: the name beside the avatar shows from 1700 px (it's always in the menu) |
| Premium learner | Continue card + Today panel, Career snapshot with live numbers, Your tracks, Recommended, Rewards with Refer a friend |
| Free learner | Same layout; Career snapshot blurred with one Get Premium row (no separate banner) |
| Brand-new learner (signed up via the form) | Welcome card with 3 first steps, quiet Today panel, upgrade card after the learning sections |
| Phone 390 px | No horizontal scroll |
