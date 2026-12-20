# CB1 Linux: Zero to Pro: test report (19 Dec 2026)

**What was built:** the whole `linux-for-beginners` course in `wm-content`: 10 sections, 38 lessons, 26 labs and
10 quizzes (100 questions). Each lesson has `lesson.md` notes, an English `video.json` and a Hindi `video.hi.json`.
Of the 38 lessons, 18 are new shared library lessons, 1 is reused (`core-security.01`) and 19 belong to this course
only. Sections 1–5 run their labs in a GitHub Codespace; sections 6–10 run them in a Multipass Ubuntu 24.04 VM,
ending with a capstone.

**PRs:**
- wm-content #5: the course.
- wm-content #6: a manual-only `replace` for the import workflow, used to remove the 25 old placeholder lessons.
- wm-lms #200: the plan.
- This PR: tracker and docs.

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer ../wm-course-renderer` (runs the renderer's `validate-jobs --strict` on every English and Hindi script) | **0 errors, 0 warnings** |
| Unit tests `python3 -m unittest discover -s tools/tests -t .` | OK: 78 tests, 3 skipped. This includes 4 new replace tests |
| `python3 -m tools.curriculum build-bundle linux-for-beginners` | 10 sections, 38 lessons (38 with notes), 10 quizzes (100 questions), 26 labs (26 full guides) |
| `python3 -m tools.curriculum check linux-for-beginners` | 1 accepted item: the `#!` shebang code card in `core-shell.01`, a lesson about shebangs |
| Hindi pair check (same line ids as English, cue words present or mapped with `kw`, no Latin letters in `say`, no `!`) | 38 of 38 OK |
| Code under numbered steps (CommonMark, wm-content #3) | 471 code blocks in 64 lessons and labs; none breaks out of its step (no list restarts) |
| CI on PR #5: "Library checks" and "Import to the site" | green |

## Import

1. **Replace dry run** (manual run 50544326168, from the branch): nothing blocked. It would remove 6 sections,
   25 lessons, 25 lesson links and 1 quiz, after backing up the current structure to Blob.
2. **Merge import** (run 50545113610): `linux-for-beginners` updated. It added 10 sections, 38 lessons, 26 labs and
   10 quizzes (100 questions) and set 37 lesson keys. One key, `core-security.01`, is held by another course until
   P10-12. The old sections were left in place.
3. **Replace dry run on `main`** (run 50545225260): the same removals and nothing blocking, so no learner records
   point at the old lessons. `clear_progress` was not needed.
4. **Replace import** (run 50545285503): `removed sections: 6, removed lessons: 25, removed quizzes: 1`, with the
   backup `course-backups/linux-for-beginners-20261219T220233Z-51ea1fb09e4c.json`. The course stays **Coming soon**.

## Live check (Playwright, Chromium, logged out)

Pages checked at desktop 1440×900 and iPhone 13:
- `https://webmagicinformatica.com/courses/linux-for-beginners`: the new copy, "10 sections · 38 lessons", 26 labs,
  10 quizzes (100 questions), the 8 outcomes and the curriculum, with the first section expanded.
- **No horizontal scroll** at either size: scrollWidth = clientWidth, 1440 and 390.
- **No console errors.**

While the course is Coming soon, its lessons and labs are locked for everyone ("Lessons and labs open when it
launches"), and their ids are only available with the import token. So **a preview lesson and a lab can't be
opened on the live site yet.** Instead, the HTML the site stores for one lesson ("Your first commands") and one lab
("Set up a shared team folder") was rendered inside the live page with the site's own lesson text styles (the
`TextLesson` classes). Code blocks sit inside their numbered steps, long lines scroll inside the code box, and the
page doesn't scroll sideways. Open the real lesson and lab pages once more after publishing (checklist item in
"Waiting on you").

Screenshots are in `docs/testing/screenshots/`:
- `cb1-course-desktop.png`, `cb1-course-phone.png`
- `cb1-curriculum-desktop.png`, `cb1-curriculum-phone.png`
- `cb1-lesson-desktop.png`, `cb1-lesson-phone.png`
- `cb1-lab-desktop.png`, `cb1-lab-phone.png`

## Independent review (three agents that didn't write the content) and fixes

