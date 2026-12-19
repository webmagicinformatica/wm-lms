# P10-12 One lesson, many courses: test report (19 Dec 2026)

What was built:

- **wm-lms**: the outline importer (`app/scripts/import_course_outline.py`) shares lessons by key and merges the
  keyless copies earlier imports made (`merge_copies`). A keyed lesson is editable from any course's bundle.
- **wm-content**: a shared lesson's length is its `meta.json` minutes (`library.is_shared`, `SHARED_FIXED`,
  `bundle.lesson_minutes`). The validator warns about a per-course `minutes` override on a shared lesson. The 15
  overrides were removed.

There is no UI change, so there are no screenshots.

## Backend (wm-lms)

The tests ran against a disposable migrated Postgres (`lms_t5`), with Blob faked. `test_shared_lessons_db.py`
had **8 passed**. The whole suite had **113 passed, 0 skipped**.

| Test | What it proves |
|---|---|
| `test_a_new_import_shares_the_keyed_lessons` | A second course whose bundle lists two library keys links the same two rows (`lessons shared with another course (by key)` = 2). Only its own lesson is new, and `mapping` gives the shared id. A fix in course B's bundle shows in course A (one row). Re-runs of both courses are stable. |
| `test_a_keyless_copy_is_merged_into_the_shared_lesson` | Course B's two keyless copies are relinked to course A's keyed rows, in the same place, and deleted (`merged rows removed` = 2). Course A is unchanged. The next run has nothing to merge. |
| `test_the_copy_with_the_video_is_kept_and_takes_the_key` | Only course B's copy has a video, so the copy takes the key and course A's link moves to it. The keyed row's resource moves with it, and the keyed row is deleted. When both rows have a video, both are kept, with a warning and a count. |
| `test_learner_records_block_a_merge` | A bookmark on a copy stops that merge (logged with a count) and the copy stays linked. The other merge still happens. |
| `test_a_published_course_loses_no_rows` | `library_only` with course B Published: a copy with no video is relinked and kept unlinked, not deleted. A copy with a video is left as it is, and nothing is removed. In the other direction, when course A is Published and course B's copy has the video, course A is relinked to the copy and its old row is kept, without its key. |
| `test_copies_other_courses_use_or_with_another_preview_flag_are_left` | A copy that a third course also links is not merged, and neither is a pair whose free-preview flags differ. Both are counted, and no row is removed. |
| `test_a_shared_keyed_lesson_whose_key_changes_keeps_a_key` | When a bundle renames a shared lesson's key, the lesson takes the new key and is still updated. It does not become a keyless, frozen lesson. |
| `test_a_dry_run_reports_the_merges_and_changes_nothing` | The merge stats appear, and every id and key is unchanged afterwards. |
| `test_a_key_held_by_another_course_is_shared` (content keys) | This test replaces the old "not shared" test. |
| `test_lessons_and_labs_used_by_another_course_are_not_edited` (updated) | A keyed lesson another course links is updated. A keyless one is not, and when its bundle later gives it a key it keeps none (`shared lessons left without a key`), so it stays protected on every run. A shared lab is not edited. |

Other checks:

- `import app.main` is OK.
- There is no migration. The single head is `f6b2d8a4c1e7`.
- `ruff` passes on the changed files.

## wm-content

- `python3 -m unittest discover -s tools/tests -t .`: **76 tests OK** (3 skipped, which need wm-lms or node).
  New tests:
  - `test_a_shared_lesson_has_one_length`: `course_entry` writes no minutes override for a shared lesson, and
    `lesson_from_entry` ignores one. A course's own lesson keeps its course's value. A lesson used by two courses
    counts as shared.
  - `test_a_minutes_override_on_a_shared_lesson_is_a_warning_and_ignored`: the validator gives a warning (exit
    code 0) and the bundle has the `meta.json` minutes.
  - `test_no_course_overrides_the_length_of_a_shared_lesson`: the real library has no overrides left.
- `tools/validate.py`: 0 errors and 0 warnings. Before the overrides were removed it gave 15 warnings, one per
  override.
- All 7 outline bundles were built before and after the change. The only differences are the 15 lesson minutes
  listed below. After the overrides were removed, the bundles were identical to the built ones.

### The minutes overrides found (all on shared lessons, all one minute off)

