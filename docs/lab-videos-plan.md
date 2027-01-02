# Lab videos for every live course (`LV-xx`)

Owner request, 30 Dec 2026: lab videos for the labs on all 63 live courses. Plan: BLUEPRINT "Lab videos for every
course (`LV-xx`)" (v102). Tracker: section "Lab videos (LV)". The owner's choice is Y-55 (LV-00).

## 1. What exists today (found 30 Dec)

| | Labs | With a video on the site |
|---|---:|---:|
| Labs in the 63 courses (wm-content `courses/*.yaml`, every lab used once) | 1,380 | 42 |
| Azure Foundation (`azure-foundation.<name>`, `guide.html`) | 42 | 42, recorded on the lab VM |
| Every other course | 1,338 | 0 |

How lab videos have been made:

1. **YouTube walkthroughs (old).** 158 labs had a YouTube video with the old dabeer.ai branding. All were taken off
   the site on 25 Dec (P8-40, ids kept for `restore_youtube_lab_videos`); P8-39 says they stay off until re-made.
2. **Recorded on the lab VM (P9-31, 19–22 Dec).** A Claude Code session on the VM works the Azure portal, blurs
   identity, uploads a blurred proxy and scripts to the private Blob container `lab-recordings`, and the renderer's
   `lab-render` workflow adds Kokoro narration (English and Hindi), title and recap cards and captions, then attaches
   the result (`/api/video-pipeline/labs/{lab_id}/upload|attach`). 52 `lab-render` runs, 42 labs rendered, last on 22 Dec. Only Azure
   Foundation has been done this way.
3. **The renderer's daily pipeline** makes lesson videos only. It has no lab jobs; P10-21 ("generated lab cards",
   `state/labs.json`) is still todo. The lesson queue is empty: all 2,696 English and 80 Hindi jobs are published,
   so the daily runs are idle (20 render jobs in parallel, `limit` up to 100 a run).

Found while looking: **the Azure Foundation lab cards say "Azure Foundation · Hands-on lab"** (`labs/azure-foundation/*/cards.js`,
42 files, and the default `LABEL` in `src/labvideo/cards.js`). That breaks the owner's 22 Dec rule "no video names
a course". The fix is renderer-only: neutral cards, then `lab-render` again from the proxy already in Blob (the VM
is not involved). Tracked as LV-09.

## 2. What the labs need

`labs/<key>/meta.json` gives each lab's environment (`env`) and how much of it is clicking in a web UI
(`ui_share`). Split:

| Group | Labs | Lab minutes (meta) | What a video has to show |
|---|---:|---:|---|
| **Terminal-first**: Codespaces, own computer, Cloud Shell / CloudShell, or any lab with `ui_share` ≤ 30% | 770 | 19,400 | Commands and their output, files being edited |
| **UI-heavy**: AWS console, Google Cloud console, Azure portal, GitHub web UI, AI assistants in a browser, documents | 610 | 12,500 | Where to click, what the form looks like, what success looks like |

Courses by active learners (site_stats, run 52805631579, 30 Dec), with their split:

| Course | Learners | Labs | Terminal | UI |
|---|---:|---:|---:|---:|
| docker-zero-to-pro | 620 | 17 | 17 | 0 |
| aws-certified-solutions-architect-associate | 507 | 22 | 9 | 13 |
| microsoft-certified-azure-administrator-associate | 389 | 21 | 3 | 18 |
| microsoft-azure-architect-design | 317 | 19 | 15 | 4 |
| microsoft-certified-azure-developer-associate | 308 | 17 | 17 | 0 |
| microsoft-azure-fundamentals | 305 | 16 | 0 | 16 |
| microsoft-azure-security-technologies | 288 | 26 | 9 | 17 |
| devops-continuous-integration-and-deployment | 267 | 37 | 6 | 31 |
| aws-certified-sysops-administrator | 181 | 22 | 10 | 12 |
| aws-certified-developer-associate | 179 | 21 | 8 | 13 |
| kubernetes-for-beginners | 173 | 18 | 18 | 0 |
| terraform-for-beginners | 147 | 16 | 16 | 0 |
| linux-for-beginners | 145 | 26 | 26 | 0 |
| then 50 more courses with 0–106 learners | | 1,102 | | |

## 3. Options (owner decides: Y-55)

Costs below count money first, then the owner's time. Kokoro (the voice in every lesson) is free and runs in the
public renderer repo, where GitHub Actions minutes are free. Scripts are written in Claude Code sessions like the
lessons were (22 Dec rule: no Anthropic API key), so **no option spends API credit or pays for TTS**.

### (a) Generated narrated videos from the guide, for every lab

The renderer makes each lab video the way it makes lessons: a narration script plus scenes, written from the lab's
guide. Two new scene types:

