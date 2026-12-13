"""The generator's stages: outline, content and report. Each is resumable: files that exist are skipped unless forced."""

from __future__ import annotations

import datetime as dt
import json
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from . import core, prompts
from .core import (
    INPUTS,
    MODEL,
    OutlineError,
    ROOT,
    UsageLog,
    course_dir,
    course_title,
    iter_lessons,
    lab_path,
    lesson_dir,
    load_outline,
    outline_path,
    quiz_path,
    read_json,
    totals,
    validate_outline,
    write_json,
)
from .jobfile import assemble_job, lab_problems, style_problems, validate_with_renderer
from .llm import Call, Client, GenerationError, print_estimate
from .sample import load_published, parse_sample
from .schemas import LESSON_CONTENT_SCHEMA, OUTLINE_SCHEMA, QUIZ_SCHEMA, quiz_problems, rebalance

PILOT = "devops-continuous-integration-and-deployment"


def _rel(p: Path) -> str:
    try:
        return str(Path(p).resolve().relative_to(ROOT))
    except ValueError:
        return str(p)


# =============================================================================================
# Outline
# =============================================================================================


def sample_paths(slug: str) -> tuple[Path, Path]:
    return INPUTS / f"SAMPLE-{slug}.md", INPUTS / f"SAMPLE-{slug}.finish.json"


def from_sample(slug: str, *, force: bool = False, title: str | None = None, log=print) -> Path:
    """Approved sample Markdown (+ its .finish.json) -> outline.json. No API call."""
    md_path, finish_path = sample_paths(slug)
    out = outline_path(slug)
    if out.exists() and not force:
        log(f"skip: {_rel(out)} exists (use --force to rebuild it from the sample)")
        return out
    plan = _plan_entry(slug)
    outline = parse_sample(
        md_path.read_text(encoding="utf-8"),
        slug=slug,
        title=title or (plan or {}).get("title") or slug,
        library=read_json(INPUTS / "library.json"),
        published=load_published(INPUTS / "published-lessons.json"),
    )
    if finish_path.exists():
        apply_finish(outline, read_json(finish_path))
    outline["source"] = f"approved sample {md_path.name} (converted without an API call)"
    errs = validate_outline(outline)
    if errs:
        raise OutlineError("the converted sample has problems:\n  " + "\n  ".join(errs))
    write_json(out, outline)
    log(f"wrote {_rel(out)}: {len(outline['sections'])} sections, {len(iter_lessons(outline))} lessons")
    return out


def apply_finish(outline: dict, finish: dict) -> None:
    for k in ("subtitle", "project", "prerequisites", "page"):
        if k in finish:
            outline[k] = finish[k]
    by_title = {l["title"]: l for s in outline["sections"] for l in s["lessons"]}
    for title, patch in finish.get("lessons", {}).items():
        if title not in by_title:
            raise OutlineError(f"finish file: no lesson titled {title!r}")
        by_title[title].update(patch)
    labs = {lab["title"]: lab for s in outline["sections"] for lab in s["labs"]}
    for title, patch in finish.get("labs", {}).items():
        if title not in labs:
            raise OutlineError(f"finish file: no lab titled {title!r}")
        labs[title].update(patch)
    sections = {s["title"]: s for s in outline["sections"]}
    for title, focus in finish.get("quizzes", {}).items():
        if title not in sections:
            raise OutlineError(f"finish file: no section titled {title!r}")
        sections[title]["quiz"]["focus"] = focus


def _plan_entry(slug: str) -> dict | None:
    plan = read_json(INPUTS / "catalog-plan.json")
    for e in plan.get("courses", []) + plan.get("new_courses", []):
        if e.get("slug") == slug:
            return e
    return None


def _shared_refs_planned(exclude: str) -> dict:
    """Shared lessons other course outlines already planned: {ref: title}."""
    out = {}
    for p in sorted(core.CUR.glob("*/outline.json")):
        if p.parent.name == exclude:
            continue
        try:
            o = read_json(p)
        except Exception:
            continue
        for s in o.get("sections", []):
            for l in s.get("lessons", []):
                if l.get("ref"):
                    out[l["ref"]] = l.get("title", "")
    return dict(sorted(out.items()))


