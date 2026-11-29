# Test report: Phase 5 growth items (P5-06 to P5-10)

Date: 29 Nov 2026. Branch `wip/p5-growth`. Screenshots: [`../screenshots/p5-growth/`](../screenshots/p5-growth/)
(desktop 1280 px and phone 390 px, light and dark).

Local setup: backend on :8413 against a scratch copy of the local database (`p5growth`, migrated to the new head),
frontend on :4413 (`next dev --webpack`, and `next build --webpack && next start` for the timing runs).

## What was built

| Item | Summary |
|---|---|
| P5-06 Old URLs | `lib/legacy-redirects.ts`, called first in `proxy.ts`: 301 from old WordPress/LearnPress addresses to the closest live page. `/location/...` → `/courses`; `/course/<slug>` → `/courses/<slug>`; course categories, `/lp-courses`, `/product`, `/training`, `/shop` → `/courses`; `/category`, `/tag`, `/author`, dated posts, feeds → `/blog`; `/about-us` → `/about`, `/contact-us` → `/contact`, terms/refund/privacy variants, `/my-account` and `/lp-profile` → `/student`, `/wp-login.php` and `/wp-admin` → `/login`, `/page/N` → `/`. Case-insensitive; `utm_*` parameters kept, other query strings dropped. |
| P5-07 WhatsApp share | `components/share/whatsapp-share.tsx` (plain `wa.me` link, no script; shared URL tagged `utm_source=whatsapp&utm_medium=share`). Course page: "Know someone who'd like this course?" card (WhatsApp + Copy link) under the reviews. Notify-me success box: "Learning with friends? Let them know too." After a learner reviews a course: share next to Edit review. |
| P5-08 Caching | `lib/public-fetch.ts` (`publicFetch`, `visitorFetch`) and `lib/public-cache.ts`: public catalog data cached 5 minutes under tag `public-data`; per-user data stays live; admin and course-editor writes through `apiFetch` expire the tag at once. Details in HANDOFF "Known gotchas". |
| P5-09 Course reviews | New `course_reviews` table (migration `f1c5a7d3e9b2`), `routes/course_reviews.py` (public list with average and per-star counts; learner get/save, only after every lesson is complete; admin list/moderate/delete), course-page prompt (`course-review-prompt.tsx`), public "Learner reviews" section (`course-reviews.tsx`), admin **Ratings & Reviews → Course reviews** tab, sidebar badge and dashboard attention item for pending reviews, "Rate this course" link in the certificate celebration. Lesson ratings were kept as they are (they are per lesson and feed the catalog-card stars); a whole-course review needed its own row with a moderation status. |
| P5-10 Leftovers | Hydration warning fixed (cause below); Enrollments heading; COMMERCE_TABS was already removed in P3-03 (no references left, checked). |

### The hydration warning (P5-10)

Reproduced on `next dev`: "A tree hydrated but some attributes of the server rendered HTML didn't match". AdSense's
`adsbygoogle.js` inserts its own `show_ads_impl.js` `<script>` (not async) before the first script in the document
while the page loads. React then hydrated the layout's inline theme `<script>` against that injected element, and
the JSON-LD script against the theme script. Fix: no inline React script in `<head>`; the theme script and the
Organization JSON-LD now open `<body>` (the theme script still runs before anything paints). After the fix: no
console errors on `/`, `/courses`, `/courses/intro-to-python`, `/certifications`, logged out and as a student, light
and dark.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on all changed frontend files | Pass |
| Backend import (`import app.main`) | Pass |
| Alembic upgrade → downgrade -1 → upgrade on the scratch database | Pass (`e4b8c2d6f1a9` → `f1c5a7d3e9b2`) |
| `next build --webpack` | Pass |
| Phone 390 px, every screenshot: horizontal overflow | 0 px everywhere |
| Console errors on the screenshot pages | None |

### API (course reviews)

