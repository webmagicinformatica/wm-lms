# CB4 Linux Foundation Certified System Administrator (LFCS) Exam Prep: test report (23 Dec 2026)

**Result:** published 23 Dec 2026 at ₹149: https://webmagicinformatica.com/courses/lfcs-exam-prep

**What was built:** the whole `lfcs-exam-prep` course in `wm-content`:
- **Size:** 12 sections, 66 lessons, 25 hands-on labs and 12 quizzes (120 questions).
- **Lessons:** each has `lesson.md` notes. The 45 new ones also have an English `video.json`; no Hindi narration.
- **Mock tests:** two 40-question practice exams.
- **Reused lessons (21):** 14 come from the shared library (`core-exam.*`, `core-linux.*`, `core-shell.06`,
  `core-net.11`) and 7 from Linux: Zero to Pro (`linux-for-beginners.*`, listed by key, so the same lessons appear
  in both courses).
- **New lessons (45):** `lfcs-exam-prep.01`–`.45`. They cover the five official domains:
  - Operations Deployment 25%
  - Networking 25%
  - Storage 20%
  - Essential Commands 20%
  - Users and Groups 10%
- **Labs:** 25 labs on two Multipass Ubuntu servers (`node1`, `node2`) on the learner's own computer, plus a Rocky
  Linux VM for the SELinux and boot-recovery labs. Labs build on each other:
  - users and the `devops` group (03-1);
  - the rootful Podman web container on `node2:8080` (05-2);
  - the extra Netplan addresses (07-1);
  - the LVM volume group `vgdata` (09-2);
  - the NFS export (10-1).

  The last lab (12-1) is an 8-task timed mock exam on that same setup.
- **Exam source:** the official LFCS page and the Linux Foundation's exam docs, read 22 Dec 2026 and transcribed to
  `generator/inputs/exam-guides/lfcs-exam-prep.md`:
  - 17–20 performance-based tasks in 2 hours, pass mark 67%;
  - US$445 with one retake and two Killer.sh sessions;
  - PSI Bridge proctoring, tasks done over ssh from the host `base`.

**Written in Claude sessions, not with the API key** (owner, 22 Dec: "use Claude Code usage"):
- **How:** six writer agents answered the generator's own prompts (from the free `--dry-run --batch`, which
  estimated US$9.42 had the API been used).
- **Checks:** every answer went through the generator's own check and save code: renderer `validate-jobs`, the
  style, quiz and lab checks, and `meta.json` with `written_by: claude-session`.
- **Mock pack:** written in the `mock` stage's part format and assembled with its own `assemble` and `check_links`.

**PRs:**
- wm-lms:
  - #239: plan, BLUEPRINT v44, tracker.
  - #274: LFCS mock pack.
  - #276: cover, P10-41 stills, tracker.
  - this report.
