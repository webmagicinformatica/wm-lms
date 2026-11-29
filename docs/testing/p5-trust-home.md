# Test report: P5-01..P5-05 trust claims, brand instructor, homepage

Date: 29 Nov 2026. Branch `wip/p5-trust-home`. Screenshots:
[`../screenshots/p5-trust-home/`](../screenshots/p5-trust-home/) (1280 and 390 px, light and dark).

## What was built

| Item | Result |
|---|---|
| P5-01 One learner count | New `homepage_settings` singleton (default **10K+**), edited in Settings → Website & SEO → Homepage. Used by the homepage hero, footer stats (`{learners}` placeholder; migration rewrote the stored "10K+ Learners"), contact page and talk-to-advisor page (both said 5,000+). No hardcoded copies left (`grep` for `5,000+`, `10K+`, `230+`, `4.8` in `frontend/src` and `backend/app`: only defaults in the settings model, lib and migration). |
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
- The footer "Our Instructors" and other company links are unchanged (admin-managed in Footer).
