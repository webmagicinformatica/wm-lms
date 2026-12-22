# VP-01 Next lesson from the video player, in full screen too: test report (22 Dec 2026)

Branch `claude/player-next-lesson-fullscreen`. Frontend only (no backend, no migrations). Plan: BLUEPRINT v35.

## What changed

- `components/lesson-viewer/video-player/video-player.tsx`: `next` prop; Next button in the control bar (wide
  players), a "Next" pill top right (phone-sized players), Shift+N; "Up next" card in the last 15 s (past half way)
  and at the end; locked state; full-screen handoff to the next page through `sessionStorage["wm-player-next"]`
  with a "Continue in full screen" fallback; autoplay of the next video; iPhone: leave native full screen at the
  end; Media Session `nexttrack` after the end.
- `lib/curriculum.ts`: `isPreview` on curriculum items, `playerNext()` (href, title, kind, locked).
- Lesson and lab pages pass `next={playerNext(slug, nextItem, wholeCourseUnlocked)}` through `VideoEmbed`.
- Icons: Next, small lock, close.

## Static checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .` | pass |
| `npx eslint src` | pass (0 problems) |
| `npx next build` (API on a closed port, like CI) | pass |
| Backend import / migrations | not affected (no backend change) |

## Browser tests (Playwright, Chromium)

A temporary harness route rendered the real `VideoPlayer` with the lesson page's frame class inside the site
layout (stub API for the header and footer), on `next dev`, with three local 40-second H.264 test videos. Four
pages chained: 1 → 2 (lesson) → 3 (a lab) → 4 (locked lesson) → none (last item). The harness and media were
removed before the PR. **56 of 56 checks passed** (49 in the first round, 7 more for the review fixes), two
runs in a row.

Desktop 1366×768:

- The Next button sits after ±10 s; its accessible name names the item ("Next lesson: Create your first…");
  tooltip "Next lesson ⇧ N". The phone pill is hidden on wide players.
- No Up next card at the start or at 20 s of 40; it appears at 28 s with the title and "Play next", is announced in
  a polite live region, closes with ×, and comes back at the end next to Replay.
- **Full screen kept:** in full screen, Next opens lesson 2 in full screen and it plays; no fallback prompt.
  Shift+N in full screen opens item 3 (the lab card says "Open lab"), still in full screen.
- **Locked:** the button's name ends "(locked: enroll to unlock)", with a small lock on the icon; the card says
  "Enroll to unlock"; following it leaves full screen and shows no prompt (that page has no video).
- **Last item:** no button, no pill, no card at the end.
- **Fallback:** when the browser refuses full screen (fresh context, no recent click), "Continue in full screen"
  shows; the handoff key is consumed; the button enters full screen. A handoff older than 10 s is ignored.
- **Keyboard:** Tab reaches Next, Enter opens lesson 2, which starts playing and is not full screen when the
  previous one wasn't. Shift+N does nothing while focus is elsewhere on the page, and goes next with the player
  focused. The new player has focus after Next. No page errors.

Phone (iPhone 13 emulation, 390×664; iPhone SE 320×568; landscape 844×390):

- The "Next" pill shows top right while the controls show (40 px tall) and stays in the DOM, transparent, while
  they hide (so focus isn't lost). The control-bar button is hidden.
- At the end the card fits inside the player, the pill hides, "Play next" opens lesson 2.
- iPhone SE: the compact card clears the Replay button.
- Landscape: the locked card shows. **No horizontal scroll** on any of these.

Note: Chromium ran with `--autoplay-policy=no-user-gesture-required`, so "the next video plays" shows the code
path, not every browser's policy. Chromium also kept a recent click's permission across the page load, so in a
normal tab full screen comes back as designed.

Screenshots (`screenshots/vp01-*`): `desktop-up-next`, `desktop-fullscreen-up-next`,
`desktop-fullscreen-locked-next`, `desktop-continue-fullscreen-prompt`, `desktop-next-focus`, `phone-next-pill`,
`phone-up-next-end`, `phone-se-end`, `phone-landscape-locked-card`.

## What each browser can do

| Browser | Full screen kept across Next |
|---|---|
| Chrome, Edge, Firefox (desktop, Android) | Yes: the new player re-enters full screen while the click or key press is still a live user action (5 s). The next page is prefetched in full when full screen starts or the card shows, so it arrives in time. On a very slow connection: "Continue in full screen" |
| Safari (Mac), iPad | Element full screen works; whether the re-entry is allowed after the page change depends on Safari's gesture rules. If not, one tap on "Continue in full screen" enters full screen and starts the video |
| iPhone Safari | No. Only Apple's own video player goes full screen, where no site button can appear, and re-entering needs a tap. At the end the player leaves full screen so the Up next card is right there; after the end, the lock screen / Control Center "next" opens the next item |

Not tested on real Apple devices from this container; the iPhone behaviour comes from WebKit's documented API
(`webkitEnterFullscreen` on the video only, gesture required).

## Independent review

A separate agent reviewed the diff (read-only). Hook rules, effect order (handoff before the metadata catch-up),
the lock rule (same as the sidebar's) and Media Session cleanup were confirmed. Findings and what was done:

| # | Finding | Fix |
|---|---|---|
| 1 | Phone pill unmounted while focused, focus fell to the page (→ then changed lesson) | Always rendered, hidden with opacity like the bar (checked) |
| 2 | Closing Up next dropped focus out of the player | Focus goes back to the player (checked: → seeks, page stays) |
| 3 | iOS: a `nexttrack` handler can replace the lock screen's ±10 s | Registered only after the video ends |
| 4 | Safari: "Continue in full screen" left the video paused | The same tap also starts it |
| 5 | Card covered Replay on very small players | Compact card under 32rem of player width (checked on iPhone SE) |
| 6 | Default prefetch stops at `courses/loading.tsx` for these dynamic pages | Full prefetch (as `<Link prefetch>`) |
| 7 | Closing the card at the end hid it for good after Replay | Reset on replay (checked) |
| 8 | Opening a menu re-announced Up next | Announcement no longer depends on menus |
| 9 | After Next the new page had no focus (Space, Shift+N dead) | The new player takes focus (checked) |
| 10 | Exact path match fails for percent-encoded slugs | Compared after `decodeURI` |

After the fixes: typecheck, lint, build and all 56 browser checks pass.