| Call | Result |
|---|---|
| `GET /api/catalog/courses/intro-to-python/reviews` | `4.7`, 3, `[0,0,0,1,2]`, authors `Sam S.`, `Fiona F.`, `Ada A.` (first name + last initial only) |
| Unknown slug / `limit=21` | 404 / 422 |
| `GET /api/student/courses/{id}/review` without a token | 401 |
| Learner who hasn't finished: GET / PUT | `eligible: false` / 403 "Finish every lesson of this course to review it." |
| PUT rating 6 / review of 1,001 characters | 422 / 422 |
| PUT unchanged text and rating on an approved review | stays APPROVED |
| PUT edited text (with surrounding spaces) | PENDING, text trimmed; public count drops from 3 to 2 until approved |
| Admin list as a student | 403 |
| Admin list `status=PENDING`, badges | total 1, `pending_count` 1; `course_reviews_pending: 1` in `/api/admin/dashboard/badges` |
| PATCH bad status / hide / approve / unknown id | 422 / 204 / 204 / 404 |
| Public after approving the edit | `4.3`, 3 |

### UI flow

| Step | Result |
|---|---|
| Student finishes every lesson → course page | "You finished the course! How was it?" card above the skills teaser; Submit disabled until a star is chosen; stars work with mouse, touch and arrow keys (radio group) |
| Submit (5 stars + text) | Card turns into "Your review · Waiting for approval" with the text, Share on WhatsApp and Edit review |
| Admin → Ratings & Reviews → Course reviews | Pending filter by default with count; sidebar badge 1; Approve shows "Review approved. It's now on the course page." |
| Logged-out course page right after approving | "3 reviews" (was 2): the admin write expired the cached course data, no 5-minute wait |
| Coming-soon course → Notify me | Success box with "Learning with friends? Let them know too." and Share on WhatsApp |
| `wa.me` link text | `Check out "Intro to Python" on WebMagic Informatica: a self-paced course with hands-on labs and a certificate. https://webmagicinformatica.com/courses/intro-to-python?utm_source=whatsapp&utm_medium=share` |
| Phone fix found while testing | "Share on WhatsApp" wrapped onto two lines inside the review card at 390 px; buttons now never wrap their text and drop to their own row instead |
| Light mode fix found while testing | Empty per-star bars were invisible on white; the track is now `foreground/10` |

### Old URLs (P5-06), `curl` against the dev server

The local database has no visit or 404 data (`site_page_views`, `site_visitors` empty; `app_error_logs` only has
upload errors), so the rules cover the WordPress/LearnPress address patterns the old site used plus the
`/location/...` pages named in the growth plan. Production's top-pages list (site_stats workflow) is the place to
spot any others.

