# Handover: recording the Azure Foundation labs (P9-31)

For the Claude session running on the lab VM. Read this first, then `docs/TRACKER.md` (P9-31) and
`CLAUDE.md`. Written 19 Dec 2026, when the work moved from scripted GitHub Actions runs to the VM.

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
  `backend/app/scripts/data/azure_foundation/labs.json` (sections → labs with `key`, `title`,
  `minutes`, `html` guide). The guide text is what the learner follows; the video must match it, and
  where the real portal differs, fix the guide (re-run `update_azure_foundation`).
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
3. **Cost**: the lab subscription has a budget alert. Delete each lab's resource group when the
   recording is done (unless a later lab builds on it; the labs chain, so check the next lab first).
4. Don't publish the 7 GitHub courses or start their labs; that waits on the owner (Y-33).
5. Calm classroom feel, no music; follow `docs/BLUEPRINT.md` and the owner's video rules.

## Where it stopped (state on 19 Dec)

- Lab user secrets work: user name, password and authenticator code are accepted.
- Microsoft then shows **"Let's keep your account secure"** (registration campaign, no skip). The owner
  has to clear it once (disable the Entra registration campaign for the lab user, or finish the
  Microsoft Authenticator setup on his phone). On the VM, the owner signing in once in the browser
  profile and finishing that screen is the simplest path.

## Suggested order

1. Owner signs in to portal.azure.com once in the VM's browser (persistent profile).
2. Record "Set up your lab environment" end to end, interactively, with blur; cut it; write narration to
   what actually happened (EN, then HI); upload with `dry run` first (keep the files local and send the
   owner the mp4s instead of attaching).
3. Two more samples, owner review, then the remaining labs in course order; update P9-31 in the tracker
   as you go and note any guide fixes.
