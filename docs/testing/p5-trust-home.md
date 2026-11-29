# Test report: P5-01..P5-05 trust claims, brand instructor, homepage

Date: 29 Nov 2026. Branch `wip/p5-trust-home`. Screenshots:
[`../screenshots/p5-trust-home/`](../screenshots/p5-trust-home/) (1280 and 390 px, light and dark).

## What was built

| Item | Result |
|---|---|
| P5-01 One learner count | New `homepage_settings` singleton (default **10K+**), edited in Settings → Website & SEO → Homepage. Used by the homepage hero, footer stats (`{learners}` placeholder; migration rewrote the stored "10K+ Learners"), contact page, talk-to-advisor page and About page (all said 5,000+). See "Review fixes" for the corrected grep. |
| P5-02 Trust items | Rating line (value, count, source, on/off), alumni logos (heading, which logos, on/off) and testimonials (on/off, heading; reviews still managed in Google Reviews) all come from the same record. Footer "Average Rating" stat uses `{rating}` and disappears when the rating line is off. |
| P5-03 Brand instructor | Public catalog `instructor_name` / `instructor_display_name` are always "WebMagic Informatica team" (course list, detail, featured, paths, certifications). Course hero byline, course sidebar "Your instructor" card (logo or cloud mark, bio, YouTube link), course cards and a compact block under the lesson/quiz/lab course content. YouTube link defaults to `YOUTUBE_SUBSCRIBE_URL` via `/yt?from=course` / `from=lesson` (new "course" placement counted). |
| P5-04 Only what exists | Homepage "Follow a path" tiles need ≥1 published course (no "Coming soon"); footer topic links kept only when a category of that name/slug (or `category_id`) has published courses, and then open the filtered catalog; Learning Paths / Certification Tracks footer links hidden while empty; cart icon only while the cart has items. |
| P5-05 Homepage meta + mock-ups | Title "Cloud, DevOps & AI Courses and Mock Tests \| WebMagic Informatica" (also the layout default; no "Live Online Training"), new description. Hero course-player mock-up and the sample certificate use the published course with the most lessons among the first three of Popular courses (links to it); generic copy when there are none. |

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on every changed frontend file | Pass |
| Backend `python -c "import app.main"` | Pass |
| Migration `f1c3a5e7b9d2` up / down / up on a scratch copy of the dev DB | Pass; footer stats became `{learners} Learners` / `{rating} / 5` and were restored on downgrade |
| API checks (script, 14/14) | Public GET with defaults; admin GET anonymous → 401; PUT as learner → 403; rating 9 → 422; `javascript:` link → 422; blank learner count → 422; valid PUT de-duplicates logos and drops unknown keys; reset to defaults; course list/detail/featured show only the brand; category counts endpoint; footer placeholders |
| Footer with categories DevOps (1 course) and Kubernetes (0) | "DevOps" kept and points to `/courses?category_id=…`; Cloud, Kubernetes, Security, AI / ML hidden |
| Rendered pages (curl) | Homepage title/description; hero chip "4.8 from 230+ Google reviews · 10K+ learners"; contact "Helped 10K+ learners"; footer "10K+ Learners", "4.8 / 5"; course page shows the brand twice and no "Admin"; hero mock-up "Intro to Python"; certificate "Intro to Python" |
| Playwright, 6 pages × 1280/390 × light/dark (24 shots) | No horizontal scroll (scrollWidth − innerWidth = 0 everywhere), no page errors |

The dev overlay's "1 Issue" is the existing root-layout hydration warning from the theme script (tracked as
P5-10), not from this change.

## Notes

- Self-reviewed in the build stream; the independent review is done by a different agent when the
  orchestrator integrates this branch.
- Empty learning paths are still listed in `sitemap.xml` (their pages exist and show planned courses); only
  browsing surfaces hide them.
- Footer links to pages that don't exist (incl. "Our Instructors") are now filtered out; see "Review fixes".

