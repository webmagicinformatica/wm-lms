"""Unit tests for the curriculum generator's non-API parts (tools/curriculum). No network, no API key.

    python3 -m unittest discover -s tools/tests -t .      (from the wm-lms root; needs `markdown`)

The validate-jobs tests need node and a wm-course-renderer checkout (RENDERER_DIR, .renderer/ or
../wm-course-renderer); without one they are skipped and the prompt tests use a stand-in script guide.
"""

from __future__ import annotations

import copy
import io
import json
import os
import shutil
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from tools.curriculum import assign, bundle, core, jobfile, llm, schemas, stages  # noqa: E402
from tools.curriculum.sample import parse_sample  # noqa: E402

PILOT = "devops-continuous-integration-and-deployment"
# The renderer's example job (jobs/_example/001-3f6c2a1e-....json), copied as a fixture.
EXAMPLE = Path(__file__).resolve().parent / "fixtures" / "example-job.json"


def _find_renderer() -> Path | None:
    try:
        return core.renderer_dir()
    except core.OutlineError:
        return None


REAL_RENDERER = _find_renderer()
HAS_VALIDATOR = shutil.which("node") is not None and REAL_RENDERER is not None
NEEDS_VALIDATOR = "node and a wm-course-renderer checkout (RENDERER_DIR) are needed for validate-jobs"
try:
    import markdown  # noqa: F401

    HAS_MARKDOWN = True
except ImportError:  # CI installs it (tools/curriculum/requirements.txt); locally the bundle tests are skipped
    HAS_MARKDOWN = False


def pilot() -> dict:
    return core.read_json(ROOT / "curriculum" / PILOT / "outline.json")


def example_answer() -> dict:
    """The renderer's example job, in the shape the model returns (LESSON_CONTENT_SCHEMA)."""
    job = core.read_json(EXAMPLE)
    lines = [{"cap": "", "say": "", **l} for l in job["script"]["lines"]]
    scenes = []
    for s in job["scene_plan"]["scenes"]:
        scenes.append({"items": [], "answer": "", "code": "", "language": "", **s,
                       "cues": [{"item": -1, **c} for c in s.get("cues", [])]})
    return {
        "notes_md": "# How DNS Turns a Name into an Address\n\n" + ("Words about DNS. " * 400),
        "script": {**job["script"], "lines": lines},
        "scenes": scenes,
        "youtube": {"summary": "You will follow one DNS lookup.", "hashtags": ["DNS", "Networking"], "tags": ["DNS", "DNS resolver", "networking basics"]},
    }


def quiz(n=10, longest_right=False) -> list[dict]:
    out = []
    for i in range(n):
        opts = [f"Option text number {i}-{k}" for k in range(4)]
        if longest_right:
            opts[2] = opts[2] + " with a lot of extra specific detail that gives it away"
        out.append({"question": f"Question {i}: what happens when step {i} runs?", "options": opts, "correct_index": 2, "explanation": "Because of how runners work."})
    return out


