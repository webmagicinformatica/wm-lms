# CB42: Python for Cloud, DevOps and AI

Course `intro-to-python`. It was built in one session and replaces the old course's content. Plan: BLUEPRINT "Course build: Python
for Cloud, DevOps and AI" (v80/v81). Tracker: CB42-00 … CB42-09. Content: wm-content #98. Renderer: #128.
Cover: wm-lms #405.

## What is live before the build

`course_learner_records intro-to-python` (run 51498379891): Coming soon, with the old curriculum. It has 1 manual
enrolment, no orders, no progress and 1 community post on an old lesson.

## Research

- Python 3.15 (released 9 Oct 2026; 3.15.3 current) adds:
  - UTF-8 as the default encoding;
  - `lazy import` and `lazy from … import`;
  - a built-in `frozendict`.
- 3.10 is past end of life.
- Tool versions checked by installing and running them: uv 0.14.0, pytest 9.2, Ruff 0.17, mypy 2.5, httpx 0.29,
  Pydantic 2.14, Typer 0.29, boto3 1.45, moto 5.2, azure-identity 1.27, azure-storage-blob 12.31,
  google-cloud-storage 3.18, anthropic 2.25, openai 3.76 and mcp 2.4 (FastMCP is now `MCPServer`).
- `uv init NAME` makes a src layout with an `opsctl = "opsctl:main"` entry point and the `uv_build` backend. The
  lessons and labs follow it.
- GitHub Actions: `actions/checkout@v7` and `astral-sh/setup-uv@v10.4.2`, both checked with `git ls-remote`.

## Content

| Part | Count | Notes |
|---|---|---|
| Sections | 10 | Start here; the language core; collections, functions and modules; files and data formats; robust scripts; command-line tools; web APIs; cloud SDKs; testing, quality and shipping; Python for AI |
| Lessons | 39 | 33 new shared `python.01–.33`, 2 course-only `intro-to-python.01–.02`, 4 reused |
| Labs | 13 | One `opsctl` project in the learner's own repository and Codespace, built from lab 01 to lab 10 |
| Quizzes | 10 | 100 questions |

- **Reused lessons:** `core-python.08` (pytest), `core-ai.03` and `core-ai-risk.02` from GH-300, and `az-dev.01`
  (Azure SDKs) from AI-200. Each already had its video.
- **How it was written:** everything was written in the session, with no API key, no paid workflow and no `mock`
  stage. It was saved through `tools/ingest_answers.py`, which runs the generator's checks and the renderer's
  `validate-jobs --strict`. Narration is English only.
- **Labs cost nothing:**
  - Cloud labs use moto for S3, and autospecced stand-ins for Azure Blob Storage and Cloud Storage.
  - The AI lab has an offline fake model. A real key, stored as a Codespaces secret, is optional, and the lab
    says first that a real call costs a few cents.
- **Every lab command was run** on Python 3.15.3 and uv 0.14.0 in a scratch `py-lab` repository:
  - 32 tests pass, and ruff, ruff format and mypy are clean.
  - The Docker image builds and runs as a non-root user.
  - The CI matrix (3.13, 3.14, 3.15) passes when simulated with `UV_PYTHON`.

## Checks

- `python3 tools/validate.py --renderer …`: 0 errors, 0 warnings.
- `python3 -m tools.curriculum check intro-to-python`: 0 problems.
- `python3 -m unittest discover -s tools/tests -t .`: 108 tests OK (4 skipped).
- wm-content #98: "Library checks" and "Import to the site" are green. The dry run would add 35 new lessons, 4
  shared, 13 labs, 10 quizzes, 100 questions and 2 free previews.
- Every code scene has 4–15 lines, no screen text has an exclamation mark, and every cue keyword appears in its
  line.

## Independent reviews

Two agents that did not write the content reviewed it, split by section. Each one ran the samples and rebuilt
the lab project from scratch. Every finding was fixed and re-checked, apart from one sub-point noted in review 2.
The summary is also on wm-content #98.

**Review 1 (sections 1–5, quizzes 01–05, labs 01-1 to 05-1): 19 findings, 5 must-fix.**
- uv: the first `uv add` creates `.venv` and `uv.lock`, not `uv run`. `uv sync` re-locks if `pyproject.toml`
  changed.
- Exceptions: `except Exception` doesn't catch Ctrl+C; only a bare `except:` does.
- Quizzes:
  - Quiz 04 Q10 now uses the form the lesson teaches (`m["level"]`).
  - Quiz 02 Q6 no longer needs a list comprehension before it is taught.
- YAML:
  - Editors turn Tab into spaces in YAML files, so lab 04-1 and python.12 insert the tab with `sed`.
  - The leading-zero trap is octal (`0755` → `493`).
- Smaller corrections:
  - `frozendict` is hashable only when its values are.
  - python.16 "Try it" uses uv.
  - `json.tool --json-lines` and `2>&1`.
  - Narration facts were added to the notes.
  - Small lab output corrections.

**Review 2 (sections 6–10, quizzes 06–10, labs 06-1 to 10-1): 21 findings, 7 must-fix.**
- boto3 reads `AWS_DEFAULT_REGION`, not `AWS_REGION`.
- python.20 said "never retry a 4xx". It now names 400/401/403/404 and points to 429 as the exception.
- CPU-bound example: zlib compression releases the GIL, so the example became pure-Python log parsing (python.23
  and quiz 07 Q10).
- python.26 "Try it" uses `MagicMock`.
- python.33: SDK timeouts aren't `TimeoutError`, so the `ask` wrapper raises one `AIUnavailable`.
- The python.22 slide model was missing the field its error slide shows.
- The wrap-up lesson now shows the src layout and the real `opsctl --help` text. Lab 10-1 updates the app
  description.