- wm-content: #27 (course, exam guide, outline, mock spec, parts and pack).
- wm-course-renderer: #91 (the shared sync PR; it adds the 45 LFCS job files).

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer` (renderer `validate-jobs --strict`) | **0 errors, 0 warnings**, before and after the review fixes |
| `python3 -m tools.curriculum check lfcs-exam-prep` | 0 problems |
| `build-bundle` | 12 sections, 66 lessons (66 with notes), 12 quizzes (120 questions), 25 labs (25 full guides) |
| Unit tests (`unittest discover -s tools/tests`) | 107 OK (4 skipped) |
| Generator checks on every written item (`ContentRun.check`) | 82 of 82 OK |
| CI on #27 ("Library checks", "Import to the site" dry run) | green (after a re-run: the first run was refused by GitHub billing, fixed by the owner) |

## Reviews (two independent agents, split by sections, plus one for the mock pack)

**Sections 1–6** (lessons 01–19, labs 01-1 to 06-2, quizzes 01–06): 9 findings in 8 files, all fixed:
- the soft-only `nofile` limit hedge in lab 03-2 and lesson 07 was wrong;
- `*` in `limits.conf` does apply to root on RHEL (only Debian/Ubuntu exclude it);
- the `/etc/shadow` sample had the expiry in the reserved field;
- `findmnt --verify` gives a warning, not an error, for a `nofail` line;
- quiz 06 Q10 had two defensible answers;
- `apt update` was missing before `apt install at`;
- `Wants=local-fs-pre.target` was missing on the loop service;
- `man -f passwd` also lists `passwd (1ssl)`.

**Sections 7–12** (lessons 20–45, labs 07-1 to 12-1, quizzes 07–12): 13 findings, all fixed:
- **Lab 08-2 (high), rewritten:**
  - a `redirect` can't reach a rootful Podman container, because Podman's own DNAT wins;
  - the lab now gives the container a fixed address (`IP=10.88.0.10` in the Quadlet file) and DNATs port 80 to it;
  - it reads the prerouting counter, not the input counter;
  - it warns against `systemctl restart nftables`, which flushes Podman's rules.
- **Lesson 42 (high):** port 8081 is already `transproxy_port_t`, so the lesson now uses `semanage port -m`, not `-a`.
- Sysstat collection on Ubuntu now uses `systemctl enable --now sysstat sysstat-collect.timer`.
- The claimed NBD restart delay was removed.
- The `iostat` argument order was fixed.
- 14 captions now show the real spelling (`sdb`, `mklabel gpt`, `.autofs`, …).
- The Netplan key in the mock-exam answer was fixed.
- Smaller wording fixes: `vgremove`, a table-cell pipe, the reboot-grading tip.

**Mock pack** (80 questions): 4 questions fixed:
- an ambiguous `100%VG` question;
- an NBD question added in place of a near-duplicate;
- a duplicate `openssl` fact replaced with an `s_client` question;
- the `getfacl` `#effective` output.

The SSH drop-in in one question was also renamed to `00-root.conf`, so it is read first on RHEL 9 too. `check_links`
checked 104 URLs and dropped none. docs.redhat.com links were trusted without a fetch: the site refuses automated
fetches from the build container.

**Not tested on real VMs:**
- 08-2's forwarding path assumes the stock FORWARD policy (accept); Docker on the same host would change it.
- The Quadlet `IP=` key needs Podman 4.5 or later; Ubuntu 24.04 ships 4.9.
- Whether `nbd.ko` is in the base modules package depends on the image; lab 10-2 covers both cases.

## Import

- **Before:** `lfcs-exam-prep` didn't exist on the site, so there were no learner records and nothing to replace.
- **Import dry run on #27:** it would create the course as Coming soon with 12 sections, 45 new lessons, 21 shared
  by key, 25 labs and 12 quizzes (120 questions).
- **Import on merge (run 51248033041):** `created` with the same counts. The live catalogue shows 66 lessons, 25
  labs, 12 quizzes and **Coming soon**.
- **Renderer sync:** wm-course-renderer #91, the shared sync PR, added 45 English job files. Renderer CI passed:
  job-files, sample, no-internal-hosts. The PR was merged. `jobs/order.txt` already lists `lfcs-exam-prep`.
- **Claims:** `claim_video_lessons lfcs-exam-prep` (run 51250875063) claimed 45 lessons.

## Mock tests

