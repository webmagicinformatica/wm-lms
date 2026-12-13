# Phase 8b/8c · AI in the editors, paths and certifications: test report (13 Dec 2026)

Branch `claude/quirky-euler-qohurr`. Four agents built this in parallel: the 8b backend, the 8b UI, the 8c
backend and the 8c UI. A fifth agent reviewed the backend and then re-checked the fixes. A sixth reviewed the
frontend. The contract is in `docs/course-studio.md` ("Course editor integration (8b)", "Paths and
certifications (8c)").

## Checks

| Check | Result |
|---|---|
| Backend import (`app.main`) | ok |
| `alembic heads` | one head, `f3c9e5a7b2d4` (`e2b8d4f6a1c3` → `f3c9e5a7b2d4`) |
| Migrations: upgrade → downgrade → upgrade on fresh scratch DBs | ok (each agent, plus the reviewer) |
| Studio suites (`test_course_studio`, `_db`, `test_course_ai_db`, `test_path_ai_db`) on a fresh DB | 33 passed |
| Full backend suite (no DB) | 49 passed, 18 skipped |
| Frontend `tsc --noEmit`, `eslint src`, `next build` | clean |
| Mock-API Playwright, 8b: 16 views at 1366 and 375 | no horizontal scroll, no console errors |
| Mock-API Playwright, 8c: 9 pages at 1366 and 375 | no horizontal scroll, no console errors |
| Real backend + `next start`, 8b: Write with AI, Add section, New course → Start with AI, studio redirects | ok |
| Real backend + `next start`, 8c: Create with edits (title, Markdown description, stages, order), certification facts and domain weights, Save domains | saved exactly as typed, description as safe HTML |

Screenshots: `docs/screenshots/p8bc-ai-editors/`.

**Not run here:** real GPT-5.5 calls for the new steps (script from text, improve, section outline, path
build, improve and domains). This session no longer has Azure access, so these were tested with a fake model at
the provider boundary. They use the same engine, limits and validation as the 8a steps, which were tested live
(`p8-course-studio.md`). **First real use:** start with one lesson's Improve and one path build, and check
the result.

## Backend review: findings and fixes

| # | Finding | Fix |
|---|---|---|
| M1 | An action on an item still running in a cancelled job could leave the worker looping on paid calls | Running items always get 409. The worker re-reads step, mode and job after the call and drops a stale result. A step that doesn't fit its mode fails the item |
| M2 | Path and certification descriptions written by the model were saved raw and shown as HTML on public pages | The model writes Markdown, converted with `markdown_to_html`. `core/rich_text.clean_rich_html` (nh3, matching what the editor produces) cleans descriptions on every admin create and PATCH |
| M3 | Fill could overwrite a lesson someone wrote meanwhile | Emptiness is checked again before the first call and at write |
| M4 | Media-only lessons counted as "empty"; Improve → Keep dropped images, embeds, link URLs and text past 6,000 words | Media, code and tables count as content. Improve is refused for media or over 6,000 words. Links reach the model as `[text](url)` |
| L5 | Empty AI fields could wipe data on apply | Empty fields are dropped; a domain map with no domains gets 409 |
| L6 | Acting after the editor job was cancelled revived its queue | A fresh editor job is used |
| L7 | A race with `finish_jobs` could strand a queued item | The job row is always touched; the sweep revives it |
| L8 | No server cap on Fill empty | `limit` (default 50, max 100) and `remaining` |
| L9 | Lost update when linking a new course into a proposal | Row lock |
| L10 | A new quiz tied with the next item's order | Following items move down. On the re-check, labs were found to be missed and were then included |
| L11 | Banner counts, fence stripping, cost on failed calls, domain prompt size, slug race, admin pause | Each fixed. The slug retry applies only to slug clashes |

## Frontend review

An independent reviewer read the frontend diff against the backend routes and schemas. It found no high-severity
issues, 6 medium and 11 low. Every fix below went in before merge, then the checks were run again: 33 studio
tests (3 new assertions), 49 passed / 18 skipped in the full suite, tsc, eslint and `next build` all clean.

| # | Finding | Fix |
|---|---|---|
| M1 | A lesson queued in a cancelled job stayed locked as "queued" for good and kept the editor refreshing every 8 s | The course AI API reports such items as `stopped`, which isn't live or locked. Tested |
| M2 | Retry on a failed item in a cancelled job always got 409 | Retry tries the item's own retry first, then starts the same action again; the backend moves it to the editor job |
| M3 | The Improve proposal's "current" side was the lesson's raw HTML, rendered unsanitised in the admin's session | `current_html` goes through `clean_rich_html`. Tested with an event handler and a script tag |
| M4 | The "Gaps" link went to the studio settings | It goes to New course → Start with AI |
| M5 | An outline not yet approved couldn't be found again once you left its page | New course lists "AI outlines not approved yet", linking to each |
| M6 | Improve with AI showed the current description as raw HTML next to raw Markdown | The current side shows readable text; the suggestion is rendered as Markdown |
| L1 | Any provider error on a queued proposal was shown as "Paused" | Only errors with the backend's `Paused` prefix count as paused |
| L2 | Any pause (spend limit, another job) locked every lesson | Lessons lock only when their own job is admin-paused (`paused` on each lesson); a paused queued lesson shows "Paused" and stops the refresh |
| L3 | Fill said "no lesson is empty" when all empty lessons were busy | The toast says they're busy with other AI work |
| L4 | Make video was offered on labs; Regenerate was offered on editor items | Hidden for labs (`kind` on each lesson); Regenerate only on outline items (`mode` in the item summary) |
| L5 | A paused section job could point to a banner that wasn't shown | The banner shows while anything is paused; the text explains that limit pauses resume by themselves |
| L6 | A forged `kind` could throw after a successful write | The refresh step ignores unknown kinds |
| L7 | Ids went into backend paths unchecked | `safeApiPath` refuses anything but id characters and `.`/`..` segments |
| L8 | Unsaved lesson edits can be replaced when the AI writes that lesson | Not changed: the AI panel warns that the lesson is being written. Recorded here as known |
| L9 | Build review had no length limits; "Open the course outline" left the page | `maxLength` matches the backend; the outline opens in a new tab |
| L10 | Other proposal types could push build drafts out of the list | `GET /proposals` takes `action`; the new pages ask for `build` only |
| L11 | Accessibility: unannounced region, chatty live counter, hidden tab scrollbar | `role="region"`, the live region moved to the banner heading, a thin scrollbar on the tab bar. Static banners keep `role="alert"` |

These fixes change little on screen. The screenshots in this folder were taken before them; the visible changes are
the outline list on New course and the readable description in Improve with AI.

## Follow-up: AI tools off (P8-17)

While the studio was off, the editor hid every AI tool without saying why, and the owner couldn't find them. Admins now
see an "AI tools are switched off" card in the curriculum, linking to Settings. Instructors see nothing new.
Checks: tsc and eslint are clean. Playwright at 1366 and 375 px shows no horizontal scroll, no console errors and a
40 px tap target (`desktop-editor-aioff.png`, `phone-editor-aioff.png`).