## Review fixes (second pass, 29 Nov)

The first report wrongly said the grep for `5,000+` found nothing: `frontend/src/app/about/page.tsx` still had
"5,000+ Students Enrolled" and a fixed "4.8/5 · 230+ Google Reviews". Corrected and re-checked.

| Finding | Fix | Verified |
|---|---|---|
| About page hardcoded learner count and rating (blocker) | `AboutPage` is async, reads `getHomepageSettings()`: "10K+ Learners" from `learner_count`; rating tile built from `rating_value` / `rating_count` / `rating_source`, dropped when `!hasRating` (grid goes to 3 columns). "2,000+ Certified Students" and "8+ Years Teaching" kept as is for the owner to confirm | Re-ran `grep -rnE "[0-9][0-9,.]*[kK]?\+ ?(learners\|students\|reviews\|years\|countries)\|[0-9]\.[0-9] ?/ ?5\|5,000\|230\+\|10K"` over all of `frontend/src` (incl. `app/`): only the defaults in `lib/homepage-settings.ts`, comments and admin help text remain. Rendered `/about`: "10K+ / Learners", "4.8/5 / 230+ Google reviews", no "5,000+" |
| Staff names on lesson discussion replies | `CommunityPostRead.from_post` sets `author_name` to `BRAND_INSTRUCTOR_NAME` for ADMIN/INSTRUCTOR authors; `author_role` kept for the badge; learners unchanged; admin moderation view (`from_post_admin`) keeps real names | API: student post "Sam Student STUDENT", admin reply "WebMagic Informatica team ADMIN" (create and detail). Screenshot `lesson-discussion-390-light.png`; "Ada Admin" not on the page |
| Footer links to missing pages | `KNOWN_ROUTES` allowlist in `site-footer.tsx` (top-level `src/app` routes); any `/…` footer or legal link outside it is dropped. External links untouched | Rendered footer: none of /tutorials, /guides, /cheat-sheets, /ebooks, /tools-templates, /faq, /instructors, /testimonials, /partner; no "Our Instructors" (Playwright text check on every shot) |
| `fillTrustTokens` regex fallback | Removed; only `{learners}` / `{rating}` are replaced | tsc, eslint; footer still shows "10K+ Learners" from the migrated placeholder |
| Downgrade restored seed values | `downgrade()` reads `learner_count` / `rating_value` from `homepage_settings` first (defaults if empty) | Scratch DB: set 12K+ / 4.9, downgrade → footer "12K+ Learners", "4.9 / 5"; up again → placeholders |
| Public GET inserted a row | Reads ordered by `id`; public and admin GET never write (missing row → defaults, id all-zero); admin PUT creates the row if missing | Deleted the row: public GET returned defaults and the table stayed empty; PUT created exactly 1 row and the public GET returned it; row restored |
| Homepage extra detail calls; chip to empty #reviews | Hero course picked from the list data (most lessons of the first three) so only one detail call, skipped in live mode; it runs in parallel with the reviews fetch (`getReviewGridData`, passed into `ReviewGrid`). Chip links to `#reviews` only when there are reviews, else `#courses` | tsc, eslint; homepage renders the mock-up with the same course |

Not done here: phones still fetch the one hero detail call (the server can't tell the viewport; the mock-up is
CSS-hidden under `lg`). The owner still needs to confirm "50+ Countries" (footer), "2,000+ Certified Students"
and "8+ Years Teaching" (About) and the alumni logo list; tracker/blueprint rows are left to the integrator.

| Check (second pass) | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on changed files | Pass |
| `python -c "import app.main"` | Pass |
| Migration up / down / up on scratch DB `p5fix_scratch` (copy of dev DB, dropped after) | Pass |
| Playwright: about, home, footer × 1280/390 × light/dark (12 shots) + lesson discussion 390 | scrollWidth − innerWidth = 0 everywhere, no page errors |
