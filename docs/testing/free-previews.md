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

## After deploy (to do)

- `set_free_previews` dry run, then `--apply` (every Published and Coming-soon course).
- `remove_free_wording --site` dry run (check every "kept" line), then `--apply`.
- Live check, logged out, desktop 1440 and iPhone 13: lesson 1 and lab 1 of two courses open, other lessons ask
  for login, no horizontal scroll, no console errors.
