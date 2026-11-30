# Test report: P6-05, P6-06, P6-09 (stream `p6-growth`)

Date: 30 Nov 2026. Branch `wip/p6-growth` from `8adbbfc`. Servers: backend :8423 and frontend :4423 (`next dev
--webpack`) on a scratch copy of the local `lms` database (`p6gr`, dropped afterwards).

## What was built

- **P6-05** public practice-question pages `/mock-tests/<slug>/practice/<domain>` (5–8 questions per exam domain,
  never in the readiness set or the 5 samples), "<exam code> practice test" landing copy, a "Practice questions by
  topic" block on pack pages, Quiz + BreadcrumbList JSON-LD, canonical URLs, sitemap entries (and `/mock-tests`).
- **P6-06** `youtube_url` on lessons and blog posts (migration `a6e2c8f4b1d7`), server validation and
  normalisation (watch, youtu.be, shorts), form fields with an inline pattern check, a lite embed (thumbnail + play;
  the youtube-nocookie.com iframe loads only on click) on the lesson page and blog post.
- **P6-09** footer links checked against the app's real routes (worked out from `src/app` at build time, external
  links kept), sitemap leaves out learning paths/career tracks with no published course, Career home without
  verified skills: no 0% badges, jobs ranked by role fit, "skills to learn" chips and a verify-skills prompt.

## Checks

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| eslint on every changed frontend file | clean |
| Backend import (`python -c "import app.main"`) | ok |
| `alembic heads` | one head, `a6e2c8f4b1d7` |
| Migrations on scratch DB: upgrade → downgrade -1 → upgrade | ok |
| Unit tests `backend/tests/test_p6_growth.py` (practice sets disjoint from readiness + samples, 5–8 per page, deterministic, small domain skipped, slugs, URL normalisation incl. `youtube.com.evil.com` and `javascript:` rejected) | 4/4 pass |
| Playwright `p6gr_shots.mjs`: 1280 and 390 px, light and dark | 76/76 pass |

### API checks (curl against :8423)

- `GET /api/mock-tests/{slug}` returns `practice_domains` for all 6 published packs (CLF-C02 8/8/8/5, AZ-900 7/8/7,
  CKAD 5×4, ...). `GET /api/mock-tests/aws-certified-cloud-practitioner/practice/cloud-concepts` → 8 questions with
  answers and the 4 sibling domains; an unknown domain → 404.
- `GET /api/public/sitemap-urls`: 24 practice pages; a published career track with no published course
  (`p6gr-empty-track`, inserted for the test) is left out; the four paths with courses are listed.
- `PATCH /api/content/lessons/{id}` with `youtu.be/…` → stored as `https://www.youtube.com/watch?v=…`; Shorts link →
  `https://www.youtube.com/shorts/…`; `""` → `null`; a vimeo link → 422 "Use a YouTube video link: …" (the editors
  show that message via `actionErrorMessage`, which now passes custom validator messages through as written).
- `POST/PATCH /api/admin/blog` same rules (422 on example.com / channel links); `GET /api/catalog/blog/{slug}`
  returns `youtube_url`. Non-preview lessons don't expose it in the public catalog (same gate as `body_content`).
- `GET /api/career/home` (student, Premium, no verified skills): `has_verified_skills: false`, `skills_to_learn`
  Kubernetes, AWS, Terraform, Python; the target-role job ("Infrastructure SRE") first.

### Browser checks (Playwright)

- Practice page: h1 "CLF-C02 practice questions: Cloud Concepts", 8 questions, answers in the HTML (8 "Answer:"
  blocks in the server HTML before any click), canonical link, `Quiz` JSON-LD with `acceptedAnswer` /
  `suggestedAnswer` / `answerExplanation`; no horizontal scroll at 390 px.
- Pack page: title "CLF-C02 Practice Test: Free Readiness Check and Mock Exams", h1 "CLF-C02 practice test",
  topic block visible.
- Lesson and blog post: the lite player shows; **no request to youtube.com/embed or youtube-nocookie.com before
  the click**; clicking loads `youtube-nocookie.com/embed/<id>?autoplay=1`.
- Lesson and blog editors: the field shows the saved URL; the browser rejects a vimeo link and accepts youtu.be
  (the `pattern` had to escape class characters for the regex `v` flag; first run caught it).
- Footer: none of the seeded dead links (/tutorials, /guides, /faq, /instructors, /testimonials, /partner,
  /training, /workshops, /bootcamps) render; internal links are only real routes. `isAppRoute` also checked
  against dynamic, catch-all and optional catch-all patterns and external/`#`/`mailto:` links.
- Career home: "Verify your skills to see how well you match" box, no "0%" badges, jobs with skill chips.

## Screenshots

`docs/screenshots/p6-growth/`: `practice-{desktop,phone}[-dark]`, `pack-top-*`, `pack-topics-*`,
`lesson-video-{desktop,phone}-{light,dark}`, `blog-video-*`, `lesson-editor-*`, `blog-editor-*`,
`career-home-{desktop,phone}-{light,dark}`, `footer-*`.

