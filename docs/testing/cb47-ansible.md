# CB47 Ansible: Zero to Pro: test report

`ansible-for-beginners`. Written in the session (no API key), 25 Dec 2026.

## Content

- **Shape:** 12 sections, 44 lessons, 21 labs, 12 quizzes (120 questions).
  - Lessons: 39 new shared `ansible.*`, 2 course-only and 3 reused (`core-iac.02`, `core-linux.10`, `core-security.06`).
- **Versions taught:** ansible-core 2.22.1, Ansible 15.1.0, ansible-navigator 26.11.1, ansible-builder 3.2.0, ansible-lint 26.11.1, Molecule 26.12.0 and ansible-rulebook 1.3.2.
- **Labs:** every lab command was run in this sandbox before it was written down, on the same fleet the labs build. The fleet is Docker containers with SSH and systemd: web1 and web2 (Ubuntu 24.04), db1 (Rocky Linux 10) and lb1 (HAProxy).
  - The rolling update dropped none of 250 requests.
  - `site.yml` reports changed=0 both locally and through navigator with the custom EE.
  - `ansible-lint` passes the production profile.
  - `molecule test` passes every stage, including idempotence.
  - The Event-Driven Ansible rulebook restored nginx from a webhook alert.
  - The capstone rebuilt the fleet and deployed it with one run, and a second run reported changed=0.
- **Checks:** `validate.py` 0 errors and 0 warnings; `tools.curriculum check` 0 problems; unit tests OK.
- **Reviews:** two independent agent reviews, split by sections 1–6 and 7–12, with every finding fixed.
  - Review 2 found 1 high finding (rulebooks fire only the first matching rule by default), 5 medium and 5 low.
  - The fixed lab steps were run again.

## Import (wm-content #160)

- The push import created 41 lessons, 21 labs, 12 quizzes and 12 sections; the 3 reused lessons are shared by key.
- **Replace:**
  - The replace dry run, then the replace import (run 51747558107), wrote a Blob backup first (`course-backups/ansible-for-beginners-20261225T072905Z-…`).
  - They then removed the 26 old placeholder lessons, 1 quiz and 6 sections.
  - There was no learner progress, so `clear_progress` was not needed.
- **Enrolments:** still 30 (29 manual, 1 free from a ₹0 order), checked with `course_learner_records` runs 51747650629 and 51757590066.

## Videos

- **Renderer #139:** 41 English jobs, all with `course_title: ""`; the slug comes last in `jobs/order.txt`.
- **Claim:** `claim_video_lessons` run 51748148585 claimed 41 lessons.
- **Rendering:** no `daily` run was dispatched by hand, because one was always running with another pending (the queue rule). The queued runs published all 41.
- **Result:** `course_learner_records` (run 51757590066) showed 44 of 44 lessons with a video.
- **Reused videos (P10-42):**
  - The three reused videos were published after the 22 Dec re-render cutoff.
  - Opening and end stills, rendered with the current renderer (`--no-voice`), show only the brand, the lesson title and the subtitle.
  - A narration search of their jobs for course names found none.

![Reused lessons' opening and end stills](screenshots/cb47-reused-stills.jpg)

## Cover

- The `render.js` entry has an Ansible centre tile and Ubuntu, Rocky Linux, Docker, Red Hat, GitHub Actions and terminal tiles (Simple Icons, CC0). It was merged in wm-lms #519.
- `set_course_images --replace` (run 51749499573) set it. The live file name carries the image's sha256 prefix.

## Live checks (Playwright, Chromium, logged out)

**Before publishing (Coming soon):**

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | 200, "Coming soon", "Notify me"; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |

![Course page, Coming soon, iPhone 13](screenshots/cb47-coming-soon-iphone13.jpg)

**After publishing (26 Dec):**

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page | 200, ₹129, no Coming soon badge, 21 labs, 12 quizzes (120 questions), 30 enrolled; scrollWidth 1440 = clientWidth; 0 console errors | 390 = 390; 0 errors |
| Lesson 01 (free preview) | opens logged out, video player (4:50), "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| Lab 01-1 (free preview) | opens logged out, full guide, "Free preview"; 1440 = 1440; 0 errors | 390 = 390; 0 errors |
| A paid lesson | redirects to `/login?next=…`; 1440 = 1440; 0 errors | 390 = 390; 0 errors |

- **Tools shown as a letter, not a logo:** MariaDB, HAProxy, Ansible Galaxy and Jinja. These were reported to the parent session for `set_tool_icons`.
- The public pages caught up within the 5-minute public-data cache.

![Course page, iPhone 13](screenshots/cb47-course-iphone13.jpg)
![Lesson 01, logged out, iPhone 13](screenshots/cb47-lesson-iphone13.jpg)
![Lab 01-1, logged out, iPhone 13](screenshots/cb47-lab-iphone13.jpg)

## Publishing

- `set_course_price_and_publish`: dry run 51757681444, then `--apply` run 51964351504. ₹250 → ₹129 (44 lessons, the medium tier) and Coming soon → Published.
- The script reported "0 launch announcement(s) sent". This is by design: the old placeholder course had already been announced (`new_course_notified_at` was set), and the script never announces a course twice.
- `course_learner_records` (run 51964581447): Published, ₹129, 44 of 44 lessons with video, 30 enrolments.
