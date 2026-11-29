# Test report: Phase 2b · CV builder and job page (P2-11, P2-12, P2-13, P2-14)

Date: 29 Nov 2026. Screenshots: [`../screenshots/phase-2b/`](../screenshots/phase-2b/).

## How it was built

Two parallel build streams in worktrees (CV builder; job readiness page), each reviewed by an independent
reviewer, then a fix pass; merged onto `main` after PR #114 (one changelog conflict resolved by hand).

## Review findings and outcome

| Stream | Findings | Outcome |
|---|---|---|
| CV builder | 2 important (AI Improve inside an entry could overwrite edits made while it ran; autosave dropped the last edits when leaving the page inside the app), 4 minor (hydration ids, Backspace deleting skills, fast typing after Enter, thumbnails cropped on phones) | All fixed |
| Job page | 2 important (sidebar trapped the mouse wheel at 1366x768; sidebar ATS summary stale after a re-check), 2 minor | All fixed |

## Integration checks

| Check | Result |
|---|---|
| `npx tsc --noEmit -p .`, eslint on changed files, backend import | Pass |
| CV parsing fixes from #112 kept after the merge (layout marker, regex bounds, columnar check, second-pass guard) | Confirmed in `services/cv.py` |
| New templates + accent saved end to end (the build agent couldn't test this) | `PUT /api/cv` with theme `executive` and accent `#0f766e` → saved and returned after reload; invalid accent → empty |
| CV builder desktop 1280 / 1536 | Editor left, A4 preview right, each scrolls on its own; page height = viewport (no page scroll) |
| CV builder phone 390 | Edit / Preview switch, strength meter, sections; no horizontal scroll |
| Job readiness 1536 | Two columns: sections left; sticky sidebar with verdict, scores, track application, ATS summary, quick actions, company posting |

## Found during integration

- The local dev server served stale styles and 404'd its own API routes after the agents' work (stale
  `.next` cache). Clearing `.next` fixed it; not a code issue (production builds from scratch).
