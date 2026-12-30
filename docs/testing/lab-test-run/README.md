# Lab test run (`LT-xx`): how each lab is tested

Plan: BLUEPRINT v101 "Lab test run". Tracker: section "LT". Report: [`../lab-test-run.md`](../lab-test-run.md).

## Results files

One CSV per stream in `results/` (`lt-10.csv`, `lt-20.csv` …), one row per lab, header:

```
key,course,env,mode,result,notes,rerecord
```

- `mode`: `run` (every command run here), `partial` (run as far as this container allows; notes say what wasn't),
  `static` (checked against the official docs as of 30 Dec 2026, not run).
- `result`: `pass` (no change needed), `fixed` (guide or meta changed; notes say what), `blocked` (can't be
  tested yet; notes say why, e.g. "needs AWS sandbox (Y-53)").
- `rerecord`: `yes` only when the lab has a recorded video and the fix changes what it shows.
- Notes: short, no commas inside unless the field is quoted.

## Running a lab locally

- Fresh working directory per lab under `/home/user/lt-work/<key>/`. Codespaces stand-in: the container itself, or
  `docker run` of `mcr.microsoft.com/devcontainers/universal` / `ubuntu:24.04` where a clean machine matters.
  Multipass VMs: privileged Ubuntu 24.04 containers with systemd (`jrei/systemd-ubuntu:24.04` or similar).
- Clusters: kind, named after the stream (`lt11-…`) so streams don't collide; delete them when the lab's done.
- Run each step as written. Compare the printed output with what the guide says. Run "Check your work" and the
  clean-up, and confirm nothing is left (containers, clusters, volumes, ports).
- Fix the guide where it is wrong: commands, flags, versions (pin to what works today), expected output,
  missing steps, clean-up gaps. Keep the house style (calm, plain English, numbered steps). Update `meta.json`
  `steps` / `done_when` / `cleanup` only when the guide's meaning changes.

## Rules

- Never change a lab or lesson key, a price or a publish state; no new labs, lab videos or lab page UI.
- Never touch the lab recording VM. No secrets in files, commits or chat.
- Each stream works in its own wm-content worktree and branch (`lt/<stream>`), runs
  `python3 tools/validate.py --renderer .renderer` and the unit tests before its PR, and a different agent reviews
  the fixes before merge.

## Shared status file for other sessions

`docs/testing/lab-test-results.json` (on main) holds every live course's lab, keyed by lab key:
`{ "status": "pass" | "fixed" | "blocked" | "untested", "checked", "how": "run" | "static", "note", "pr" }`.
A lab moves out of `untested` only once its batch's wm-content PR is merged. The lab-videos session records a
lab only when it is `pass` or `fixed`. Rebuilt from the CSVs with `build-json.py` (lead's scratch tooling).
