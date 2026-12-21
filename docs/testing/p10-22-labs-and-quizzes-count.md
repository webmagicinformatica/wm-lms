# P10-22, P10-25, P10-26 Labs and quizzes count toward progress: test report (20 Dec 2026)

Owner (20 Dec): "we are just counting lessons, not labs… the labs are lab guide plus videos which people need time
to complete." Decisions (P10-27): labs **and** quizzes count; a course needs every item for a certificate from now
on and issued certificates stay; labs get a "Complete & continue" button; counts read split.

What was built:

- **Backend.** New `lab_progress` table (migration `a3d7e1c9b5f2`) and `PUT /api/labs/{id}/progress?course_id=`
  (same access gate as the lab's content; the lab must belong to that course). One rule in
  `services/course_progress.py`: items = distinct lessons + attached labs + section quizzes; done = lesson
  completed, lab marked done, quiz passed in a non-practice attempt. Used by My Learning, the dashboard
  (summaries, recommendations, tracks), path and certification pages, the catalog detail (ticks on labs and
  quizzes), certificates, milestones, course reviews, the completion push, the admin learner view, instructor
  course analytics and admin analytics. A passed quiz and a lab marked done can now issue the certificate. The
  importer's `--replace` refuses when learners marked a removed lab done.
- **Frontend.** Lab page: a **Finished this lab?** box at the end of the guide with **Complete & continue** (M
  works; the walkthrough video ending does not mark it) and a **Done** badge. Sidebar and enrolled course view
  tick labs and passed quizzes; section headers count every item. Study bar, course page, My Learning, dashboard,
  path and certification pages use the combined percent. Sizes read "9 lessons · 3 labs · 3 quizzes"
  (`lib/course-items.ts`) on course cards, the course page, the homepage rail, the Learn menu, share images and
  dashboard suggestions. The quiz result says a real pass counts and shows a certificate if it finished the course.

## Checks

| Check | Result |
|---|---|
| `python -c "import app.main"` | OK |
| Alembic `upgrade head`, `downgrade -1`, `upgrade head` (Postgres 16) | OK, single head `a3d7e1c9b5f2` |
| `pytest tests` (disposable Postgres, `TEST_DATABASE_URL`) | 116 passed, 0 skipped |
| `npx tsc --noEmit -p .` | OK |
| `npx eslint src` | OK |
| Playwright, desktop 1366 px, tablet 820 px and iPhone 13: catalog, course page, lab page, My Learning, dashboard, homepage | No horizontal scroll on any page |

New test `tests/test_course_progress_db.py`, through the API as a learner (course of 1 lesson, 2 labs (one in a
section, one under Additional labs), 1 quiz; a lab of another course):

- detail counts `(1, 2, 1)` and nothing done; 0%;
- lesson done → 25%, no certificate;
- lab progress without `course_id` → 422; another course's lab → 400;
- both labs → 75%, no certificate; marking twice keeps one row; lab content says `completed`;
- a practice pass and a failed exam attempt don't count (still 75%);
- the exam pass issues the certificate; detail shows the quiz and both labs done; 100% in My Learning and the
  dashboard summaries;
- un-marking a lab → 75%, the certificate stays.

## In the browser (local site with a seeded 3-section course: 9 lessons, 3 labs, 3 quizzes)

A learner who had done section 1's lessons and lab saw **27%** (4 of 15), "3/9 lessons · 1/3 labs · 0/3 quizzes"
on My Learning and the dashboard, and "4/5 done" on section 1 (its quiz not passed). On a phone, **Complete &
continue** on the section 2 lab moved on to the next lesson; back on the lab it showed **Done**, **You finished
this lab** and **Completed — undo**, and progress was **33%** (API: 3 lessons, 2 labs, 0 quizzes).

Found and fixed while testing: the dashboard's Continue card squeezed its buttons once the progress line got
longer; the buttons now keep one line and move under the progress when the card is narrow.

Screenshots: `docs/screenshots/p10-22/` (catalog card, course page, lab page, My Learning, Continue card; desktop
and phone).

## Not changed (on purpose)

Activity stats (lessons completed per day, the admin daily report, "lessons this week") stay lesson-based.
"Continue" on the dashboard still points at the next unfinished lesson; when only labs or quizzes are left it opens
the course page, which resumes at the first unfinished item.

## Independent review

A separate agent reviewed the whole diff (it also ran the 116 tests, migrations and typecheck). No high-severity
findings. Fixed and re-checked:

| # | Finding | Fix |
|---|---|---|
| 1 (medium) | A preview quiz passed with an unrelated `?course_id=` ran the certificate / My Learning / CV-push step for that course; an unknown course id made the attempt fail with a 500 (older) | Both only when the quiz is really in that course (`_quiz_in_course`); otherwise the attempt records no course. Test added |
| 2 (medium) | Learners with an older certificate (lessons only) could no longer review the course | Review is allowed when the course is complete **or** its certificate is issued. Their percent shows below 100% until they do the labs, as the owner chose (P10-27). Test added |
| 3 (medium) | `update_azure_foundation` deleted labs outright, so learners' lab progress would cascade away | A lab that learners marked done is only detached, like one with a video |
| 4 (low) | The importer's `--replace` refused for lab progress on labs it only unlinks (shared or with video) | Only labs it really deletes are checked |
| 5 (low) | "Resume lesson" when only labs or quizzes are left | Says **Continue course** and opens the course page, which resumes at the first unfinished item |
| 6 (low) | The sidebar counted a quiz linked into two sections twice | Distinct ids, like the backend |
| 8 (low) | Two quick clicks on Complete could hit the unique constraint (500) | Insert with `ON CONFLICT DO NOTHING` |

Not changed: #7, a quiz's answers can be seen through practice checks before a real attempt. That's by design, no
worse than the Mark done buttons, and worth knowing: a passed quiz isn't proof of knowledge.

After the fixes: 116 passed, typecheck and lint clean, all pages 200 with no horizontal scroll.

## Follow-up, 21 Dec (P10-28): homepage card footer wrapped

The owner saw "lessons · labs · quizzes" wrap onto two lines. A scan of the live site (1366, 1024, 820, iPhone 13
and 360 px) found it only on the homepage course row, where the summary and hours shared ~250 px with the tool
logos. The footer is now a four-column stat row (lessons, labs, quizzes, hours; kinds with zero are left out) and
the logos sit beside the category. Checked with the largest live counts (77 / 44 / 12 / 19) at 1366, iPhone 13 and
360 px: one row, every cell the same height, no horizontal scroll. Screenshots: `desktop-home-rail-card.png`,
`phone-home-rail-card.png`. Typecheck and lint clean.