- Smaller corrections:
  - argparse without the deprecated `FileType`.
  - `Retry-After` can be an HTTP date.
  - The Dockerfile slide has an `ENTRYPOINT`.
  - Lab 08-2 shows the autospec catching a misspelled method.
  - The documented `AKIAIOSFODNN7EXAMPLE` placeholder replaces a real-looking key.
  - 1,202 objects, the port 8000 pop-up, and E402.
- Not changed: lab 07-1 keeps its retry notes on standard output. Moving them to standard error would change the
  Ruff findings that lab 09-1 counts.

## Videos

- **No video names a course (P10-41/44):**
  - The renderer sync wrote `course_title: ""` in all 35 new job files (checked on the #128 branch).
  - Three of the 4 reused lessons' jobs also have `""`. The fourth, `core-python.08` in the GH-300 folder, still
    has the old title, like 529 older job files written before P10-41. The renderer ignores the field.
  - YouTube titles follow the sync's usual "lesson | course" form when they fit, the same as the courses already
    merged.
- **Stills (P10-42):** the opening and end stills of the 4 reused lessons' jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills auto --no-voice`.
  - Title cards show "WebMagic Informatica", the product icon where the job has one, the lesson title and the
    subtitle.
  - End cards say "Thanks for learning with us" and "See you in the next lesson".
  - No course name appears.

  ![Reused lessons, stills 1](screenshots/cb42-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb42-reused-stills-2.jpg)

- Renderer #128 adds 35 new jobs and puts `intro-to-python` at the end of `jobs/order.txt`. All of them pass
  `validate-jobs`.
- `claim_video_lessons intro-to-python` (run 51512267715) claimed 35 lessons for 7 days.

## Videos in

- The renderer `daily` runs already queued by other sessions (51512013961, 51515303360) rendered all 35 new jobs:
  every `intro-to-python` lesson id is in the renderer's `state/published.json` (06:40 UTC). The 4 reused lessons
  already had their videos. One more `daily` run (51528635744, limit 100) was dispatched once no run was waiting.
- The live course page shows video lengths: "44 lessons (about 2 hr 54 min)", still counting the old sections.

## Import

- wm-content #98 was merged as a normal update. The course stays Coming soon, with 10 new sections, and the 3 old
  sections are left in place.
- The replace dry run (run 51506443256) refused: "--replace would remove 5 lessons, 0 quizzes, 3 labs and 5
  sections that learner records still point at (1 community posts). Nothing changed."
- The owner chose (B) on 24 Dec, the same answer as for CB39-06a: delete the post after a backup. wm-lms #419 added
  community posts on removed lessons to the replace import's `clear_progress` mode.
- Replace dry run (51533069376), then the import with `replace` and `clear_progress` (51533268418). It:
  - backed up the old structure (15 sections) to Blob (`course-backups/intro-to-python-20261224T071038Z-….json`);
  - backed up and deleted 1 community post;
  - removed 5 old sections, 4 old lessons and 3 old labs;
  - unlinked the old "Welcome to the course" lesson, which has a video (kept, not deleted).
  All 39 lessons kept their videos.
- `course_learner_records intro-to-python` afterwards (51533401770):
  - Coming soon; 10 sections, 39 lessons, 10 quizzes and 13 labs; 39 videos.
  - Enrolments `{'MANUAL/ACTIVE': 1}`, unchanged; 0 orders.
  - No progress, bookmarks, notes, ratings, quiz attempts, lab progress or community posts.

## Cover

`render.js` entry `intro-to-python`:
- the centre is the Python mark;
- the tiles are uv, pytest, Amazon S3, Docker, GitHub Actions and a generic AI glyph.

`set_course_images intro-to-python --replace` (run 51507648021) reported "cover set". wm-lms #405.

## Live checks (Playwright, Chromium, logged out)

Before publishing (Coming soon, before the replace):

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | Coming soon, "Notify me"; scrollWidth 1440 = clientWidth; 0 console errors. Until the replace, the counts include the old sections (15 sections, 44 lessons, 16 labs) and the old planned length | 390 = 390; 0 errors |

![Coming soon, iPhone 13](screenshots/cb42-pre-course-iphone13.jpg)

## Publish (CB42-09)

`set_course_price_and_publish intro-to-python 129 publish`:
- Dry run (51533551239): "price 999.00 -> 129 INR; status COMING_SOON -> PUBLISHED; launch announcement (waitlist
  email and push)".
- `--apply` (51533695332): "saved; 1 launch announcement(s) sent".
- 39 lessons is the medium size band (35–50 lessons), so the price is ₹129.
- Free previews (set by the import): lesson 1 (Start here) and lab 01-1.

After the 5-minute public cache:

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | ₹129, "Log in to enroll", no Coming soon, new cover, "10 sections · 39 lessons · 13 labs · 10 quizzes", "39 video lessons (2 hr 52 min)"; 1440 = 1440; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 | opens logged out, "Free preview", 4:29 video; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 | opens logged out, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson (lesson 2) | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

Not checked:
- Paid lessons and labs from inside, because there is no learner test login.
- Real cloud accounts and a real AI API call. The labs were run end to end locally with moto, autospecced
  stand-ins, a local fake API and an offline fake model.

![Published, desktop](screenshots/cb42-post-course-desktop.jpg)
![Published, iPhone 13](screenshots/cb42-post-course-iphone13.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb42-post-lesson01-iphone13.jpg)
![Lab 01-1, logged out, iPhone 13](screenshots/cb42-post-lab01-iphone13.jpg)