- `linux-foundation-lfcs.json` (#274) passes `app.services.mock_import.validate` with 0 problems. The folder's other
  packs also pass.
- `import_mock_tests` (run 51253536303) did three things:
  - `NEW certification Linux Foundation Certified System Administrator (LFCS) (linux-foundation-lfcs), published`;
  - `LINK course lfcs-exam-prep`;
  - `NEW pack`, with Practice Exam 1 and Practice Exam 2 at 40 questions each.

## Every video names this course or no course (P10-41/42, CB4-07)

- **Job files:** all 66 lessons have a renderer job. In the 21 reused jobs, `course_title` still holds the original
  course: Linux: Zero to Pro, GH-200, or Google Cloud Agentic Architect. That doesn't reach the video: since renderer
  #86, `course_title` is accepted but never drawn (`src/job.js`). Narration and scene text name no course. A search
  for `this course|Zero to Pro|GH-\d+|GitHub Actions|AWS Certified|Azure` matched only `course_title` and YouTube
  metadata.
- **Stills:** the title (2 s) and end (last second) stills of all 21 reused jobs were rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills <t> --no-voice`.
  - Title cards show only "WebMagic Informatica", the lesson title and its subtitle.
  - End cards say "Thanks for learning with us" with "See you in the next lesson" or the next lesson's topic.
  - No course name appears.
  - Note: six end cards say "Next: <topic>", the next lesson in Linux: Zero to Pro. In this course a different
    lesson may follow. They name no course.

  ![Reused lessons, stills 1](screenshots/cb4-reused-stills-1.jpg)
  ![Reused lessons, stills 2](screenshots/cb4-reused-stills-2.jpg)
  ![Reused lessons, stills 3](screenshots/cb4-reused-stills-3.jpg)
- **Re-render:** the reused videos were published before the global re-render cutoff (22 Dec 17:28 UTC), so the
  renderer makes them again. The site takes a replacement only for a claimed lesson, so `rerender_video_lessons`
  claimed them:
  - `--course linux-for-beginners --apply` (run 51254235127): 38 of 38;
  - `--course lfcs-exam-prep --apply` (run 51254614223): the 21 reused lessons. The 45 new ones were skipped because
    they have no video yet.

## Renders

- Renderer PR #91 synced the 45 new LFCS jobs; `claim_video_lessons lfcs-exam-prep` (run 51250875063) claimed 45.
- The shared `daily` queue rendered six other courses first (order in `jobs/order.txt`). I dispatched `daily` (limit
  100) only when no run was queued or pending, and never used `only`.
- Daily run 51290566722 rendered and published all **45 of 45** new LFCS videos (10:05 UTC, 23 Dec).
- The 21 reused lessons were re-rendered after the re-render cutoff (22 Dec 17:28 UTC): 17 in run 51259365194, the
  others in runs 51130645055 and 51165427526. All 66 lessons on the site report a duration (4 hr 56 min in total).

## Live check (Playwright, Chromium, logged out)

Run on 23 Dec after publishing (`set_course_price_and_publish lfcs-exam-prep 149 publish`: dry run, then
`--apply`, run 51306195587: price 0.00 → ₹149, Coming soon → Published, one launch announcement sent).
Publishing switched on the free previews (lesson 1 and lab 1); `set_free_previews lfcs-exam-prep` dry run
confirmed nothing left to change. The lesson and lab are the free previews, so they open while logged out.

| Page | Desktop 1440 | iPhone 13 |
| --- | --- | --- |
| Course `/courses/lfcs-exam-prep` | 200, scroll 1440/1440, 0 console errors | 200, 390/390, 0 errors |
| Lesson 1 (free preview) | 200, 1440/1440, video loaded (readyState 4), 0 errors | 200, 390/390, video loaded, 0 errors |
| Lab 1 (free preview) | 200, 1440/1440, 0 errors | 200, 390/390, 0 errors |
| Certification `/certifications/linux-foundation-lfcs` | 200, 1440/1440, 0 errors | 200, 390/390, 0 errors |

The first desktop course load right after publishing logged 17 transient 502s from the API (cause not traced); a
re-run 30 s later and two more runs were clean. The course page shows ₹149, the new cover, 66 video lessons
(4 hr 56 min), 25 labs and 12 quizzes (120 questions).

![Course, desktop](screenshots/cb4-live-course-desktop.jpg)
![Course, phone](screenshots/cb4-live-course-phone.jpg)
![Lesson, desktop](screenshots/cb4-live-lesson-desktop.jpg)
![Lesson, phone](screenshots/cb4-live-lesson-phone.jpg)
![Lab, desktop](screenshots/cb4-live-lab-desktop.jpg)
![Lab, phone](screenshots/cb4-live-lab-phone.jpg)

## Left for the owner (Admin)

- Category is not set (Admin only); SEO fields are the defaults.
- Not checked on real VMs: the lab 08-2 FORWARD policy, Quadlet `IP=` (needs Podman 4.5+) and the `nbd` module.