- **`terminal`**: a terminal window that types each command and prints the output the guide says to expect (the
  guide's own text, never invented), with a small step counter ("Step 3 of 7").
- **`clicks`**: for console steps, a plain panel with the click path as breadcrumbs (`IAM → Roles → Create role`),
  the fields to fill and the value to choose, and the success message to look for. No fake screenshots of a
  vendor's console and no vendor branding beyond the product logos the lessons already use.

Each video is about 4–7 minutes: what you'll build, the steps, how to check it worked, clean-up. Labs go through the
same daily pipeline as lessons (lab jobs keyed by lab id, uploaded to the lab endpoints that exist since P9-30).

- **Money:** ₹0.
- **Owner time:** none per lab; spot-check a few samples first.
- **Build:** renderer lab jobs + the two scenes + sync from wm-content (about 2–3 days of Claude work), then
  scripts written in batches by course.
- **Time to cover everything:** English for all 1,338 labs in roughly 3–4 weeks of writing; rendering keeps up at
  50–100 a day.
- **Weak spot:** UI-heavy labs show the click path, not the real screen. Good for "what to do", weaker than a
  recording for "where is that button".

### (b) The owner records every lab from a short script Claude writes

Claude writes a one-page script per lab (what to say, what to click, where to pause); the owner records the screen
and voice, or records silently and the renderer adds Kokoro narration and cards.

- **Money:** cloud usage while recording (mostly free tier; a few labs cost up to about US$0.20 an hour while up),
  so roughly ₹2,000–5,000 in total across AWS, Google Cloud and Azure.
- **Owner time:** the labs add up to about 32,000 minutes of hands-on work; with set-up, retakes and clean-up that
  is **roughly 700–800 hours**.
- **Weak spot:** not realistic for 1,338 labs; it would cover the top courses only.

### (c) A mix: generated for terminal labs, recorded for UI-heavy cloud labs

- 770 terminal-first labs generated as in (a): ₹0, no owner time.
- 610 UI-heavy labs recorded by the owner (as in (b)) or on the lab VM by its own session (Azure portal only, as for
  Azure Foundation; this session never touches the VM): about 12,500 lab minutes, **roughly 300 hours** of
  recording, and ₹1,000–3,000 of cloud usage.
- Until a UI lab is recorded it has no video.

### (d) Recommended: (a) for every lab now, recordings later replace the most-watched UI labs

Every lab gets a generated video (₹0, no owner time). Later, whenever the owner wants, the UI-heavy labs of the
top courses (for example AZ-104, AZ-900, SC-500, SAA-C03, the CI/CD course: about 95 labs) are recorded and the
recording replaces the generated video. Nothing waits on recording.

### Smaller choices

- **Hindi:** English only first (recommended), Hindi tracks after the English set is done; or both together (the
  Hindi script doubles the writing; rendering is free).
- **Order:** courses by active learners (table above). Azure Foundation keeps its recordings (only the cards change, LV-09).

## Owner's answer (Y-55, 30 Dec)

**Every lab gets a generated video, one course at a time; the owner names the course and when.** English first. Until
a course is named, only the shared renderer support (LV-02..LV-04) and one sample are built. LV-09 (neutral cards
for the Azure Foundation videos) waits for its own yes. The exception asked for by name: the ShopKart capstone
(LV-10..LV-15, BLUEPRINT v103).

## 4. Rules every option follows

**Changed by the owner, 2 Jan 2027:** new lab videos are real recordings that teach a beginner, following
[`lab-rules.md`](lab-rules.md), not generated ones. Where the two differ, `lab-rules.md` wins.

- **Big picture, why, running result (owner, 30 Dec):** every lab video opens with what is being built (the
  architecture diagram, how one request flows, which lab builds which part), says for each component what it is,
  why it is needed, what breaks without it and the alternative not chosen, and ends with the result running: the
  URL opened, the whole user flow, a `curl` check, evidence in each component (logs, stored data, the secret read
  through the identity), then clean-up shown. Browser views are our own app's pages from a real run, never vendor
  screenshots; output on screen is from a real run (`"how": "run"`).
- **No video names a course** (owner, 22 Dec): no course title in narration, cards, captions or chapters. A lab
  video says "this lab", and the end card says "Next: <next lab's topic>".
- **Only labs whose guide passed.** A separate session test-runs and fixes the lab guides; a lab's video is made
  only after that session marks its guide **pass** or **fixed** in `testing/lab-test-results.json`, so no video shows a wrong step. The script is
  written from the fixed guide.
- **Never touch the lab recording VM; never force-push the renderer.**
- **No queued daily runs ahead of time** (a queued run reads stale state): merge a batch, then let the next daily
  run (or one manual run) pick it up.
- **Checked before done:** stills from the start, middle and end of every video, and a test report in
  `docs/testing/`.