| Area | Finding | Outcome |
|---|---|---|
| Labs 04-1..04-3 | **A Codespace's sudo rule is `codespace ALL=(root) NOPASSWD:ALL`, so `sudo -u asha …` and `sudo -iu asha` are refused** | fixed: `sudo su - <user>` and `sudo runuser -u <user> -- <cmd>`, with a note that `sudo -iu` works on an ordinary server; `core-linux.05` Try it got the same hint |
| `core-linux.03` | Try it ran `tail -f` on a file that was never created; the video said "three files" where the screen shows two plus a backup | fixed (`touch` added; the line now says "every file, the backup included", in English and Hindi) |
| Labs 03-1, 03-3 | expected `ls` output was missing files left by earlier labs | fixed |
| `linux-for-beginners.09` | the apt-key wording was inexact | fixed: deprecated; still in 24.04 with a warning; removed in newer releases |
| Lab 06-1 | said `jobs` reports `Terminated` | fixed: bash prints it; `jobs` is then empty |
| Lab 10-1 | the runbook described team folders that were built in the Codespace, not on web01; 20 minutes was optimistic | fixed (one line of context; 30 minutes) |
| `linux-for-beginners.17` | the runbook used `rsync -a` as root, which the lab 07-3 explanation warns against | fixed: `rsync -rt --delete` |
| Lab 09-1 meta | "reload ssh" where the guide restarts it | fixed |
| `linux-for-beginners.02` h3b, `.08` e4 | Ctrl+G restores the previous line, not an empty prompt; the setgid line was unclear | fixed in English and Hindi |
| Hindi, 26 files | about 25 wording fixes (one line said the opposite of the English, a few grammar slips), plus consistent readings of passwd, /usr, /tmp, stdin/stdout/stderr, HTTP codes and env | fixed; verdict "good quality, ready to render" |

**Checked and correct:**
- Multipass flags and output.
- `systemctl status` and `list-timers` output; `journalctl` flags.
- `LABEL=cloudimg-rootfs`.
- The `ssh` service, socket activation and `sshd_config.d` precedence.
- ufw defaults and `--force enable` (it runs after OpenSSH is allowed).
- fail2ban defaults, unattended-upgrades files, nginx paths and error messages.
- deb822 sources, rsync and tar paths, the backup-rotation script.
- All 10 quizzes.

**Still open:**
- `sudo runuser` in a live Codespace was checked against the devcontainers source, not in a real Codespace.
- `sudo apt update` in a Codespace may show warnings from third-party sources in the universal image.

Both are confirmed when the labs are recorded.

After the fixes: validate 0 errors and 0 warnings; Hindi 38 of 38 OK; `check` shows only the accepted shebang item.

## After publishing (20 Dec)

The owner set the price and published the course in Admin. Playwright ran logged out at desktop 1440×900 and iPhone 13:

- **Course page:** "Buy just this course ₹99", "Log in to enroll", the Premium option, and "38 video lessons (2 hr 45 min), 26 guided hands-on labs, 10 quizzes (100 questions)".
- **No horizontal scroll** (1440/1440 and 390/390) and **no console errors**.
- **A lesson and a lab**, opened logged out, redirect to `/login?next=…` as they should.
- **Not checked:** the lesson and lab pages from inside, because there is no learner test login.
- **No free previews are ticked yet.** Suggested to the owner: the first lesson and the first lab.

Screenshots: `cb1-live-{course,lesson,lab}-{desktop,phone}.png`.

## All live courses after the owner's publish (20 Dec)

The owner published the 8 courses with full lesson videos and set prices, categories, free previews and SEO text in
Admin. Covers for GH-200, GH-300, GH-500, GH-900 and DevSecOps (course-images workflow) and 21 tool icons (#215,
#216) were added. Check, logged out, at desktop 1440 and iPhone 13, for all 14 live courses:

| Check | Result |
|---|---|
| Live with the agreed price, a category, a cover, icons for all tools, a free preview lesson and lab, SEO title and description | 14 of 14 |
| Course page, free preview lesson and free preview lab load (200, no login redirect) | all |
| Preview lesson plays a video | the 9 library courses use the site's player; Docker, AWS Foundation and the 3 AI courses use YouTube embeds |
| Horizontal scroll | none, except the DevSecOps preview lab on a phone (420 px on 390): long inline code doesn't wrap. 138 lessons and labs have such code, so the fix is CSS (`overflow-wrap` on inline code), passed to the platform session |
| Console errors | none, except one on the Azure Foundation previews: a video preload cancelled by the browser (harmless) |

Open for the owner: the three AI courses call themselves "free" in their descriptions but are priced at ₹59, ₹99 and ₹75.

Screenshots: `cb1-live-preview-{lesson,lab}-{desktop,phone}.png` (Linux).
