# WebMagic Premium · WhatsApp Status video (MV-xx)

Made 23 Dec 2026 for the owner to post as a WhatsApp Status. **Nothing here has been posted, sent or uploaded.**

| File | What |
|---|---|
| `webmagic-premium-status-30s.mp4` | Main video: 1080×1920, 30.0 s, H.264 High + AAC 48 kHz stereo, about 6 MB. One Status clip |
| `webmagic-premium-status-15s.mp4` | Short cut: 15.0 s, same format, about 3 MB |
| `webmagic-premium-status-poster.png` | Still poster, 1080×1920 (post as an image Status, or use as a thumbnail) |
| `concepts.md` | The three concepts offered; the owner picked **C, "Learn → Prove → Get hired"** |
| `build/` | Source to re-render (scenes, render script, voice-over text, screenshots) |

## Suggested Status caption text (English)

Use one; WhatsApp shows the caption under the video.

1. Learn → Practise → Prove → Get hired. 38 courses, hands-on labs, mock tests for 26 certifications and career
   tools, all in WebMagic Premium. ₹499/month (cancel anytime) or ₹2,999 for a year 👉 webmagicinformatica.com/premium
2. Want a cloud, DevOps or AI job in 2027? Every course, every certification mock test, AI CV builder and mock
   interviews in one plan: ₹499/month. webmagicinformatica.com/premium
3. One plan, everything: 38 courses + mock tests for 26 certifications + Premium Career. From ₹499/month.
   webmagicinformatica.com/premium

Short one for the 15 s cut: **All 38 courses + mock tests for 26 certifications, from ₹499/month 👉 webmagicinformatica.com/premium**

Tip: post the 30 s video, then the poster later the same day as a reminder.

## What the video says (checked live on 23 Dec 2026)

| Claim | Source |
|---|---|
| 38 courses, all included in Premium | `GET /api/catalog/courses` (total 38, every `included_in_subscription` true) |
| 774 hands-on labs | Sum of `lab_count` over those 38 courses |
| Mock tests for 26 certifications, timed like the real exam | `GET /api/mock-tests` (26 packs); `/premium` |
| Jobs matched to your skills, AI CV builder, AI mock interviews, course certificates | `/premium` "Premium includes" |
| ₹499/month auto-pay, cancel anytime; ₹2,999 one-time for a year | `/premium` and `/pricing` |

The numbers will drift as courses are added. Re-check them before re-posting after a few weeks, and re-render if
they change (below). Not used because they are not verified: the footer's "10K+ learners", "4.8/5" and "50+
countries", and the pricing page's "Save 50%". No vendor logos; exam codes appear only as text on the site's own
pages.

## How it was made (all in the Claude cloud container, no paid services)

- **Product shots:** Playwright screenshots of the live site on a phone viewport (390×844 at 3×, dark theme, logged
  out): `/courses`, the free-preview lesson of Linux: Zero to Pro (video playing at 24 s), its free-preview lab,
  `/mock-tests`, the SAA-C03 mock-test page and `/premium`. Cropped copies are in `build/assets/`.
- **Voice-over:** Kokoro TTS, voice **am_fenrir** (the course videos' voice), speed 1.05, made with
  `wm-course-renderer`'s `src/voice.py` (read-only reuse; the renderer repo was not changed). Text: `build/voice.json`.
- **Scenes:** `build/scenes.html`, the site's dark theme, amber accent, Geist and the cloud logo, captured at 30 fps
  by Chromium and encoded by ffmpeg (`build/render.js`). Loudness normalised to about -16 LUFS.
- **Safe area:** key text stays between y=290 and y=1590 (WhatsApp's top and bottom bars).

### Re-render

```bash
# voice (once, Python 3.12): pip install --extra-index-url https://download.pytorch.org/whl/cpu \
#   -r <wm-course-renderer>/requirements.txt
cd docs/marketing/whatsapp-status/build
python <wm-course-renderer>/src/voice.py voice.json          # writes voice-out/*.wav (Hugging Face download once)
node render.js voice-out .. full short poster                 # writes the MP4s and the PNG into the parent folder
```