| Course | Lesson | Course said | Library (kept) |
|---|---|---:|---:|
| devsecops-secure-the-pipeline | gh-security.01 | 6 | 5 |
| devsecops-secure-the-pipeline | gh-actions.39 | 6 | 7 |
| devsecops-secure-the-pipeline | gh-security.03 | 6 | 5 |
| github-actions-gh-200-exam-prep | gh-admin.01 | 5 | 6 |
| github-advanced-security-gh-500-exam-prep | gh-security.03 | 6 | 5 |
| github-advanced-security-gh-500-exam-prep | gh-security.01 | 6 | 5 |
| github-advanced-security-gh-500-exam-prep | gh-security.08 | 7 | 6 |
| github-advanced-security-gh-500-exam-prep | gh-admin.01 | 5 | 6 |
| github-copilot-gh-300-exam-prep | gh-platform.08 | 5 | 6 |
| github-copilot-gh-300-exam-prep | gh-admin.01 | 5 | 6 |
| github-foundations-gh-900-exam-prep | gh-platform.03 | 6 | 7 |
| github-foundations-gh-900-exam-prep | gh-collab.08 | 5 | 6 |
| github-foundations-gh-900-exam-prep | gh-collab.02 | 6 | 7 |
| github-foundations-gh-900-exam-prep | gh-projects.03 | 5 | 6 |
| github-foundations-gh-900-exam-prep | gh-collab.06 | 6 | 7 |

**Labs:** no lab key is listed by more than one course. Lab keys are per course (`<slug>.NN-K`, stored as
`<slug>.lab-...`), so labs needed no change.

## Independent review

A separate reviewer agent checked the importer change and made 4 findings. All 4 were fixed:

1. **Merge race with learner writes.** The loser was deleted after the learner check without row locks.
   **Fixed:** both rows are now locked `FOR UPDATE` before the checks, as `--replace` does.
2. **A keyless shared lesson could gain a key by title and become editable.** **Fixed:** such a lesson keeps no
   key, and a regression test covers it.
3. **A merge moves other courses' links while only this course's lock is held.** **Fixed:** all outline imports
   now also take one advisory lock (`import_course_outline:shared-lessons`), always after the course's own lock.
4. **A merge could orphan a Course Studio item** (`course_gen_items.lesson_id` is SET NULL). **Fixed:** the item
   moves to the kept row, along with links and resources.

A second review of the fixed importer made 5 more findings. All 5 were fixed:

5. **A shared keyed lesson whose key the bundle changed lost its key for good.** The new guard saw it as
   keyless. **Fixed:** such a lesson is tracked as re-keyed, takes the new key and stays editable (tested).
6. **A `reuse_from` lesson could be given this bundle's key.** **Fixed:** a `reuse_from` lesson never gets one.
7. **A `reuse_from` lesson whose source was renamed fell into the key-holder branch and overwrote that lesson.**
   **Fixed:** the key-holder branch skips `reuse_from` entries. Bundles give such entries no key anyway.
8. **A copy that another course links would switch that course to the shared lesson.** **Fixed:** the copy is
   not merged; it is noted and counted (tested).
9. **The free-preview flag lives on the row.** A merge could drop it or spread it to other courses. **Fixed:** a
   pair whose flags differ is not merged; it is noted and counted (tested).

## Live (after deploy, 19 Dec)

wm-lms #203 deployed: "Build and deploy" finished successfully. Then wm-content #7 was merged, and its on-merge
import ran. After that, a manual "Import to the site" dry run ran on `main` for all courses, followed by a manual
import.

| Course | Merged | Not merged: both copies have a video | Lessons on the site (= bundle) |
|---|---:|---:|---:|
| devops-continuous-integration-and-deployment (holds most keys) | 0 | 0 | 62 |
| devsecops-secure-the-pipeline | 0 | 12 | 77 |
| git-for-beginners | 0 | 7 | 60 |
| github-actions-gh-200-exam-prep | 0 | 52 | 72 |
| github-advanced-security-gh-500-exam-prep | 0 | 23 | 43 |
| github-copilot-gh-300-exam-prep | 0 | 10 | 59 |
| github-foundations-gh-900-exam-prep | 0 | 41 | 59 |
| linux-for-beginners | 1 (relinked, its copy removed) | 0 | 38 |
| azure-foundation (own importer) | n/a | n/a | 42 |

- The first dry run, on the PR branch with the new importer, showed exactly these numbers. The dry run on `main`
  after the merge showed the Linux merge as done and nothing else to merge. The manual import changed nothing new.
- **145 shared lessons have a video on both copies.** Each course's copy was rendered separately. Following the
  rule, both rows are kept and logged. Choosing which video to keep is a decision for the owner (Y-35), and the
  merge after that is P10-14.
- No lesson with a video or with learner records was deleted.
- All 9 course pages answer 200 (`/api/catalog/courses/<slug>`, with a browser User-Agent), and each lesson count
  equals its bundle's.