## Notes and follow-ups

- Adding questions to a pack can change which questions a practice page shows (same as the readiness set).
- FAQPage was not used for the practice pages: Google only shows FAQ rich results for government and health sites;
  `Quiz` is the schema for practice problems.
- The route list is inlined at build time through `next.config.ts` `env`; if it were ever missing,
  `isAppRoute` allows every link rather than hiding the footer.
- Independent review by a different agent: done; findings and fixes below.

## Review fixes (round 2)

Re-checked on a fresh scratch copy of `lms` (`p6gr2`, dropped afterwards), servers :8423 / :4423.

| Finding | Outcome |
|---|---|
| Three Phase 6 migrations share `down_revision = f1c5a7d3e9b2` (multiple heads after merge) | **Deferred to merge time**, not changed here: which branch lands first isn't known on this branch. Whoever merges second sets `a6e2c8f4b1d7`'s `down_revision` to the head already on `main` (or adds an `alembic merge` revision) and confirms `alembic heads` shows one head. On this branch: one head, up/down/up ok. |
| `PRACTICE_MIN_LEFT = 10` dropped domains with 7–9 questions left (404s) | Fixed: `PRACTICE_MIN_LEFT = PRACTICE_MIN + 2` (7). Local data now has a page for **every** domain: 29/29 (CKAD 5/5, Terraform 8/8, incl. "Maintain infrastructure with Terraform" with exactly 7 left). New unit test `test_mid_sized_domain_gets_a_page`. The decision row for the threshold is left for the tracker/BLUEPRINT update (not edited in this stream). |
| Meta descriptions cut at 160 chars | Fixed: pack page "Free CKAD practice test: a 15-question readiness check, practice questions with answers and 2 timed mock exams." (111); practice page "`n` free `code` practice questions on `domain` with answers and explanations, plus a free readiness check." All 29 practice pages checked in the browser: none cut, longest 158. |
| Practice CTA only linked to the pack page | Fixed: the practice API now returns `pack_id` and the learner's `readiness`; the button is `StartReadinessButton` (starts, or resumes a running check), during the 7-day wait it shows "Your next check opens on <date>" and a link to the last score. Other signed-in roles get "Go to the free readiness check" → `/mock-tests/<slug>#readiness` (new anchor on the pack page). Visitors' sign-up link now returns them to the practice page. |
| `normalize_youtube_url` 500 on a non-string | **Skipped** at the owner's instruction ("Skip fifth"). |
| Browser pattern and server rule disagreed | Fixed: the pattern is case-insensitive for scheme and host (as the server), allows `/watch/?v=`, and after a youtu.be/Shorts ID only an optional `/` then `?`/`#`; after a watch ID only `&`/`#`. Checked 12 URLs against both (node with the `v` flag vs. the Python function): identical verdicts. Matching cases added to `test_normalize_youtube_url`. |
| Sitemap loads every question per request | Fixed: practice sitemap entries cached in-process (`PRACTICE_SITEMAP_CACHE`, 10 min), invalidated by the admin pack PATCH, question add/edit/delete and import. Checked: unpublishing CKAD removes its 5 entries on the next request, republishing brings them back. The practice API itself still loads one pack per request, like `get_pack` (left as is). |
| `markdownToText` flattened code | Fixed: fence content kept verbatim with line breaks. The CKAD kustomization question's Quiz text now reads `images:\n- name: nginx\n  newTag: "1.27"`. |
| h1 read "CKAD practice testCertified Kubernetes…" | Fixed: certification title moved to a `<p>` under the h1; h1 text is exactly "CKAD practice test". |
| Career home copy left out half-weight self-added skills | Fixed in the prompt ("Verified skills (from courses you finish and mock exams you pass) count fully; skills you add yourself count half.") and in the learner guide. |
| Tracker / BLUEPRINT process | Not changed here (this stream may not edit `docs/TRACKER.md` or `docs/BLUEPRINT.md`). For the PR: P6-05, P6-06, P6-09 → done with the PR number; decision rows: practice threshold 7 (`PRACTICE_MIN + 2`), Quiz JSON-LD instead of FAQPage, footer route list built from `src/app`. |

Checks after the fixes: `tsc` clean; eslint on changed files clean; backend import ok; unit tests 5/5; `alembic heads` one
head, upgrade → downgrade -1 → upgrade ok; API script (practice page anon/student/free, readiness status, sitemap
cache + invalidation) ok; Playwright `p6gr_shots.mjs` 35/35 and `p6gr_shots2.mjs` 15/15 (1280 and 390, light and
dark, no horizontal scroll). New screenshots: `practice-cta-anon-*`, `practice-cta-learner-*`,
`practice-cta-cooldown-{desktop,phone}[-dark]`, `pack-top-{desktop,phone}[-dark]` (replaced). The Career home change
is copy only and was not re-screenshotted.
