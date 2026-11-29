# Test report: Phase 2c release (menu, track images, labels, Azure email settings)

Date: 29 Nov 2026 (night). Items: P2-22, P2-26, P2-33, P2-34, P2-35.

| Area | Review | Integration check |
|---|---|---|
| P2-22 site menu | 4 important + 5 minor (Jobs link to a login wall for visitors, truncated titles, plain letter tiles, slow images, …) all fixed | Learn mega menu, Premium panel and phone accordion render; no overflow at 390/1280/1440; `/api/public/nav-catalog` returns all groups |
| P2-26 track images | 2 important + 5 minor (collage image sizes, hero overlap, …) fixed | Paths & tracks shows track covers, course collages and step thumbnails with real images |
| P2-34 Azure email settings | 1 important (saved key reused for a different endpoint) + 6 minor, all fixed | Active-source card and edit form (endpoint, sender, managed identity / access key) render; migration single head `e3a7c9d1f5b2` |
| P2-33 "Hiring company" | – | Job pages and copy updated; old lint error on /jobs fixed |
| P2-35 remove "Dabeer" line | – | Removed from course pages; `find_text` script (read-only) added to scan stored content on the live site |

Automated: `npx tsc --noEmit -p .`, eslint on changed files, backend import, `alembic upgrade head` all pass.
Not in this release (still building): P2-21 homepage Premium section, P2-23 Premium notifications.

## Second release: P2-21 homepage + P2-23 Premium notifications

Integrated on the release branch on 29 Nov (night). Notifications migration `e4b8c2d6f1a9` now follows the ACS
migration `e3a7c9d1f5b2` (single head); `alembic upgrade head` → `downgrade -1` → `upgrade head` pass on the
local DB. `tsc`, eslint on the changed files and the backend import pass. Homepage at 390 and 1280 px: Premium
section renders, no horizontal scroll. Per-item reports: [`p2-21-home-premium.md`](p2-21-home-premium.md);
P2-23 was reviewed (17 findings, all fixed) and checked with a 39-assertion script on a copy of local data.