def outline_from_answer(slug: str, data: dict) -> dict:
    """The model's OUTLINE_SCHEMA answer -> outline.json shape."""
    sections = []
    for s in data["sections"]:
        lessons = []
        for l in s["lessons"]:
            item = {
                "ref": l.get("ref") or None,
                "kind": l["kind"],
                "title": l["title"].strip(),
                "minutes": l["minutes"],
                "after": l.get("after", ""),
                "covers": l.get("covers", []),
                "show": l.get("show", ""),
                "exam": l.get("exam", []),
            }
            if l.get("analogy"):
                item["analogy"] = l["analogy"]
            if l["kind"] == "recorded":
                item["reuse_from"] = {"course": l.get("reuse_course", ""), "title": l.get("reuse_title") or l["title"]}
                item["ref"] = None
            lessons.append(item)
        sections.append({"title": s["title"].strip(), "lessons": lessons, "quiz": {"focus": s["quiz_focus"]}, "labs": s["labs"]})
    outline = {
        "slug": slug,
        "title": data["title"],
        "subtitle": data.get("subtitle", ""),
        "level": data.get("level", ""),
        "project": data.get("project", ""),
        "prerequisites": data.get("prerequisites", []),
        "exam": {"code": data["exam_code"], "domains": data["exam_domains"]} if data.get("exam_code") else None,
        "page": data["page"],
        "sections": sections,
        "notes": data.get("notes", []),
        "source": f"generated by {MODEL}",
    }
    return outline


def outline_stage(slug: str, *, force: bool = False, dry_run: bool = False, log=print) -> None:
    out = outline_path(slug)
    if out.exists() and not force:
        log(f"skip: {_rel(out)} exists (use --force to regenerate it)")
        return
    md_path, _ = sample_paths(slug)
    if md_path.exists():
        from_sample(slug, force=force, log=log)
        return
    plan = _plan_entry(slug)
    if plan is None:
        raise OutlineError(f"{slug} is not in curriculum/_inputs/catalog-plan.json")
    golden_path = outline_path(PILOT)
    if not golden_path.exists():
        raise OutlineError(f"the golden example {_rel(golden_path)} is missing; run: from-sample {PILOT}")
    catalog = read_json(INPUTS / "catalog-plan.json")
    system = prompts.outline_system(read_json(golden_path), read_json(INPUTS / "library.json"), catalog.get("domain_modules", {}))
    old_path = INPUTS / "courses" / f"{slug}.json"
    old = read_json(old_path) if old_path.exists() else None
    published = load_published(INPUTS / "published-lessons.json").get(slug)
    user = prompts.outline_prompt(plan, old if old and old.get("status") != "published" else None, published, _shared_refs_planned(slug))
    client = Client(slug, dry_run=dry_run, log=log)
    feedback: list[str] = []
    for attempt in (1, 2):
        u = user if not feedback else user + "\n\nYour previous outline failed these checks. Fix every one and return the whole outline again:\n- " + "\n- ".join(feedback)
        res = client.run(Call("outline" if attempt == 1 else "outline-retry", "outline", system, u, OUTLINE_SCHEMA))
        if dry_run:
            print_estimate(client.stats)
            return
        outline = outline_from_answer(slug, json.loads(res.text))
        feedback = validate_outline(outline)
        if not feedback:
            write_json(out, outline)
            log(f"wrote {_rel(out)}: {len(outline['sections'])} sections, {len(iter_lessons(outline))} lessons")
            return
    write_json(course_dir(slug) / "outline.failed.json", {"outline": outline, "problems": feedback})
    raise OutlineError(f"outline still failed its checks after one retry; see {_rel(course_dir(slug) / 'outline.failed.json')}")


# =============================================================================================
# Content
# =============================================================================================


