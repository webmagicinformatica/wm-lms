# Working rules for this repository (from the owner)

Start with `docs/HANDOFF.md` (setup, deploy, architecture, Azure), then `docs/BLUEPRINT.md` (the plan
and how we work) and `docs/TRACKER.md` (every work item and what's waiting on the owner).

1. **Plan first.** Before building a phase, improve its plan in `docs/BLUEPRINT.md` ("Improved before
   building"), bump the version, and turn it into tracker items.
2. **One tracker.** `docs/TRACKER.md`: IDs (`P2-03`), statuses `todo` / `in_progress` / `blocked` / `done`,
   owner Claude or You, a "Waiting on you" box. **Update it before starting a task** (set `in_progress`)
   and when it ships (`done` with the PR number). New owner requests become items right away.
3. **Decisions as questions with options.** Record answers in BLUEPRINT "Decisions agreed" and as a
   decision row in the tracker.
4. **Documentation ships with the code**: `HANDOFF.md` and feature docs (internal), `docs/guides/`
   learner and admin guides (external), admin help text, `docs/CHANGELOG.md`.
5. **Tested before done**: typecheck, lint, backend import, migrations, API checks, Playwright screenshots
   on desktop and phone with no horizontal scroll, a report in `docs/testing/`, and an independent review;
   fix findings and re-check.
6. **The UI has to impress**: polished, consistent with the site, great on phones.
7. **Multi-agent builds with model routing** (owner approved 29 Nov): parallel build streams, a different
   agent reviews finished work; stronger models for architecture, security and UI, lighter ones for docs,
   tests and mechanical sweeps.
8. **Work autonomously, phase by phase.** Don't wait between items; owner-only items go to "Waiting on
   you" and work continues around them.
9. **Ship**: feature branch → PR → merge → deploy (merge to `main` deploys). The owner has authorised
   merging and deploying without asking each time.
10. **Only build what is sold now**: self-paced courses, mock tests and Premium Career. Live classes,
    classrooms, events and the old monthly plans are switched off; don't add features or admin surface
    for them unless asked.
11. **Every lab and lab video follows `docs/lab-rules.md`** (owner, 2 Jan 2027), in every course: teach a complete
    beginner, do it for real on a real machine, open the result in a real browser, explain each command before running it.
12. Never put secrets in code, commits, chat or plain-text env files.
