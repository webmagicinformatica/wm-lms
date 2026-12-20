# P10-13 Renderer sync: test report (20 Dec 2026)

What was built:

- **wm-content**: `tools/renderer_sync.py` and the workflow **Sync to renderer** (`.github/workflows/renderer-sync.yml`).
  It turns `lessons/<key>/video.json` and `video.hi.json` into the renderer's job files
  (`jobs/<slug>/<nnn>-<lesson_id>.json` and `.hi.json`) for lessons that still need a video, and opens or updates
  one pull request in the public renderer (wm-content #8, #9).
- **wm-lms**: `GET /api/content-library/courses/{slug}/ids` also returns the course `status` and
  `videos: {key: {video, pipeline, hi, claimed}}` (#208).
- **Renderer**: unchanged. The sync writes the layout its daily planner and `validate-jobs` already read.

Design and why: BLUEPRINT v28, 10e "Improved before building (P10-13)". Operations: HANDOFF "Renderer sync".

There is no UI change, so there are no screenshots.

## Backend (wm-lms)

The tests ran against a disposable, migrated Postgres 16 (`lms_test`), with Blob faked. The whole suite had
**113 passed, 0 skipped**. `import app.main` is OK. There is no migration, and the single head is `f6b2d8a4c1e7`.
PR checks (Backend, Frontend) passed, and the deploy succeeded.

| Test | What it proves |
|---|---|
| `test_import_dry_run_real_run_ids_and_errors` (extended, `_video_flags`) | `/ids` gives `status: COMING_SOON` and all flags false after an import. It then reports each case correctly: a pipeline Blob video with an attached Hindi track (`video`, `pipeline`, `hi`); a YouTube video (`video` only); a Hindi row that is only an upload link, or whose URL is blank (no `hi`); a live claim (`claimed`); a lapsed claim, 8 days old (not `claimed`). A mutation check (wrong expected flag) makes the test fail, so it runs. |

Live: `/ids` without the token answers 401, as before.

## wm-content

`python3 -m unittest discover -s tools/tests -t .` passes, with 3 skipped tests that need wm-lms. With
`RENDERER_DIR` set, as in CI, the real `validate-jobs` test runs too. `tools/validate.py --renderer` reports
0 errors and 0 warnings. CI ("Library checks") passed on #8 and #9.

`tools/tests/test_renderer_sync.py` has 18 tests:

| Test | What it proves |
|---|---|
| a new course gets every job, and a second run changes nothing | 38 English and 38 Hindi files are written. `lesson_id` comes first, and the course fields and title are right. The course is added to `order.txt` once. 37 lessons with no claim are listed, and the claimed one isn't. A re-run writes and removes nothing. |
| lessons that have their videos get nothing | Lessons with a video and a Hindi track, or with a video from elsewhere, get no job, and the second case is reported. A pipeline video that isn't in the renderer's state gets no job either, and is reported. A pipeline video that is in the state gets its English job and its Hindi file. |
| a lesson queued by another course keeps its one job | Its English job stays in the other course's folder. Once that lesson has its video, its Hindi file goes next to the job there. |
| holds | `--hold` puts `"hold": true` in new files only. A hold set to `false`, or deleted, stays that way. |
| a changed script and a reorder | A job under an old number is renamed to the new number. Its hold moves with it and its text is updated. |
| courses the pipeline skips | A course not on the site, an archived course, and lessons not on the site are skipped. |
| the site's answer is checked | An id that isn't a UUID (for example `../../etc/passwd`), a wrong slug, or a missing `videos` field is refused. An upper-case UUID is normalised. |
| fetch | The request sends `X-Content-Token` and a browser-like User-Agent. A 404 is "not on site". A 401 or 500 is an error, and the error doesn't contain the token. |
| without the token | Nothing is written, and `changed=false`. |
| `main`, PR text, manifest | `changed=true` with the right table. The token appears nowhere in the output, the job files or the PR text. The PR text has no claims note and no private repository name. When validation fails, the run fails and nothing is proposed. |
| `--fetch-ids` then `--ids-file` | The ids are read with the token. The sync then runs from the saved file without the token. |
| `--pack` | The pack holds only the tools, the course files and the chosen courses' lesson `meta.json` and scripts (no reading text, labs, quizzes, state or other courses' lessons). The sync runs from it. |
| the renderer's code gets only `PATH` | `validate()` passes `{PATH}` as the whole environment. |
| publish copies only job files | `--apply` refuses anything but a job file or `jobs/order.txt`, refuses `..`, and refuses symlinks in the source or the destination. `--export` refuses a symlinked job file. Files removed by a rename are deleted. |
| samples and unknown courses | A lesson id held by a `_` sample folder is reported, not duplicated. An unknown course exits 2. |
| real `validate-jobs` | Every Linux file written passes `validate-jobs --strict`. A duplicate id across folders is caught. |

The three-job flow was also run locally end to end (pack, sync with `env -i`, export, apply into a fresh clone):
76 files, identical to the sync's checkout.

## Independent review

A separate review session did three rounds, with a security focus because the renderer is public. All findings
were fixed:

- **High:** renderer code (`validate-jobs`) ran in the same job as the secrets, so it could read
  `LMS_CONTENT_TOKEN` from its parent process or a runner memory dump, plant git hooks, or write `GITHUB_ENV`.
  It now runs only in a **sync** job with `permissions: {}`, no secrets, plain clones and no caches. The ids
  are read in an **ids** job. A **publish** job with `RENDERER_TOKEN` runs no renderer code and no hooks.
- **Medium:**
  - `git add -A` could stage other files: now only checked job paths are staged.
  - A merge conflict would block every later sync: a new branch now replaces the old pull request.
  - `publish` trusted outputs that renderer code could set: it now re-checks the pull request through the API
    and decides its own base.
  - The whole private library went to the untrusted job: now only what the sync reads (`--pack`).
  - In `/ids`, a blank Hindi URL counted as a track: it is now trimmed.
- **Low:**
  - The claims note and a private commit SHA were in the public pull request: both removed.
  - A released hold came back on a held run: existing files now keep their hold.
  - A `_` sample folder blocked a lesson for good: it is now reported.
  - Symlinks could be followed when copying: they are refused.
  - Re-running `publish` reused its branch name: the run attempt is now part of it.

## Live run (20 Dec)

1. The wm-lms deploy of #208 succeeded.
2. Merging wm-content #8 started **Sync to renderer** (run 50562889779). All three jobs passed, and it opened
   **renderer #42** (`content-sync/20261220-50562889779-1`):
   - 37 English and 37 Hindi jobs in `jobs/linux-for-beginners/`;
   - the Hindi file for the shared `core-security.01`, next to its existing English job in
     `jobs/devsecops-secure-the-pipeline/`, where the English video already is;
   - `linux-for-beginners` appended to `jobs/order.txt`.
3. No other course got a job: every lesson the site has under them has its videos. Their keys with no lesson on the
   site are the 42 keyless Azure Foundation lessons and the 145 older copies (Y-35). #9 folds those notes into one
   line per course.
4. Renderer CI on #42 passed: `no-internal-hosts`, `job-files` and `sample`. Locally on the branch:
   `validate-jobs --strict` reported 589 files and 0 problems, and the planner picked 37 Linux English jobs and the
   `core-security.01` Hindi job.
5. The Linux lessons were claimed with wm-lms Actions → `claim_video_lessons linux-for-beginners`
   (run 50563384056): "claimed 37 lessons" (`core-security.01` already has its video). Then #42 was merged.
6. On renderer `main`, `validate-jobs --strict` reported 589 files and 0 problems. The next daily run picks
   30 Linux English jobs, and the rest follow on later days: 7 English, then the 38 Hindi jobs once each English
   video is in Blob.
7. **Idempotence:** a manual sync for `linux-for-beginners` (run 50563512871) wrote nothing, and `publish` was
   skipped. The sync after merging #9 also opened no pull request.

## Not covered

- A real conflict on an open sync branch was tested only by reading the code: there was no open sync pull
  request to conflict with.
- Re-rendering a lesson that has its video is out of scope (P10-20).