def plan_content(outline: dict, *, only: set[str] | None = None, force: bool = False) -> list[tuple[str, dict]]:
    """Work items still to do: ("lesson", {...}), ("quiz", {...}), ("lab", {...}).

    A shared lesson (key = its ref) is generated once and then reused by every course: it is skipped when its
    files exist, even with --force, unless --only names it."""
    slug = outline["slug"]
    items: list[tuple[str, dict]] = []
    for r in iter_lessons(outline):
        if r.key is None:
            continue  # already recorded in a published course
        name = f"lesson:{r.key}"
        if only and r.key not in only and name not in only:
            continue
        done = (lesson_dir(r.key) / "job.json").exists() and (lesson_dir(r.key) / "notes.md").exists()
        if done and not ((force and not r.shared) or (only and (r.key in only or name in only) and force)):
            continue
        items.append(("lesson", {"item": name, "ref": r}))
    for si, s in enumerate(outline["sections"], start=1):
        name = f"quiz:{si:02d}"
        if (not only or name in only) and (force or not quiz_path(slug, si).exists()):
            items.append(("quiz", {"item": name, "section": si}))
        for ki, _lab in enumerate(s.get("labs", []), start=1):
            name = f"lab:{si:02d}-{ki}"
            if (not only or name in only) and (force or not lab_path(slug, si, ki).exists()):
                items.append(("lab", {"item": name, "section": si, "lab": ki}))
    return items


class ContentRun:
    def __init__(self, outline: dict, client: Client, log=print):
        self.outline = outline
        self.slug = outline["slug"]
        self.client = client
        self.log = log
        self.system = prompts.system_blocks(outline)
        self.failures: dict[str, list[str]] = {}
        self.written: list[str] = []
        self.lock = threading.Lock()

    # each item: build the call, check the answer, retry once with the problems fed back
    def call_for(self, kind: str, spec: dict, feedback: list[str] | None = None) -> Call:
        if kind == "lesson":
            r = spec["ref"]
            return Call(spec["item"] + ("-retry" if feedback else ""), "lesson", self.system, prompts.lesson_prompt(self.outline, r, shared=r.shared, feedback=feedback), LESSON_CONTENT_SCHEMA)
        if kind == "quiz":
            return Call(spec["item"] + ("-retry" if feedback else ""), "quiz", self.system, prompts.quiz_prompt(self.outline, spec["section"], feedback=feedback), QUIZ_SCHEMA)
        user = prompts.lab_prompt(self.outline, spec["section"], spec["lab"])
        if feedback:
            user += "\n\nYour previous answer failed these checks. Fix every one and return the whole lab again:\n- " + "\n- ".join(feedback)
        return Call(spec["item"] + ("-retry" if feedback else ""), "lab", self.system, user, None)

    def check(self, kind: str, spec: dict, text: str):
        """Returns (problems, artifact) for an answer."""
        if kind == "lesson":
            r = spec["ref"]
            data = json.loads(text)
            job = assemble_job(data, key=r.key, lesson_title=r.lesson["title"], slug=self.slug, course_title=course_title(self.outline))
            problems = validate_with_renderer(job) + style_problems(job, data["notes_md"], r.lesson["title"])
            return problems, {"job": job, "notes": data["notes_md"], "youtube": data["youtube"]}
        if kind == "quiz":
            qs = json.loads(text)["questions"]
            return quiz_problems(qs), qs
        title = self.outline["sections"][spec["section"] - 1]["labs"][spec["lab"] - 1]["title"]
        md = text.strip()
        return lab_problems(md, title), md

    def save(self, kind: str, spec: dict, art) -> None:
        if kind == "lesson":
            r = spec["ref"]
            d = lesson_dir(r.key)
            d.mkdir(parents=True, exist_ok=True)
            (d / "notes.md").write_text(art["notes"].strip() + "\n", encoding="utf-8")
            write_json(d / "job.json", art["job"])
            write_json(d / "meta.json", {
                "key": r.key,
                "title": r.lesson["title"],
                "shared": r.shared,
                "first_course": self.slug,
                "model": MODEL,
                "generated": dt.date.today().isoformat(),
                "youtube_source": art["youtube"],
            })
            self.written += [str(d / "notes.md"), str(d / "job.json")]
        elif kind == "quiz":
            si = spec["section"]
            s = self.outline["sections"][si - 1]
            qs = rebalance(art, seed=f"{self.slug}:{si}")
            write_json(quiz_path(self.slug, si), {"section": s["title"], "title": f"{s['title']}: Section Quiz", "questions": qs})
            self.written.append(str(quiz_path(self.slug, si)))
        else:
            p = lab_path(self.slug, spec["section"], spec["lab"])
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(art + "\n", encoding="utf-8")
            self.written.append(str(p))

    def finish_item(self, kind: str, spec: dict, text: str, *, retry_live: bool = True) -> None:
        try:
            problems, art = self.check(kind, spec, text)
            if problems and retry_live:
                self.log(f"{spec['item']}: {len(problems)} problem(s), retrying once")
                res = self.client.run(self.call_for(kind, spec, problems))
                problems, art = self.check(kind, spec, res.text)
            if problems:
                raise GenerationError("; ".join(problems[:12]))
            self.save(kind, spec, art)
            self.log(f"ok: {spec['item']}")
            with self.lock:
                self.failures.pop(spec["item"], None)
        except (GenerationError, json.JSONDecodeError, KeyError, ValueError) as e:
            with self.lock:
                self.failures[spec["item"]] = [str(e)[:2000]]
            self.log(f"FAILED: {spec['item']}: {str(e)[:300]}")

    def one(self, kind: str, spec: dict) -> None:
        try:
            res = self.client.run(self.call_for(kind, spec))
        except GenerationError as e:
            with self.lock:
                self.failures[spec["item"]] = [str(e)]
            self.log(f"FAILED: {spec['item']}: {e}")
            return
        if self.client.dry_run:
            return
        self.finish_item(kind, spec, res.text)


