# CB15 Working With Customers: The Forward Deployed Engineer's Playbook: test report (23 Dec 2026)

**What was built:** the whole `working-with-customers-fde-playbook` course in `wm-content`: 10 sections, 44 lessons,
15 labs and 10 quizzes (100 questions). Each new lesson has `lesson.md` notes and an English `video.json`; no Hindi
(owner decision). Not an exam course: no mock-test pack. Plan: BLUEPRINT v49; tracker CB15-xx; brief
`docs/briefs/cb15.md`.

- **Lessons:** 12 reused from the library as written (`core-ai.05/.08/.10/.11`, `core-ai-risk.01/.02`,
  `core-security.03/.06`, `core-obs.03`, `core-career.04/.06/.07`), 32 course-only.
- **Labs:** 15 realistic document exercises in a private `fde-playbook` folder, one fictional engagement (Saffron
  Freight, a logistics support team; the learner is an FDE at the fictional vendor Aster AI) from discovery to
  handover: discovery plan, call transcript to problem statement and stakeholder map, pilot scope with metrics and
  kill criteria, data flow and security questionnaire, **SQL profile of a synthetic SQLite database** (Python standard
  library only), integration design, golden set and evaluation report, incident hypothesis log and customer messages,
  demo run-of-show, weekly update and RAID log, business case and executive readout, handover pack and product
  feedback. Then a capstone for a second customer (Lotus Care Clinics, sensitive health data) and a case-interview and
  STAR story-bank lab. No cloud account, nothing to pay.
- **Written in the session** (owner, 22 Dec: no API key), in the generator's formats: `content --dry-run` wrote the
  57 prompts (the API would have cost about US$13; not used); four writing agents (two at a time) answered them and
  `tools/ingest_answers.py` saved each answer through the generator's own checks. A shared case-facts sheet kept names
  and numbers consistent across sections.

