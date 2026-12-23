# Test report: WhatsApp Status video for Premium (MV-01..03), 23 Dec 2026

Files: `docs/marketing/whatsapp-status/` (30 s, 15 s, poster). Concept C picked by the owner (MV-00).

## File checks (ffprobe, ebur128)

| File | Result |
|---|---|
| `webmagic-premium-status-30s.mp4` | 1080×1920, H.264 High, yuv420p, 30 fps, 30.000 s; AAC LC 48 kHz stereo; -17 LUFS, peak -4.4 dBFS; about 6 MB |
| `webmagic-premium-status-15s.mp4` | Same format, 15.000 s; -17 LUFS; about 3 MB |
| `webmagic-premium-status-poster.png` | 1080×1920 PNG |

## Claims (checked live with curl on 23 Dec)

38 courses, all `included_in_subscription` (`/api/catalog/courses`, total 38); 774 labs (sum of `lab_count`);
26 mock-test packs (`/api/mock-tests`); ₹499/month auto-pay, cancel anytime, and ₹2,999 one-time for a year
(`/premium`, `/pricing`); jobs matched to skills, AI CV builder, AI mock interviews, course certificates, exams timed
like the real one (`/premium`). No testimonials, ratings, learner counts, discounts, vendor logos, live classes or
events.

## Visual checks

Stills from every scene, pulled from the encoded MP4s (`screenshots/mv-stills-sheet.jpg`,
`screenshots/mv-stills-after-review.jpg`): no typos or cut-off text; key text between y=290 and y=1590 (WhatsApp
covers about the top 14 % and bottom 16 %); the hook is readable from frame 0.

## Independent review (separate agent, read-only) and fixes

All checks passed. Fixed after the review, then re-rendered and re-checked:
1. "26 mock tests" could read as 26 exams (it is 26 certifications, 2–3 exams each): now "Mock tests: 26 certs" and
   "26 certs with mock tests".
2. ₹2,999 "/year" could read as recurring: now "for 1 year" + "One-time payment"; CTA line "₹2,999 for a year".
3. The opening "Learn → Practise → Prove → Get hired" line was too dim: now `#94a3b8`.
4. 15 s cut: phone shots double-exposed while crossfading: the outgoing shot now stays opaque under the incoming one.
5. Poster: more room between the URL and the tilted phone.

Not checked by ear: the voice-over was not listened to by a person in this session (Kokoro `am_fenrir`, the voice
the course videos use); timings were checked from the clip lengths, with no overlaps.