def content_stage(slug: str, *, only: set[str] | None = None, force: bool = False, batch: bool = False, concurrency: int = 4, dry_run: bool = False, log=print) -> dict:
    outline = load_outline(slug)
    items = plan_content(outline, only=only, force=force)
    reused = [r.key for r in iter_lessons(outline) if r.key and r.shared and (lesson_dir(r.key) / "job.json").exists()]
    log(f"{slug}: {len(items)} item(s) to write ({sum(1 for k, _ in items if k == 'lesson')} lessons, "
        f"{sum(1 for k, _ in items if k == 'quiz')} quizzes, {sum(1 for k, _ in items if k == 'lab')} labs); "
        f"{len(reused)} shared lesson(s) already written are reused")
    client = Client(slug, dry_run=dry_run, log=log)
    run = ContentRun(outline, client, log=log)
    if not items:
        return {"written": [], "failures": {}}
    if batch:
        calls = [run.call_for(k, s) for k, s in items]
        results = client.run_batch(calls)
        if not dry_run:
            for (k, s), c in zip(items, calls):
                r = results[c.item]
                if isinstance(r, Exception):
                    run.failures[s["item"]] = [str(r)]
                    log(f"FAILED: {s['item']}: {r}")
                else:
                    run.finish_item(k, s, r.text)  # a failed check is retried live, once
    else:
        # the first call writes the prompt cache; the rest read it in parallel
        run.one(*items[0])
        with ThreadPoolExecutor(max_workers=max(1, concurrency)) as pool:
            list(pool.map(lambda it: run.one(*it), items[1:]))
    if dry_run:
        print_estimate(client.stats)
        log(f"prompts written to {_rel(course_dir(slug) / '_dry-run')}/ (not committed)")
        return {"written": [], "failures": {}}
    fail_path = course_dir(slug) / "failures.json"
    old = read_json(fail_path) if fail_path.exists() else {}
    done = {s["item"] for _, s in items} - set(run.failures)
    merged = {k: v for k, v in old.items() if k not in done}
    merged.update(run.failures)
    write_json(fail_path, dict(sorted(merged.items())))
    return {"written": run.written, "failures": run.failures}


# =============================================================================================
# Check (offline) and report
# =============================================================================================


def check_stage(slug: str, log=print) -> list[str]:
    """Re-checks what is on disk without the API: the outline, every generated job (validate-jobs --strict), quizzes and labs."""
    problems = []
    outline = load_outline(slug)
    for r in iter_lessons(outline):
        if not r.key:
            continue
        jp = lesson_dir(r.key) / "job.json"
        if jp.exists():
            job = read_json(jp)
            notes = (lesson_dir(r.key) / "notes.md").read_text(encoding="utf-8") if (lesson_dir(r.key) / "notes.md").exists() else ""
            for p in validate_with_renderer(job) + style_problems(job, notes, job["lesson_title"]):
                problems.append(f"lesson {r.key}: {p}")
    for si, s in enumerate(outline["sections"], start=1):
        qp = quiz_path(slug, si)
        if qp.exists():
            for p in quiz_problems(read_json(qp)["questions"]):
                problems.append(f"quiz {si:02d}: {p}")
        for ki, lab in enumerate(s.get("labs", []), start=1):
            lp = lab_path(slug, si, ki)
            if lp.exists():
                for p in lab_problems(lp.read_text(encoding="utf-8"), lab["title"]):
                    problems.append(f"lab {si:02d}-{ki}: {p}")
    for p in problems:
        log(p)
    log(f"{slug}: {len(problems)} problem(s)")
    return problems