class TempTree(unittest.TestCase):
    """Points the generator's curriculum/, curriculum/lessons/, outlines and renderer jobs/ folders at a temp
    directory, and the renderer at the real checkout (or a stand-in with only a script guide)."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        renderer = REAL_RENDERER
        if renderer is None:
            renderer = self.tmp / "renderer"
            (renderer / "docs").mkdir(parents=True)
            (renderer / "src").mkdir()
            (renderer / "docs" / "script-guide.md").write_text("# Script guide (stand-in for the tests)\n")
            (renderer / "src" / "cli.js").write_text("process.exit(1)\n")
        self.patches = [
            mock.patch.object(core, "CUR", self.tmp / "curriculum"),
            mock.patch.object(core, "LESSONS", self.tmp / "curriculum" / "lessons"),
            mock.patch.object(core, "JOBS", self.tmp / "jobs"),
            mock.patch.object(core, "OUTLINES", self.tmp / "outlines"),
            mock.patch.object(core, "RENDERER", renderer),
        ]
        for p in self.patches:
            p.start()
        core.write_json(self.tmp / "curriculum" / PILOT / "outline.json", pilot())

    def tearDown(self):
        for p in self.patches:
            p.stop()
        shutil.rmtree(self.tmp, ignore_errors=True)


class OutlineTests(unittest.TestCase):
    def test_pilot_outline_is_valid_and_complete(self):
        o = pilot()
        self.assertEqual(core.validate_outline(o), [])
        self.assertEqual(len(o["sections"]), 12)
        self.assertEqual(len(core.iter_lessons(o)), 62)
        self.assertTrue(all(len(s["quiz"]["focus"]) == 10 for s in o["sections"]))
        self.assertEqual(sum(len(s["labs"]) for s in o["sections"]), 37)
        for s in o["sections"]:
            after = [lab["after_lesson"] for lab in s["labs"]]
            self.assertEqual(after, sorted(after))
            self.assertTrue(all(5 <= lab["minutes"] <= 20 for lab in s["labs"]))  # short labs (owner, 14 Dec): 32 + 5 capstone parts
        self.assertEqual(o["exam"]["code"], "GH-200")
        self.assertTrue(o["page"]["seo_title"])

    def test_sample_parser_reads_every_lesson_kind(self):
        md = (core.INPUTS / f"SAMPLE-{PILOT}.md").read_text(encoding="utf-8")
        o = parse_sample(md, slug=PILOT, title="CI/CD with GitHub Actions", library=core.read_json(core.INPUTS / "library.json"),
                         published=core.read_json(core.INPUTS / "published-lessons.json"))
        lessons = {l["title"]: l for s in o["sections"] for l in s["lessons"]}
        hosted = next(l for l in lessons.values() if l.get("ref") == "gh-actions.21")
        self.assertIn("setup-*", hosted["title"])  # the escaped \* in the sample
        self.assertEqual(hosted["exam"], ["D4"])
        rec = next(l for l in lessons.values() if l["kind"] == "recorded")
        self.assertEqual(rec["reuse_from"]["course"], "docker-zero-to-pro")
        self.assertTrue(rec["title"].startswith("Docker in CI with GitHub Actions"))
        reuse = next(l for l in lessons.values() if l.get("ref") == "core-cicd.01")
        self.assertEqual(reuse["kind"], "reuse")
        self.assertTrue(reuse["after"])  # from the library summary

    def test_validator_catches_import_breaking_problems(self):
        o = pilot()
        bad = copy.deepcopy(o)
        bad["sections"][0]["lessons"][1]["title"] = bad["sections"][0]["lessons"][0]["title"]
        bad["sections"][1]["quiz"]["focus"] = bad["sections"][1]["quiz"]["focus"][:9]
        bad["sections"][2]["lessons"][0]["ref"] = "Not A Ref"
        bad["sections"][3]["labs"][0]["ui_share"] = "most"
        bad["sections"][4]["title"] = bad["sections"][5]["title"]
        errs = "\n".join(core.validate_outline(bad))
        self.assertIn("duplicate lesson title", errs)
        self.assertIn("exactly 10", errs)
        self.assertIn("ref must look like", errs)
        self.assertIn("ui_share", errs)
        self.assertIn("duplicate section title", errs)

    def test_duplicate_keys_are_rejected(self):
        o = pilot()
        o["sections"][1]["lessons"][0]["ref"] = o["sections"][0]["lessons"][3]["ref"]
        self.assertTrue(any("used twice" in e for e in core.validate_outline(o)))


class KeyTests(unittest.TestCase):
    def test_key_derivation(self):
        refs = core.iter_lessons(pilot())
        keys = [r.key for r in refs]
        self.assertEqual(keys[0], f"{PILOT}.01")  # first course-only lesson
        self.assertEqual(keys[1], "core-cicd.01")  # shared: the ref
        self.assertIn(None, keys)  # the already-recorded Docker lesson
        course_only = [k for k in keys if k and k.startswith(PILOT)]
        self.assertEqual(course_only[-1], f"{PILOT}.{len(course_only):02d}")
        self.assertEqual([r.position for r in refs], list(range(1, 63)))

    def test_explicit_key_wins_and_placeholder_ids(self):
        l = {"kind": "course", "ref": None, "key": "my-course.intro"}
        self.assertEqual(core.lesson_key("my-course", l, 1), "my-course.intro")
        a, b = core.placeholder_id("gh-actions.01"), core.placeholder_id("gh-actions.02")
        self.assertRegex(a, r"^00000000-0000-4000-8000-[0-9a-f]{12}$")
        self.assertNotEqual(a, b)
        self.assertEqual(a, core.placeholder_id("gh-actions.01"))

    def test_bad_keys_and_slugs(self):
        for bad in ("../x", "", "A.B"):
            with self.assertRaises(core.OutlineError):
                core.lesson_dir(bad)
        with self.assertRaises(core.OutlineError):
            core.course_dir("Bad Slug")


class ReuseTests(TempTree):
    def _write_lesson(self, key: str, first_course: str):
        d = core.lesson_dir(key)
        d.mkdir(parents=True)
        (d / "notes.md").write_text("# x\n")
        core.write_json(d / "job.json", {"lesson_title": "x"})
        core.write_json(d / "meta.json", {"key": key, "first_course": first_course})

    def test_shared_lesson_is_generated_once(self):
        o = pilot()
        before = {s["item"] for k, s in stages.plan_content(o) if k == "lesson"}
        self.assertIn("lesson:gh-actions.01", before)
        self._write_lesson("gh-actions.01", "github-actions-gh-200-exam-prep")  # another course wrote it first
        self._write_lesson(f"{PILOT}.01", PILOT)
        after = {s["item"] for k, s in stages.plan_content(o) if k == "lesson"}
        self.assertNotIn("lesson:gh-actions.01", after)
        self.assertNotIn(f"lesson:{PILOT}.01", after)
        forced = {s["item"] for k, s in stages.plan_content(o, force=True) if k == "lesson"}
        self.assertNotIn("lesson:gh-actions.01", forced)  # --force never rewrites a shared lesson
        self.assertIn(f"lesson:{PILOT}.01", forced)
        named = stages.plan_content(o, only={"gh-actions.01"}, force=True)
        self.assertEqual([s["item"] for _, s in named], ["lesson:gh-actions.01"])
        self.assertEqual(len(before), 61)  # 62 lessons minus the recorded one

    def test_quizzes_and_labs_are_planned_per_section(self):
        items = stages.plan_content(pilot())
        self.assertEqual(sum(1 for k, _ in items if k == "quiz"), 12)
        self.assertEqual(sum(1 for k, _ in items if k == "lab"), 37)
        only = stages.plan_content(pilot(), only={"quiz:03", "lab:05-1"})
        self.assertEqual([s["item"] for _, s in only], ["quiz:03", "lab:05-1"])


class CostTests(unittest.TestCase):
    def test_call_cost(self):
        u = {"input": 1_000_000, "cache_write": 1_000_000, "cache_read": 1_000_000, "output": 1_000_000}
        self.assertAlmostEqual(core.call_cost(u), 4 + 5 + 0.20 + 20)
        self.assertAlmostEqual(core.call_cost(u, batch=True), (4 + 5 + 0.20 + 20) / 2)
        self.assertAlmostEqual(core.call_cost({"input": 2000, "output": 10000}), 0.008 + 0.2)

    def test_usage_from_sdk_fields_and_totals(self):
        u = core.usage_from_response({"input_tokens": 10, "cache_creation_input_tokens": 20, "cache_read_input_tokens": 30, "output_tokens": 40})
        self.assertEqual(u, {"input": 10, "cache_write": 20, "cache_read": 30, "output": 40})
        t = core.totals([{**u, "usd": 0.5}, {**u, "usd": 0.25}])
        self.assertEqual((t["calls"], t["output"], t["usd"]), (2, 80, 0.75))

    def test_dry_run_estimate_reads_the_cache_after_the_first_call(self):
        calls = [{"kind": "lesson", "system_tokens": 10_000, "user_tokens": 1000, "output_tokens": 10_000} for _ in range(3)]
        t = llm.estimate(calls)
        self.assertEqual((t["cache_write"], t["cache_read"], t["input"], t["output"]), (10_000, 20_000, 3000, 30_000))
        self.assertAlmostEqual(t["usd"], round((10_000 * 5 + 20_000 * 0.2 + 3000 * 4 + 30_000 * 20) / 1e6, 2))
        tb = llm.estimate([{**c, "batch": True} for c in calls])
        raw = (10_000 * 5 + 20_000 * 0.2 + 3000 * 4 + 30_000 * 20) / 1e6
        self.assertAlmostEqual(tb["usd"], round(raw / 2, 2))


class QuizTests(unittest.TestCase):
    def test_good_quiz_passes_and_rebalance_spreads_answers(self):
        qs = quiz()
        self.assertEqual(schemas.quiz_problems(qs), [])
        rb = schemas.rebalance(qs, seed="x:1")
        counts = schemas.position_counts(rb)
        self.assertTrue(all(2 <= c <= 3 for c in counts), counts)
        for before, after in zip(qs, rb):  # the right answer text is kept
            self.assertEqual(before["options"][before["correct_index"]], after["options"][after["correct_index"]])
            self.assertEqual(sorted(before["options"]), sorted(after["options"]))
        self.assertEqual(rb, schemas.rebalance(qs, seed="x:1"))  # deterministic

    def test_quiz_problems(self):
        self.assertTrue(any("longest" in e for e in schemas.quiz_problems(quiz(longest_right=True))))
        self.assertTrue(any("expected 10" in e for e in schemas.quiz_problems(quiz(9))))
        bad = quiz()
        bad[0]["options"][1] = bad[0]["options"][0]
        bad[1]["options"][3] = "All of the above"
        bad[2]["explanation"] = "Option B is right."
        bad[3]["correct_index"] = 4
        errs = "\n".join(schemas.quiz_problems(bad))
        for want in ("4 different", "all/none", "by letter", "correct_index"):
            self.assertIn(want, errs)

    def test_strip_empty(self):
        self.assertEqual(schemas.strip_empty({"a": "", "b": [{"item": -1, "line": "x"}], "c": "y"}), {"b": [{"line": "x"}], "c": "y"})


class JobTests(unittest.TestCase):
    def test_assembled_job_has_fixed_fields(self):
        job = jobfile.assemble_job(example_answer(), key="core-net.03", lesson_title="How DNS Turns a Name into an Address", slug="networking-for-cloud-and-devops", course_title="Networking for Cloud and DevOps")
        self.assertEqual(job["lesson_id"], core.placeholder_id("core-net.03"))
        self.assertEqual(job["course_url"], "https://webmagicinformatica.com/courses/networking-for-cloud-and-devops")
        self.assertEqual((job["brand"], job["voice"]), ("WebMagic Informatica", "kokoro:am_fenrir"))
        self.assertTrue(job["youtube"]["title"].endswith("| Networking for Cloud and DevOps"))
        self.assertIn("Full course on WebMagic Informatica: https://webmagicinformatica.com/courses/networking-for-cloud-and-devops", job["youtube"]["description"])
        self.assertEqual(job["youtube"]["tags"][-1], "WebMagic Informatica")
        self.assertNotIn("cap", job["script"]["lines"][0])  # empty optional fields are dropped
        self.assertTrue(all(sc["cues"] == [] for sc in job["scene_plan"]["scenes"] if sc["template"] in ("title", "outro")))

    @unittest.skipUnless(HAS_VALIDATOR, NEEDS_VALIDATOR)
    @mock.patch.object(core, "RENDERER", REAL_RENDERER)
    def test_assembled_job_passes_validate_jobs_strict(self):
        job = jobfile.assemble_job(example_answer(), key="core-net.03", lesson_title="How DNS Turns a Name into an Address", slug="networking-for-cloud-and-devops", course_title="Networking for Cloud and DevOps")
        self.assertEqual(jobfile.validate_with_renderer(job), [])
        broken = copy.deepcopy(job)
        broken["voice"] = "someone-else"
        self.assertTrue(any("voice" in e for e in jobfile.validate_with_renderer(broken)))

    def test_style_problems(self):
        job = jobfile.assemble_job(example_answer(), key="k.01", lesson_title="How DNS Turns a Name into an Address", slug="x", course_title="X")
        self.assertEqual(jobfile.style_problems(job, example_answer()["notes_md"], "How DNS Turns a Name into an Address"), [])
        job["script"]["lines"][0]["text"] += " In this course, it is amazing!"
        errs = "\n".join(jobfile.style_problems(job, "# Wrong title\n\nshort", "How DNS Turns a Name into an Address")).lower()
        for want in ("exclamation", "in this course", "exact lesson title", "notes are"):
            self.assertIn(want, errs)

    def test_youtube_limits(self):
        long_title = "A " * 60
        self.assertLessEqual(len(jobfile.youtube_title(long_title.strip(), "Course")), 100)
        yt = jobfile.youtube_block("Sum <b>.", ["a b"], ["x, y", "x  y", "z"] + [f"tag number {i}" * 3 for i in range(20)], lesson_title="T", course_title="C", slug="c")
        self.assertNotIn("<", yt["description"])
        self.assertFalse(any("," in t for t in yt["tags"]))
        self.assertLessEqual(sum(len(t) + (2 if " " in t else 0) for t in yt["tags"]) + len(yt["tags"]) - 1, 500)

    def test_retarget_for_another_course(self):
        job = jobfile.assemble_job(example_answer(), key="core-net.03", lesson_title="How DNS Turns a Name into an Address", slug="first-course", course_title="First")
        meta = {"youtube_source": example_answer()["youtube"]}
        out = jobfile.retarget(job, meta, slug="second-course", course_title="Second", lesson_id="11111111-2222-4333-8444-555555555555")
        self.assertEqual((out["course_slug"], out["lesson_id"]), ("second-course", "11111111-2222-4333-8444-555555555555"))
        self.assertIn("/courses/second-course", out["youtube"]["description"])
        self.assertNotIn("first-course", json.dumps(out))
        self.assertEqual(out["script"]["lines"], job["script"]["lines"])  # the teaching stays the same


@unittest.skipUnless(HAS_MARKDOWN, "pip install markdown to run the bundle tests")
class BundleTests(TempTree):
    def test_outline_only_bundle(self):
        b = bundle.build_bundle(PILOT)
        self.assertEqual(len(b["sections"]), 12)
        self.assertEqual(b["counts"]["lessons"], 62)
        self.assertEqual(b["counts"]["quizzes"], 0)  # no quiz without its 10 written questions
        self.assertTrue(all(s["quiz"] is None for s in b["sections"]))
        first = b["sections"][0]["lessons"][3]
        self.assertEqual(first["key"], "gh-actions.01")
        self.assertIn("<code>.github/workflows/</code>", first["html"])
        rec = next(l for s in b["sections"] for l in s["lessons"] if l["key"] is None)
        self.assertEqual(rec["reuse_from"]["course"], "docker-zero-to-pro")
        lab = b["sections"][0]["labs"][0]
        self.assertEqual(lab["title"], "Lab: Fork the sample app and add the Node.js starter workflow")
        self.assertIn("<h2>Clean up</h2>", lab["html"])
        self.assertEqual(b["page"]["seo_title"], pilot()["page"]["seo_title"])

    def test_bundle_goes_to_the_importer_and_matches_the_committed_file(self):
        # build from the real generated files (course folder and shared lessons), as the workflow does
        real = ROOT / "curriculum"
        shutil.copytree(real / PILOT, self.tmp / "curriculum" / PILOT, dirs_exist_ok=True)
        if (real / "lessons").is_dir():
            shutil.copytree(real / "lessons", self.tmp / "curriculum" / "lessons", dirs_exist_ok=True)
        with redirect_stdout(io.StringIO()):
            out = bundle.write_bundle(PILOT)
        self.assertEqual(out, core.OUTLINES / f"{PILOT}.json")
        committed = core.read_json(ROOT / "backend" / "app" / "scripts" / "data" / "outlines" / f"{PILOT}.json")
        fresh = core.read_json(out)
        committed.pop("built"), fresh.pop("built")
        self.assertEqual(fresh, committed)

    def test_bundle_with_content(self):
        core.write_json(core.quiz_path(PILOT, 1), {"title": "Why CI/CD, and your first workflow: Section Quiz", "questions": quiz()})
        d = core.lesson_dir("gh-actions.01")
        d.mkdir(parents=True)
        (d / "notes.md").write_text("# How GitHub Actions works\n\n## Events\n\nA <script>x</script> `<b>` and\n\n| a | b |\n|---|---|\n| 1 | 2 |\n")
        b = bundle.build_bundle(PILOT)
        q = b["sections"][0]["quiz"]
        self.assertEqual(len(q["questions"]), 10)
        self.assertEqual(set(q["questions"][0]), {"prompt", "options", "correct", "explanation"})
        html = b["sections"][0]["lessons"][3]["html"]
        self.assertNotIn("<h1>", html)
        self.assertIn("<table>", html)
        self.assertNotIn("<script>", html)
        self.assertIn("&lt;b&gt;", html)


class RendererPathTests(TempTree):
    def test_assign_ids_only_writes_into_a_named_renderer_checkout(self):
        with mock.patch.object(core, "JOBS", None), mock.patch.object(core, "RENDERER", None), \
                mock.patch.dict(os.environ, {"RENDERER_DIR": ""}):
            with self.assertRaises(core.OutlineError) as cm:
                core.jobs_dir()
        self.assertIn("--renderer", str(cm.exception))
        with mock.patch.object(core, "JOBS", None):
            self.assertEqual(core.jobs_dir(), core.RENDERER.resolve() / "jobs")

    def test_a_wrong_renderer_path_is_reported(self):
        with mock.patch.object(core, "RENDERER", self.tmp / "nowhere"):
            with self.assertRaises(core.OutlineError) as cm:
                core.renderer_dir()
        self.assertIn("not a wm-course-renderer checkout", str(cm.exception))


class AssignTests(TempTree):
    def lms_course(self, with_video_title=None):
        o = pilot()
        n = 0
        sections = []
        for s in o["sections"]:
            ls = []
            for l in s["lessons"]:
                n += 1
                ls.append({"id": f"aaaaaaaa-bbbb-4ccc-8ddd-{n:012d}", "title": l["title"], "type": "VIDEO" if l["title"] == with_video_title else "TEXT", "video_url": None})
            sections.append({"title": s["title"], "lessons": ls})
        return {"slug": PILOT, "sections": sections}

    def test_assign_ids_writes_held_jobs_for_generated_lessons(self):
        job = jobfile.assemble_job(example_answer(), key="gh-actions.01", lesson_title="How GitHub Actions works: events, workflows, jobs, steps, runners", slug="another-course", course_title="Another")
        d = core.lesson_dir("gh-actions.01")
        d.mkdir(parents=True)
        core.write_json(d / "job.json", job)
        core.write_json(d / "meta.json", {"youtube_source": example_answer()["youtube"]})
        with redirect_stdout(io.StringIO()):
            stats = assign.assign_ids(PILOT, course=self.lms_course())
        self.assertEqual(stats["written"], 1)
        files = list((core.JOBS / PILOT).glob("*.json"))
        self.assertEqual([f.name for f in files], ["004-aaaaaaaa-bbbb-4ccc-8ddd-000000000004.json"])
        out = core.read_json(files[0])
        self.assertIs(out["hold"], True)
        self.assertEqual((out["course_slug"], out["lesson_id"]), (PILOT, "aaaaaaaa-bbbb-4ccc-8ddd-000000000004"))
        ids = core.read_json(core.course_dir(PILOT) / "ids.json")
        self.assertEqual(ids["gh-actions.01"], "aaaaaaaa-bbbb-4ccc-8ddd-000000000004")
        self.assertEqual(len(ids), 61)
        with redirect_stdout(io.StringIO()):
            again = assign.assign_ids(PILOT, course=self.lms_course())
        self.assertEqual((again["written"], again["unchanged"]), (0, 1))
        with redirect_stdout(io.StringIO()):
            vid = assign.assign_ids(PILOT, course=self.lms_course(with_video_title="How GitHub Actions works: events, workflows, jobs, steps, runners"), dry_run=True)
        self.assertEqual(vid["has_video"], 1)

    @unittest.skipUnless(HAS_VALIDATOR, NEEDS_VALIDATOR)
    def test_assigned_job_passes_the_daily_validator(self):
        job = jobfile.assemble_job(example_answer(), key="gh-actions.01", lesson_title="How GitHub Actions works: events, workflows, jobs, steps, runners", slug=PILOT, course_title="CI/CD with GitHub Actions")
        d = core.lesson_dir("gh-actions.01")
        d.mkdir(parents=True)
        core.write_json(d / "job.json", job)
        with redirect_stdout(io.StringIO()):
            assign.assign_ids(PILOT, course=self.lms_course())
        import subprocess

        f = next((core.JOBS / PILOT).glob("*.json"))
        res = subprocess.run(["node", "src/cli.js", "validate-jobs", "--strict", str(f)], cwd=REAL_RENDERER, capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, res.stdout)


class DryRunTests(TempTree):
    def test_no_key_stops_with_a_clear_message(self):
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": ""}):
            with self.assertRaises(SystemExit) as cm:
                llm.Client(PILOT, dry_run=False)
        self.assertIn("ANTHROPIC_API_KEY is not set", str(cm.exception))
        self.assertIn("--dry-run", str(cm.exception))

    def test_dry_run_writes_prompts_and_estimates_without_the_sdk(self):
        out = io.StringIO()
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": ""}), mock.patch.dict(sys.modules, {"anthropic": None}), redirect_stdout(out):
            stages.content_stage(PILOT, only={"gh-actions.01", "quiz:01", "lab:01-1"}, dry_run=True)
        files = sorted(p.name for p in (core.course_dir(PILOT) / "_dry-run").iterdir())
        self.assertEqual(files, ["lab_01-1.txt", "lesson_gh-actions.01.txt", "quiz_01.txt"])
        self.assertIn("dry run: 3 calls", out.getvalue())
        self.assertFalse((core.course_dir(PILOT) / "usage.json").exists())
        text = (core.course_dir(PILOT) / "_dry-run" / "lesson_gh-actions.01.txt").read_text()
        self.assertIn("shared lesson `gh-actions.01`", text)
        self.assertIn("<script_guide>", text)

    def test_cached_prefix_is_identical_for_every_call(self):
        o = pilot()
        a = stages.prompts.system_blocks(o)
        b = stages.prompts.system_blocks(copy.deepcopy(o))
        self.assertEqual(a, b)
        self.assertTrue(all(blk.get("cache_control") == {"type": "ephemeral"} for blk in a))
        self.assertNotIn("seo_title", a[1]["text"])  # course-page copy is left out of the lesson context


class ReportTests(TempTree):
    def test_report_counts_and_cost(self):
        log = core.UsageLog(PILOT)
        log.add(item="lesson:gh-actions.01", usage={"input": 1000, "cache_write": 0, "cache_read": 20000, "output": 12000}, batch=False, model=core.MODEL, stop_reason="end_turn")
        log.add(item="quiz:01", usage={"input": 500, "cache_write": 0, "cache_read": 20000, "output": 5000}, batch=True, model=core.MODEL, stop_reason="end_turn")
        core.write_json(core.course_dir(PILOT) / "failures.json", {"lab:02-1": ["the lab needs a Clean up part"]})
        with redirect_stdout(io.StringIO()):
            p = stages.report_stage(PILOT)
        text = p.read_text()
        self.assertIn("| Lessons still missing | 61 |", text)
        self.assertIn("`lab:02-1`", text)
        expected = core.call_cost({"input": 1000, "cache_read": 20000, "output": 12000}) + core.call_cost({"input": 500, "cache_read": 20000, "output": 5000}, batch=True)
        self.assertIn(f"${expected:.2f}", text)


class FakeClient:
    """Stands in for llm.Client: returns canned answers; the first quiz answer is broken to exercise the retry."""

    calls: list = []

    def __init__(self, slug, dry_run=False, log=print):
        self.dry_run = False
        self.stats = llm.DryRunStats()
        FakeClient.calls = []

    def run(self, call):
        FakeClient.calls.append(call.item)
        if call.kind == "lesson":
            ans = example_answer()
            title = "How GitHub Actions works: events, workflows, jobs, steps, runners"
            ans["notes_md"] = f"# {title}\n\n" + ("Words about workflows. " * 300)
            return llm.Result(json.dumps(ans), "end_turn", {})
        if call.kind == "quiz":
            n = 9 if not call.item.endswith("-retry") else 10
            return llm.Result(json.dumps({"questions": quiz(n)}), "end_turn", {})
        title = "Lab: Fork the sample app and add the Node.js starter workflow"
        return llm.Result(f"# {title}\n\n## Steps\n\n1. Do it.\n\n## Check your work\n\nGreen run.\n\n## Clean up\n\nNothing to clean up.\n", "end_turn", {})


@unittest.skipUnless(HAS_VALIDATOR, NEEDS_VALIDATOR)
class LivePathTests(TempTree):
    def test_content_stage_with_a_fake_api(self):
        with mock.patch.object(stages, "Client", FakeClient), redirect_stdout(io.StringIO()):
            res = stages.content_stage(PILOT, only={"gh-actions.01", "quiz:01", "lab:01-1"}, concurrency=2)
        self.assertEqual(res["failures"], {})
        self.assertIn("quiz:01-retry", FakeClient.calls)  # 9 questions failed the check, the retry passed
        job = core.read_json(core.lesson_dir("gh-actions.01") / "job.json")
        self.assertEqual(job["lesson_id"], core.placeholder_id("gh-actions.01"))
        self.assertEqual(job["course_slug"], PILOT)
        meta = core.read_json(core.lesson_dir("gh-actions.01") / "meta.json")
        self.assertEqual((meta["first_course"], meta["shared"]), (PILOT, True))
        q = core.read_json(core.quiz_path(PILOT, 1))
        self.assertEqual(len(q["questions"]), 10)
        self.assertTrue(all(2 <= c <= 3 for c in schemas.position_counts(q["questions"])))
        self.assertTrue(core.lab_path(PILOT, 1, 1).exists())
        self.assertEqual(core.read_json(core.course_dir(PILOT) / "failures.json"), {})
        # a second run finds nothing to do for these items: resumable
        self.assertEqual(stages.plan_content(core.load_outline(PILOT), only={"gh-actions.01", "quiz:01", "lab:01-1"}), [])


if __name__ == "__main__":
    unittest.main()
