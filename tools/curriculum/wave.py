#!/usr/bin/env python3
"""Drives the Curriculum workflow over a list of courses, one at a time (shared lessons are written once, so
each course's PR is merged before the next starts): generate (Batch API) -> merge the PR -> wait for the deploy
-> import dry run -> import (--replace --clear-progress). Needs the gh CLI with access to wm-lms.

    python3 tools/curriculum/wave.py <slug> [<slug> ...]      # see docs/curriculum-resume.md for the list

Resumable: state.json and drive.log in $WAVE_DIR (default .wave/, git-ignored). Each invocation works until
all courses are done or ~105 minutes pass, then exits with code 3 (re-run to continue)."""
import json, os, subprocess, sys, time, re
from pathlib import Path

R = "webmagicinformatica/wm-lms"
HERE = Path(os.environ.get("WAVE_DIR", ".wave"))
HERE.mkdir(parents=True, exist_ok=True)
STATE = HERE / "state.json"
DEADLINE = time.time() + 105 * 60
COURSES = sys.argv[1:]


def gh(*args, check=True):
    p = subprocess.run(["gh", "api", *args], capture_output=True, text=True)
    if check and p.returncode != 0:
        raise RuntimeError(f"gh api {' '.join(args)}: {p.stderr.strip()[:300]}")
    return p.stdout


def ghj(*args):
    return json.loads(gh(*args) or "null")


def log(msg):
    line = f"{time.strftime('%H:%M:%S', time.gmtime())} {msg}"
    print(line, flush=True)
    with open(HERE / "drive.log", "a") as f:
        f.write(line + "\n")


def save(st):
    STATE.write_text(json.dumps(st, indent=1))


def latest_run(workflow, after):
    runs = ghj(f"repos/{R}/actions/workflows/{workflow}/runs?per_page=5")["workflow_runs"]
    runs = [r for r in runs if r["created_at"] >= after]
    return runs[-1] if runs else None  # oldest after the dispatch time


def dispatch(workflow, **inputs):
    t0 = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - 5))
    args = ["-X", "POST", f"repos/{R}/actions/workflows/{workflow}/dispatches", "-f", "ref=main"]
    for k, v in inputs.items():
        args += (["-F", f"inputs[{k}]={str(v).lower()}"] if isinstance(v, bool) else ["-f", f"inputs[{k}]={v}"])
    gh(*args)
    for _ in range(20):
        time.sleep(6)
        r = latest_run(workflow, t0)
        if r:
            return r["id"]
    raise RuntimeError(f"no run appeared for {workflow}")


def run_state(rid):
    r = ghj(f"repos/{R}/actions/runs/{rid}")
    return r["status"], r.get("conclusion")


def wait_run(rid):
    """True/False when finished, None when the deadline passed first."""
    while time.time() < DEADLINE:
        s, c = run_state(rid)
        if s == "completed":
            return c == "success"
        time.sleep(45)
    return None


def run_log(rid):
    jid = ghj(f"repos/{R}/actions/runs/{rid}/jobs")["jobs"][0]["id"]
    raw = gh(f"repos/{R}/actions/jobs/{jid}/logs", check=False)
    return [re.sub(r"^\S+Z ", "", ln) for ln in raw.splitlines()]


def report(slug):
    import base64
    try:
        c = ghj(f"repos/{R}/contents/curriculum/{slug}/REPORT.md?ref=curriculum/{slug}")
        txt = base64.b64decode(c["content"]).decode()
    except Exception:
        return {}
    cost = re.search(r"\*\*\$([0-9.,]+)\*\*", txt)
    fails = txt.split("## Failures", 1)[1].split("##", 1)[0].strip() if "## Failures" in txt else "?"
    return {"cost": float(cost.group(1).replace(",", "")) if cost else None, "failures": fails[:400]}


def step(slug, st):
    c = st.setdefault(slug, {"phase": "generate"})
    ph = c["phase"]
    if ph == "generate":
        if not c.get("run"):
            c["run"] = dispatch("curriculum.yml", course=slug, stage="all", dry_run=False, batch=True)
            c["attempts"] = c.get("attempts", 0) + 1
            save(st); log(f"{slug}: generating (run {c['run']}, attempt {c['attempts']})")
        ok = wait_run(c["run"])
        if ok is None:
            return False
        if not ok:
            log(f"{slug}: generator run {c['run']} failed")
            if c["attempts"] < 2:
                c["run"] = None; save(st); return True  # retry once (resumes on the course branch)
            c["phase"] = "failed"; save(st); return True
        c["phase"] = "merge"; save(st)
    if c["phase"] == "merge":
        prs = ghj(f"repos/{R}/pulls?state=open&head=webmagicinformatica:curriculum/{slug}")
        if not prs:
            log(f"{slug}: no PR found"); c["phase"] = "failed"; save(st); return True
        c["pr"] = prs[0]["number"]; c.update(report(slug))
        res = ghj("-X", "PUT", f"repos/{R}/pulls/{c['pr']}/merge", "-f", "merge_method=squash")
        log(f"{slug}: PR #{c['pr']} merged={res.get('merged')} cost=${c.get('cost')} failures: {c.get('failures')}")
        c["merged_at"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() - 5))
        c["phase"] = "deploy"; save(st)
    if c["phase"] == "deploy":
        if not c.get("deploy"):
            for _ in range(30):
                runs = ghj(f"repos/{R}/actions/runs?branch=main&event=push&per_page=5")["workflow_runs"]
                runs = [r for r in runs if r["created_at"] >= c["merged_at"] and r["name"] == "Build and deploy"]
                if runs:
                    c["deploy"] = runs[-1]["id"]; save(st); break
                time.sleep(10)
            else:
                log(f"{slug}: no deploy run found"); c["phase"] = "failed"; save(st); return True
        ok = wait_run(c["deploy"])
        if ok is None:
            return False
        if not ok:
            log(f"{slug}: deploy {c['deploy']} failed"); c["phase"] = "failed"; save(st); return True
        c["phase"] = "import-dry"; save(st)
    if c["phase"] in ("import-dry", "import"):
        dry = c["phase"] == "import-dry"
        args = f"{slug} --replace --clear-progress" + (" --dry-run" if dry else "")
        rid = dispatch("run-course-script.yml", script="import_course_outline", args=args)
        ok = wait_run(rid)
        if ok is None:
            return False
        lines = [ln for ln in run_log(rid) if re.match(r"(refus|would|warning|backup|cleared|page:|imported|import )", ln)]
        summary = " | ".join(ln[:300] for ln in lines[-5:])
        if not ok:
            log(f"{slug}: import{' dry run' if dry else ''} refused/failed: {summary}")
            c["phase"] = "needs-owner"; c["import_note"] = summary; save(st); return True
        log(f"{slug}: import{' dry run' if dry else ''} ok: {summary}")
        c["phase"] = "import" if dry else "done"; save(st)
    return True


def main():
    st = json.loads(STATE.read_text()) if STATE.exists() else {}
    for slug in COURSES:
        if st.get(slug, {}).get("phase") in ("done", "failed", "needs-owner"):
            continue
        while st.get(slug, {}).get("phase") not in ("done", "failed", "needs-owner"):
            if time.time() >= DEADLINE or not step(slug, st):
                log("pausing (time slice over); re-run to continue")
                return 3
    total = sum((v.get("cost") or 0) for v in st.values())
    log(f"wave finished: " + ", ".join(f"{k}={v['phase']}" for k, v in st.items()) + f"; generator cost ${total:.2f}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
