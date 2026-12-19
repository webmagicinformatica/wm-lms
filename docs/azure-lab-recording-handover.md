# Handover: recording the Azure Foundation labs (P9-31)

For the Claude session running on the lab VM. Read this first, then `docs/TRACKER.md` (P9-31) and
`CLAUDE.md`. Written 19 Dec 2026, when the work moved from scripted GitHub Actions runs to the VM;
updated the same day once the VM session had the pipeline running (see "How it works now").

## The goal

Every Azure Foundation lab (course slug `azure-foundation`) gets a screen-recorded video with
**English narration** and a **Hindi (Hinglish) audio track**, uploaded to the site through the lab
video pipeline. The owner approves **2–3 samples first**, starting with the free lab
**"Lab: Set up your lab environment"** (key `setup`). Only after he approves the voice, pace and look
do the rest get recorded.

## Why a VM (owner, 19 Dec)

Scripted, blind Playwright runs kept breaking on screens nobody predicted (Microsoft's sign-in has
off-screen decoy boxes, a "Stay signed in?" page, and a "Let's keep your account secure" nudge with no
skip). On the VM, work **interactively**: act, take a screenshot, look at it, decide the next step.
Never assume where a button is.

## What already exists

- **42 short labs**, one after the lesson each practises (PR #180). Source of truth:
  wm-content (`courses/azure-foundation.yaml` and `labs/azure-foundation.<key>/guide.html`; until
  19 Dec it was `backend/app/scripts/data/azure_foundation/labs.json` here). The guide text is what the
  learner follows; the video must match it, and where the real portal differs, fix the guide in
  wm-content (a merge there updates the site).
- **Lab video pipeline** (PR #181), authenticated with the pipeline token (`LMS_PIPELINE_TOKEN`):
  - `POST /api/video-pipeline/labs/{lab_id}/upload` → upload slot (Blob SAS URLs for the mp4 and vtt)
  - PUT the files to those URLs with `x-ms-blob-type: BlockBlob`, `Content-Type: video/mp4` / `text/vtt`
  - `POST /api/video-pipeline/labs/{lab_id}/attach` with `{"upload_id", "duration_seconds"}`
  - Hindi audio track: the same pair under `/labs/{lab_id}/tracks/hi/upload|attach`
  - 409 "This lab already has a video" = already done, skip. Replacing is allowed for 3 days.
  - API base: `https://api.webmagicinformatica.com`. Lab ids: from the course's content API
    (`GET /api/courses/azure-foundation` as an admin, or ask the owner to run an export).
- **Narration voices** (as in `wm-course-renderer`): Kokoro `am_fenrir` (English), `hm_psi` (Hindi,
  Hinglish: English technical terms kept in English). See `src/voice.py`, `src/lang.js`.
- **Sign-in helper** that does work up to MFA: `wm-course-renderer/src/lab/azure-login.js`
  (useful for its selector notes; on the VM, prefer the owner's one-time manual sign-in instead).

## Rules that must hold

1. **Mask identity in every frame**: account name, email, avatar/initials, directory/tenant name,
   subscription and tenant ids. Inject blur CSS before recording; frame-check the final video.
2. **No secrets in code, commits, chat, logs or on screen.** Keep credentials and the pipeline token in
   `~/.config/wmi/` (mode 600) on the VM, never in a repo.
3. **Cost**: the subscription's budget alerts cover the labs too (₹11,000/month for everything, including the
   live site). Delete each lab's resource group when the
   recording is done (unless a later lab builds on it; the labs chain, so check the next lab first).
4. Don't publish the 7 GitHub courses or start their labs; that waits on the owner (Y-33).
5. Calm classroom feel, no music; follow `docs/BLUEPRINT.md` and the owner's video rules.

## How it works now (19 Dec)

- **Subscription:** the owner signed in on the VM and chose the production subscription **"Visual Studio 1"**
  (it also runs the live site). Create and delete only resource groups named `rg-azlab*`; blur every other
  group, and delete each lab group once no later lab builds on it.
- **Recording:** on the VM, interactively, in the owner's signed-in browser profile (no scripted sign-in; the
  `lab-check` workflow and the `AZ_LAB_*` secrets in the renderer are no longer used).
- **Upload:** only the blurred, cropped proxy (`proxy.mp4`), `script.json` and `script.<lang>.json` go to the
  private Blob container `lab-recordings/<course>/<lab>/`, after a frame check.
- **Render:** `wm-course-renderer` → Actions → **`lab-render`** with `lab` = `azure-foundation/<key>`,
  `langs` = `en hi`, and `lab_id` to attach it straight to the lab (empty = review only, written to
  `lab-recordings/review/<lab>/run-<n>/`). **`lab-publish`** attaches an earlier review run. Cards per lab:
  `labs/azure-foundation/<key>/cards.js`. Code: `src/labvideo/` (build, cards, voices, publish).
- **Approval:** owner, 19 Dec: after the samples, no per-lab approval wait; the VM's frame check is the gate.
- **Done so far (19 Dec, afternoon):** `setup` recorded, rendered and **published** to the lab (EN + हि,
  `lab-publish` run-6); `setup-2` (Cloud Shell and providers) rendering; `regions-groups-arm-1` cards in progress. Guide fixes found while recording are listed in TRACKER P9-31 and go into
  wm-content (`labs/azure-foundation.<key>/guide.html`); a merge there updates the site.

## Order of work

1. ~~Owner signs in to portal.azure.com once in the VM's browser~~ (done 19 Dec).
2. ~~Record "Set up your lab environment"~~ (done; published 19 Dec).
3. The remaining labs in course order (`labs.json` order); for each: record → blur → frame-check → upload proxy
   and scripts → `lab-render` with `lab_id` → check the lab page plays EN and हि. Update P9-31 as you go and
   note guide fixes.
