# LU-01..10: A better lab page (30 Dec 2026)

Owner request (30 Dec): improve the page learners use for a hands-on lab, for all ~1,195 labs. Plan: BLUEPRINT
v104, section "Lab page: a guided, trackable lab". Branch `claude/lab-page-1798653001`, PR #542. Lab content, prices,
publish states, the guide renderer and `wm-content` were not touched.

## What was built

- **Guide reader** (`frontend/src/lib/lab-guide.ts`): splits the guide HTML the site already stores into goal,
  where and cost, before you start, numbered steps, check your work, troubleshooting, clean-up, answers and
  anything else. Nothing is dropped; a guide it can't read (fewer than two steps) shows as before.
- **Summary card**: goal, time, where it runs (your computer, Codespaces, AWS, Azure, Google Cloud, GitHub,
  browser), cost, video or "No video yet", before you start, the lesson to watch first, and a progress bar.
- **Cost and clean-up warning** for cloud labs, and the clean-up checklist again in the done box.
- **Step checklist** saved to the account (`lab_checklists`, `PUT /api/labs/{id}/checklist`), or in the browser
  for signed-out free previews. Marking the lab done ticks every step; ticking every step opens Check your work
  but doesn't mark the lab done.
- **Copy button and language label** on every code block (labs and text lessons).
- **Step navigation**: a sticky rail on wide screens, a bottom step bar with a step list on phones.
- **Collapsible** Check your work, troubleshooting and model answers.
- **Print / save as PDF**: all sections open, tick boxes drawn as ☐, no site chrome, white page in either theme.

## What was checked

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint src` | clean |
| `next build` (production) | passes |
| Unit tests `node --test scripts/*.test.mjs` (now in PR checks) | 12 of 12 passed |
| Guide reader over **all 1,380 guides** in `wm-content` (built with the real renderer and the backend's sanitiser) | **0 guides lose any text**; 1,348 structured, 32 single-step guides left as they were; every structured guide has Check your work and Clean up; 76 say there is nothing to clean up; 2,157 clean-up tick boxes |
| Platform found from the guide's own words | AWS 262, Azure 210, Google Cloud 150, GitHub 119, Codespaces 287, your computer or Codespaces 187, your computer 96, browser 58, none 11 |
| Backend import, migration `7c4e1a9d2b6f` upgrade / downgrade / upgrade (local Postgres 16) | ok, single head |
| New tests `tests/test_lab_checklist_db.py`: save, replace, dedupe, ticks are not progress, 403 for a stranger, 401 signed out, 422 bad key and too many keys, 404 unknown lab, rows go with the lab | passed |
| Full backend suite | 198 passed |
| Playwright, 6 real labs (AWS console, Google Cloud console, Linux with video, Linux CLI, Docker practice terminal, AI in the browser) × desktop 1440 and iPhone 13 × light and dark | **24 of 24: no horizontal scroll** |
| Interaction flow (AWS lab, signed in) | Copy shows "Copied" and fills the clipboard; ticks survive a reload; Check your work opens once all steps are ticked; Complete & continue stays on the page while clean-up is left and shows "Before you go: clean up"; ticking clean-up shows "All cleaned up" and Continue; undoing done keeps the ticks; clicking a clean-up item's text ticks it, selecting its code doesn't; print opens every section; PDF saved |
| Print in the dark theme | white page, dark text, site footer hidden |
| Text lesson with code (Linux: Zero to Pro), desktop and iPhone 13 | language label and Copy shown, no horizontal scroll |

Screenshots: `docs/screenshots/lu-lab-page/`.

## Independent review (separate agent)

No security, auth or migration findings (guide HTML is the backend-sanitised `labs.description`; checklist keys
are validated and access-checked like lab content). Fixed:

1. A second clean-up section showed the first one's list and hid its own text: only the first is the checklist now.
2. A bold "Goal:" or "Check your work" label inside a step split the step: labels start a section only before the
   steps (goal, where, before) or after the last step (check, clean-up, troubleshooting).
3. Printing in the dark theme gave light text on white, and the footer printed.
4. A failed save was never shown and dropped the change: now the progress bar says it couldn't save, the change
   is kept and retried, and pending ticks are saved when the tab is hidden or closed.
5. "Nothing to clean up in the cloud, but stop your Codespace" counted as nothing to clean up.
6. Clean-up text, code and lists were re-ordered, and numbered lists lost their numbers: kept in place now.
7. Going back to a lab could show the first load's ticks: the tab keeps the newest ticks per lab.
8. Jumping to a step left a stray `tabindex` behind.
9. Two quick changes (tick a clean-up item, then mark the lab done) could undo each other.
10. A `#` title or an "Introduction" heading counted as a step; two items with the same text shared a key.
11. The done box announced its whole panel on every change; only the count is a live region now.
12. Selecting a command inside a clean-up item ticked it; code in the done box had no Copy button.

Found by the corpus re-run after these fixes: a "Reference solution" heading after Check your work counted as a
step and hid that guide's check; it is a model answer now.