| Old address | Result |
|---|---|
| `/location/devops-training-in-bangalore` | 301 → `/courses` |
| `/location/aws-training-in-pune/` | 308 (Next's trailing-slash rule) → 301 → `/courses` |
| `/Location/Azure-Training-In-Hyderabad/` | → `/courses` (case-insensitive) |
| `/course/intro-to-python/` | → `/courses/intro-to-python` |
| `/course-category/cloud/`, `/lp-courses/`, `/product/aws-combo/`, `/training/devops/` | → `/courses` |
| `/category/news/`, `/tag/aws/`, `/author/admin/`, `/2021/05/some-post/`, `/feed/` | → `/blog` |
| `/page/3/` | → `/` |
| `/about-us/`, `/contact-us`, `/terms-and-conditions/` | → `/about`, `/contact`, `/terms-of-service` |
| `/my-account/`, `/lp-profile/sam/` | → `/student` (then login if signed out) |
| `/wp-login.php`, `/wp-admin/` | → `/login` |
| `/location/aws-training-in-pune/?utm_source=google&fbclid=x` | → `/courses?utm_source=google` |
| Live pages `/courses`, `/courses/intro-to-python`, `/about`, `/blog`, `/contact`, `/login` | 200, untouched |

Addresses with a trailing slash take two permanent hops (Next's own 308 that removes the slash, then our 301).
Search engines follow both; collapsing them would mean turning off Next's trailing-slash handling site-wide, which
wasn't worth the risk.

### Time to first byte (P5-08)

Production builds (`next build --webpack && next start`) of the commit before this work and of this branch, same
machine, same database, anonymous visitor, median of 10 requests after 2 warm-ups. The local API answers in a few
milliseconds, far faster than production (the Next server calls the API on Azure), so the second table adds a
fixed 80 ms to every API call through a small delaying proxy to imitate that round trip.

**Local API, no added delay**

| Page | Before | After | API calls per page view, before → after |
|---|---|---|---|
| `/` | 94 ms | 38 ms | 12 → 2 (mock tests and events stay live) |
| `/courses` | 32 ms | 18 ms | 6 → 0 |
| `/courses/intro-to-python` | 37 ms | 29 ms | 9 → 0 |
| `/certifications` | 36 ms | 19 ms | 7 → 1 (mock tests stay live) |
| `/learning-paths` | 40 ms | 15 ms | 6 → 0 |

**80 ms per API call (closer to production)**

| Page | Before: first byte / full page | After: first byte / full page |
|---|---|---|
| `/` | 377 / 382 ms | 154 / 155 ms |
| `/courses` | 280 / 282 ms | 12 / 13 ms |
| `/courses/intro-to-python` | 276 / 568 ms | 15 / 17 ms |
| `/certifications` | 281 / 282 ms | 12 / 145 ms |
| `/learning-paths` | 278 / 280 ms | 12 / 14 ms |
| Signed-in student, `/courses` | 468 / 469 ms | 327 / 328 ms |
| Signed-in student, `/courses/intro-to-python` | 450 / 455 ms | 313 / 439 ms |

Logged-out visitors (search and WhatsApp traffic) get the biggest gain. Signed-in pages still wait on the personal
calls (`/api/auth/me`, then the cart, then Premium status, in the header); making those parallel would be the next
step.

## Not covered / follow-ups

- The independent review by a second agent wasn't run inside this stream (no reviewer agent available here); it
  should happen at merge.
- Marking the last lesson done locally returned a 500 from certificate issuing (no Azure Storage connection string
  on this machine). Progress was saved; this happens on any local setup without storage and isn't from this work.
- No production 404 data was available locally; check the site_stats top pages after deploy for old addresses the
  rules don't cover yet.

## Review fixes (second pass)

An independent review found 3 important and 7 minor issues. All were fixed or handled as below. Screenshots for this
pass are the `fix-*` files in [`../screenshots/p5-growth/`](../screenshots/p5-growth/).

| Finding | What changed |
|---|---|
| Important: migration `f1c5a7d3e9b2` shares `down_revision = e4b8c2d6f1a9` with `wip/p5-trust-home` and `wip/p2e-mock-premium` | Can't be fixed on this branch alone, because it depends on which branch merges first. **Merge checklist:** whichever branch lands second rebases and points its migration's `down_revision` at the revision already on `main` (or adds an `alembic merge` revision). Then `alembic heads` must show exactly one head, and `alembic upgrade head` must pass on a scratch copy of the database before the merge deploys. If p5-trust-home lands first, switch any new public catalog reads it added in the shared files (layout, home page, header, footer, review grid, course page) from `apiFetch` to `publicFetch`. |
| Important: `public_name()` published emails and usernames | Rewritten. An email becomes its first word before the `@` ("fiona.free@gmail.com" → "Fiona"). Titles (Dr, Mr, Mrs, Ms, Prof, ...) are dropped. Anything other than letters, spaces, apostrophes and hyphens is removed. A single word is capped at 20 characters. Nothing usable left → "Learner". 21 unit cases in `backend/tests/test_public_name.py` cover an email, a single token, a title prefix, empty/None and junk, plus a check that no `@` ever leaks. The admin list now shows "shown publicly as ..." next to the real name and email (`public_author` in the admin API). |
| Important: old LearnPress lesson/quiz URLs reached the lesson page and hit the error boundary with HTTP 200 | New rule ahead of the others: `/courses/<slug>/(lessons\|quizzes\|lesson\|quiz)/<non-UUID>` → 301 `/courses/<slug>`. The lesson, quiz and lab pages (and their metadata) call `notFoundUnlessUuid()` (in `lib/curriculum-metadata.ts`), so any other non-UUID ID is "Page not found" instead of an API 422. |
| Minor: share text promised labs and a certificate | Neutral text: `Check out "<title>" on WebMagic Informatica, a self-paced online course:` |
| Minor: odd `/course/...` paths 404'd; `?ref=` dropped by redirects | Catch-all `/course(/…)` → `/courses` after the slug rule. `ref` is copied along with `utm_*`, so the referral cookie is set on the landing page. |
| Minor: a 4.5 average showed 5 stars | `StarRow` draws each star filled to the exact fraction (4.5 → four and a half). The aria label gives the value to one decimal. |
| Minor: the badge on Ratings & Reviews opened the Lesson ratings tab | `AdminNavItem.badgeHref`: while course reviews are pending, the item links to `/admin/ratings/courses?status=PENDING`. |
| Minor: pasted head scripts in `<head>` could bring back the hydration warning | **Reproduced** in `next dev` with a GA snippet (gtag.js + inline config + a verification `<meta>`) saved in SEO settings: "whitespace text nodes cannot be a child of `<head>`. This will cause a hydration error." Fix: `splitHeadSnippets()` in `layout.tsx` keeps only elements (whitespace and comments dropped). `<meta>`/`<link>` stay in `<head>`, and `<script>` tags open `<body>` after the theme script and JSON-LD. Re-checked on `/`, `/courses` and `/courses/intro-to-python`: no hydration messages, `gtag` is defined, the verification meta is in `<head>`, and React hoists the async gtag.js loader into `<head>` itself. |
| Minor: "Review course" (study again) next to "Your review" | The hero button belongs to another stream, so it is unchanged. The new card is now titled **Rate this course** ("You finished every lesson. How was it? ..."). Once saved it reads **Your rating** with an **Edit rating** button. Renaming the hero CTA to "Revisit course" at 100% is left for the stream that owns the hero. |
| Minor: Notify-me share link used `window.location.origin` | The course page passes `shareUrl={`${getSiteUrl()}/courses/${slug}`}` into `NotifyMeForm`, the same as the review prompt. |

### Checks (second pass)

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | Pass |
| eslint on the 16 changed frontend files | Pass |
| Backend import | Pass |
| `python -m tests.test_public_name` | Pass (21 cases + leak check) |
| Alembic stamp `e4b8c2d6f1a9` → upgrade → downgrade -1 → upgrade on a scratch copy (`p5g_fix`, dropped afterwards); `alembic heads` | Pass; a single head `f1c5a7d3e9b2` on this branch |
| `GET /api/catalog/courses/intro-to-python/reviews` with a reviewer named `fiona.free@gmail.com` | average `4.5`, authors `Nina N.`, `Fiona` |
| `GET /api/admin/course-reviews` | `Dr. Priya Sharma` → `public_author: "Priya S."` |
| Screenshots 1280 and 390 px (course reviews light/dark, Rate this course, admin list, admin sidebar) | Horizontal overflow 0 px, no page errors; sidebar link is `/admin/ratings/courses?status=PENDING` |

### Old URLs (second pass)

| Old address | Result |
|---|---|
| `/courses/intro-to-python/lessons/some-old-lesson/` | 308 (trailing slash) → 301 `/courses/intro-to-python` |
| `/courses/intro-to-python/quizzes/final-quiz`, `/courses/intro-to-python/lesson/x` | 301 `/courses/intro-to-python` |
| `/course/Intro_to_Python/` | 308 → 301 `/courses` |
| `/course/x/lessons/y`, `/course` | 301 `/courses` |
| `/location/aws-in-pune?ref=abc123` | 301 `/courses?ref=abc123` |
| `/course/intro-to-python/?ref=abc123&utm_source=fb&foo=1` | → `/courses/intro-to-python?ref=abc123&utm_source=fb` |
| `/courses/intro-to-python/quizzes/not-a-uuid/extra` | 404 |
| `/courses/intro-to-python/labs/old-lab` | "Page not found" with `noindex`. The status is 200 because `app/courses/loading.tsx` starts streaming before the page runs (standard Next behaviour; the `noindex` keeps it out of search) |
| `/courses/intro-to-python/lessons/00000000-0000-0000-0000-000000000000` (valid UUID, not in the course) | 200, the existing "not found in this course" handling, unchanged |