**PRs:** wm-lms #279 (plan, BLUEPRINT v49, tracker), #284 (tracker) and this report; wm-content #34 (course);
wm-course-renderer #95 (32 jobs, `jobs/order.txt`).

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer .renderer` (renderer `validate-jobs --strict`) | **0 errors, 0 warnings**, before and after the review fixes |
| `python3 -m tools.curriculum check working-with-customers-fde-playbook` | 0 problems |
| Unit tests (`python3 -m unittest discover -s tools/tests -t .`) | 107 OK (4 skipped) |
| `build-bundle` | 10 sections, 44 lessons (44 with notes), 10 quizzes (100 questions), 15 labs (15 full guides) |
| Lab 05-1 (SQL) | setup script and every query run with Python 3.13 by the writer, both reviewers and a fixer: outputs match the model answer (4,060 tickets, 60 duplicates, WISMO 44.6% of unique tickets, median 9.0 min against an average of 18.5) |
| No video names a course | no narration or scene text of the 32 new `video.json` files names the course or says "this course" (searched) |
| CI on #34 ("Library checks", "Import to the site" dry run) | green |

## Independent reviews

Two agents that didn't write the content reviewed it by halves. Neither found invented statistics presented as fact;
both checked the facts that matter (OAuth 2.0 flows, webhooks and HMAC, MCP and tool calling, DPDP Act/Rules and GDPR
kept qualitative, SOC 2 vs ISO/IEC 27001, evaluation practice, all business-case arithmetic). Every finding was fixed
and re-saved through the generator's checks.

- **Sections 1–5 (21 findings):** a redaction step added to every data-flow diagram (the ticket system sends raw text);
  the draft-only reply tool runs without approval and sending stays a human click (the approval gate is for real write
  tools); honest integration identity for ticket reads; VPC wording; a scene-order bug; quiz option-length
  giveaways (quizzes 03 and 05); consistent access dates and polling interval; lesson 17 numbers after deduplication;
  idempotency stored with the event in one transaction; pronunciation respellings; small slips; Sierra removed from
  the companies named.
- **Sections 6–10 (23 findings):** lab 06-1 model scores rescored against its own rubric (B 17/20, A 5/20; the
  recommendation holds); the matching lesson 20 scene; lab 10-1 verdict accuracy defined as "right verdict and no
  invented issue" (11/15 holds the kill criterion), sample outputs moved below the claims, ICD-10 note and the dengue
  code replaced; business case labelled full rollout with a phase-one (Pune) line; median vs average wording; the
  Palantir interview mention removed; a broken table; release ownership after handover; incident message rhythm;
  Hindi-first queues consistently "not tested"; quiz option lengths (07, 08).

## Import

- **Before:** the live course was an empty Coming-soon shell (0 sections, 0 enrolments), so nothing was replaced.
- **Dry run on #34:** 10 sections new, 32 lessons new, 12 lessons shared with another course (by key), 15 labs new,
  10 quizzes new, 100 questions; nothing removed.
- **Import on merge:** the live catalogue shows 44 lessons, 15 labs, 10 quizzes, 10 sections; still **Coming soon**.
- **Renderer sync:** wm-course-renderer #95 added 32 English job files (no Hindi) and the slug at the end of
  `jobs/order.txt`; its checks passed and it was merged. The 12 reused lessons keep their one job each.
- **Claims:** `claim_video_lessons working-with-customers-fde-playbook` claimed 32 lessons for 7 days.

## Every video names no course (P10-41/42)

- **Jobs:** all 12 reused lessons' renderer jobs have `course_title: ""` (8 already rendered; `core-obs.03` is queued in
  the PCA folder and `core-career.04/.06/.07` in the Interview Prep folder). `core-security.06` links its DevSecOps job.
  The 32 new jobs are written with `course_title: ""` by the sync.
- **Stills:** opening (2 s) and end (last second) stills of all 12 reused jobs, rendered locally with
  `RENDER_FAKE_VOICE=1 node src/cli.js render --job … --stills 2,<end> --no-voice`. Title cards show only
  "WebMagic Informatica", the lesson title and its subtitle; end cards say "Thanks for learning with us / See you in the
  next lesson". A search of their narration and scene text for course names (`this course|exam prep|GH-\d+|PCA|
  Interview Prep|DevSecOps|AIF-C01|next section`) found nothing.

  ![Reused lessons, stills 1](screenshots/cb15-reused-stills-1.png)
  ![Reused lessons, stills 2](screenshots/cb15-reused-stills-2.png)

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| `/courses/working-with-customers-fde-playbook` | 200, Coming soon, SEO title "Forward Deployed Engineer Course: Customer Playbook", "44 lessons" shown, scrollWidth 1440 = clientWidth, 0 console errors | 200, 390 = 390, 0 errors |
| a lesson (`/courses/…/lessons/<id>`) | redirects to `/login` (learner-only), 1440 = 1440, 0 errors | 390 = 390, 0 errors |
| a lab (`/courses/…/labs/<id>`) | redirects to `/login` (learner-only), 1440 = 1440, 0 errors | 390 = 390, 0 errors |

Lesson and lab pages need a signed-in learner, and Cloudflare blocks scripted logins (HANDOFF §2), so their content
was checked in the bundle and by the reviewers, not live.

![Course, desktop](screenshots/cb15-course-desktop.png)
![Course, iPhone 13](screenshots/cb15-course-iphone13.png)

## Videos

| Check | Result |
|---|---|
| Renderer sync | renderer #95 merged (32 course jobs, slug added to `jobs/order.txt`) |
| `claim_video_lessons` | 32 lessons claimed |
| Rendering | hand-dispatched `daily` runs with limit 100, only when no run was waiting |
| Live catalog, 12:09 UTC | 44 of 44 lessons have a video (12 reused library lessons, 32 new) |

## Published

| Check | Result |
|---|---|
| `set_course_price_and_publish … 129 publish` (dry run) | price 0.00 → 129 INR, COMING_SOON → PUBLISHED, launch announcement; nothing saved |
| Same with `--apply` | saved; 1 launch announcement sent |
| Live catalog | `coming_soon` false, price 129.00 |
| Course page, desktop 1440 | 200, scroll width 1440 = viewport, 0 console errors, shows ₹129 and Buy |
| Course page, iPhone 13 | 200, scroll width 390 = viewport, 0 console errors |
| Later lesson and lab (logged out) | redirect to /login as expected; 0 console errors, no horizontal scroll on either device |
| Free previews (FP), logged out | lesson 1 and lab 01-1 have `is_preview` true and open without login on desktop 1440 and iPhone 13: 200, no horizontal scroll, 0 console errors, the lesson video player loads |

Live at https://webmagicinformatica.com/courses/working-with-customers-fde-playbook.

## Open notes

- Several labs (06-1, 10-1) are long because they carry all their case material (20 tickets with two drafts each; a
  capstone transcript, claims table and checklist); intended, so the learner needs nothing else.
- All companies, people, systems (HelpDesk Cloud, TrackOne, CareBill, DocStore) and data are fictional and labelled so.
