# Test report: free previews for every course and "free" wording (FP-01..FP-04, 23 Dec 2026)

PR #290. Plan: BLUEPRINT v53 "Free previews and paid AI courses".

## Before deploy (done)

- Backend: 128 tests pass against Postgres 16 (`alembic upgrade head`, no new migration). New in
  `tests/test_free_previews_db.py`:
  - lesson 1 / lab 1 ordering (sections and items created out of order; labs outside a section come last; previews
    set by hand stay), a course without labs, dry run saves nothing, a draft course stops the run;
  - logged out: lesson 1 and lab 1 of a Published course open (200), other lessons and labs ask for login (401);
    Coming-soon previews stay closed by id and are hidden on the course page; an admin still opens them; a lesson
    row shared with a Published course opens; a preview quiz only in a Coming-soon course stays closed;
  - `set_course_price_and_publish` sets the previews (and its dry run doesn't); the importer sets lesson 1 and
    lab 1 (dry run rolls back, re-import changes nothing);
  - `remove_free_wording`: rules, kept third-party mentions, article agreement, dry run, unknown slug refused,
    price untouched, re-run changes nothing; `--site` dry run on the seeded email templates.
- Frontend: `tsc --noEmit` and eslint clean; CI (Frontend, Backend) green on PR #290.
- Independent review (a separate agent): no blocking bugs. Its fixes are in the PR: grammar and scope of the
  wording rules, quiz previews in Coming-soon courses, a shared-row note in the importer, more tests. Order ties
  are broken by id (imports never write ties), and that is written down in the code.

## After deploy (#290 deployed 23 Dec, deploy run green)

### Live dry runs (read-only)

- `set_free_previews` (Actions run 51300309199): 68 Published and Coming-soon courses; **57 previews would be
  switched on**; no lesson 1 or lab 1 is shared with another course. Courses that already had them (Git, Docker,
  Linux, Azure Foundation, AWS Foundation, the GitHub exam preps, the three AI courses for lesson 1) show "no
  change"; 18 empty Coming-soon outlines have nothing to set. One test course (`intro-to-python`, Coming soon)
  is listed too; Coming-soon previews stay closed.
- `remove_free_wording --site` (run 51300508696, the three AI courses): 19 changes (three descriptions, AI for
  Beginners' "Free Course Intro" title, the "(free)" after Prompting's practice-files link in 13 lesson bodies,
  the welcome and launch emails, the new-course push). 86 kept mentions checked by hand: all about other things
  (free tiers of ChatGPT/Gemini, free GitHub/AWS accounts, free Codespaces hours, "free delivery" in example
  prompts, `free -h`), except one lab prompt "I'm starting a free course on AI for beginners", now a rule (#293).
  "Free weekly videos" (YouTube) in two emails is about the channel, not a course, and stays.
- Owner, later on 23 Dec: every paid course → `remove_free_wording --all --site` (#293).

### Live check, logged out (Playwright, desktop 1440×900 and iPhone 13)

Courses whose lesson 1 and lab 1 were already previews: Git and GitHub: Zero to Pro, Docker: Zero to Pro.

| Device | Course | Lesson 1 | Lab 1 | Another lesson | Another lab | Horizontal scroll | Console errors |
|---|---|---|---|---|---|---|---|
| Desktop | git-for-beginners | opens | opens | → login | → login | none | none |
| Desktop | docker-zero-to-pro | opens | opens | → login | → login | none | none |
| iPhone 13 | git-for-beginners | opens | opens | → login | → login | none | none |
| iPhone 13 | docker-zero-to-pro | opens | opens | → login | → login | none | none |

Screenshots: `screenshots/free-previews/` (opened items on both devices, locked items on desktop).

### Still to run (`--apply` from this session was blocked by its permission check)

- `set_free_previews --apply`, then `remove_free_wording --all --site` dry run and `--apply` after #293 deploys,
  then the same live check on two courses that only get their previews from the script.