def report_stage(slug: str, log=print) -> Path:
    outline = load_outline(slug)
    refs = iter_lessons(outline)
    rows = []
    n_done = n_reused = n_recorded = n_missing = 0
    for r in refs:
        if r.key is None:
            n_recorded += 1
            state = f"recorded in {r.lesson['reuse_from']['course']}"
        elif (lesson_dir(r.key) / "job.json").exists():
            meta = read_json(lesson_dir(r.key) / "meta.json") if (lesson_dir(r.key) / "meta.json").exists() else {}
            if meta.get("first_course") and meta["first_course"] != slug:
                n_reused += 1
                state = f"reused (written for {meta['first_course']})"
            else:
                n_done += 1
                state = "written"
        else:
            n_missing += 1
            state = "missing"
        rows.append(f"| {r.position:03d} | `{r.key or '-'}` | {r.lesson['title']} | {r.lesson['minutes']} | {state} |")
    quizzes = sum(1 for si in range(1, len(outline["sections"]) + 1) if quiz_path(slug, si).exists())
    labs_total = sum(len(s.get("labs", [])) for s in outline["sections"])
    labs = sum(1 for si, s in enumerate(outline["sections"], start=1) for ki in range(1, len(s.get("labs", [])) + 1) if lab_path(slug, si, ki).exists())
    fail_path = course_dir(slug) / "failures.json"
    failures = read_json(fail_path) if fail_path.exists() else {}
    calls = UsageLog(slug).read()
    t = totals(calls)
    by_kind: dict[str, dict] = {}
    for c in calls:
        k = c["item"].split(":")[0].replace("-retry", "")
        by_kind.setdefault(k, []).append(c)
    lines = [
        f"# Generation report: {outline['title']}",
        "",
        f"Course `{slug}` · model `{MODEL}` · updated {dt.date.today().isoformat()}",
        "",
        "## Counts",
        "",
        "| | Done | Total |",
        "|---|---:|---:|",
        f"| Lessons written for this course | {n_done} | {len(refs) - n_recorded} |",
        f"| Shared lessons reused from another course | {n_reused} | |",
        f"| Lessons already recorded elsewhere (no new video) | {n_recorded} | |",
        f"| Lessons still missing | {n_missing} | |",
        f"| Section quizzes (10 questions each) | {quizzes} | {len(outline['sections'])} |",
        f"| Labs | {labs} | {labs_total} |",
        "",
        "## Failures",
        "",
    ]
    lines += [f"- `{k}`: {'; '.join(v)[:500]}" for k, v in failures.items()] or ["None."]
    lines += [
        "",
        "## Token usage and cost",
        "",
        f"{t['calls']} API calls · input {t['input']:,} · cache write {t['cache_write']:,} · cache read {t['cache_read']:,} · output {t['output']:,} (thinking included) · **${t['usd']:.2f}**",
        "",
        "Prices (USD per million tokens): input $4, 5-minute cache write $5, cache read $0.20, output $20; Message Batches 50% off. Per-call detail: `usage.json`.",
        "",
    ]
    if by_kind:
        lines += ["| Kind | Calls | Output tokens | USD |", "|---|---:|---:|---:|"]
        for k, cs in sorted(by_kind.items()):
            kt = totals(cs)
            lines.append(f"| {k} | {kt['calls']} | {kt['output']:,} | {kt['usd']:.2f} |")
        lines.append("")
    lines += ["## Lessons", "", "| # | Key | Title | Min | State |", "|---:|---|---|---:|---|", *rows, ""]
    p = course_dir(slug) / "REPORT.md"
    p.write_text("\n".join(lines), encoding="utf-8")
    log(f"wrote {_rel(p)}")
    return p
