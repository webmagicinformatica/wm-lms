"""Prompts for the curriculum generator.

Layout for prompt caching (a prefix match, so the order matters and nothing in the stable part may change
between calls; no dates, ids or unsorted JSON in it):

  system[0]  the writer brief and the renderer's script guide        cached, the same for every course
  system[1]  this course's outline (sorted, compact JSON)            cached, the same for every call of a course
  user       the one lesson, quiz or lab to write                    changes every call
"""

from __future__ import annotations

import json

from .core import BRAND, course_url, iter_lessons, renderer_dir

WRITER_RULES = """You write course material for WebMagic Informatica (webmagicinformatica.com): self-paced video courses on cloud, DevOps and AI for learners in India and worldwide. Lessons are short narrated videos (one idea each) made by a renderer from a JSON job file, plus written notes on the website. Every section ends with a 10-question quiz; most sections have a guided lab.

Accuracy matters most.
- Use current product names and behaviour as of late 2026 (for example Microsoft Entra ID, not Azure AD; GitHub Actions `node20`/`node24` action runtimes; Azure Front Door Standard/Premium). When you are not sure a detail is current, describe it qualitatively and point to the official documentation.
- Never invent prices, quotas, limits, version numbers, dates, statistics or quotes. Stable, documented defaults are fine (for example artifact retention defaults to 90 days). Otherwise say "check the current documentation" or "check the current pricing page".
- Never use real account ids, keys, tokens, secrets, email addresses or hostnames you don't own. Use example.com, 203.0.113.10, `my-org`, `octo-app` and similar.
- Commands, YAML and code must be real and runnable as written.

Style.
- Calm and conversational, second person ("you"), like a good teacher talking to one learner. Plain English for an international audience: short sentences, no idioms that don't translate, explain each term the first time.
- No exclamation marks anywhere. No hype ("amazing", "super easy", "game-changer"). Never "in this video", "in this lesson we will", "welcome to".
- Reusable wording: a lesson may be played in several courses, so never write "in this course", "in the previous lesson", "module 3" or any lesson, section or module number. Refer to other topics by name ("when we look at reusable workflows").
- Open with something concrete: a situation, a question or a familiar problem.

Lesson notes (`notes_md`, Markdown, shown on the lesson page):
- 700 to 1,100 words. The first line is `# <exact lesson title>`. Then `##` sections, short paragraphs, bullet lists, a table where it helps, code blocks for commands and YAML.
- Content: what it is and why it matters; how it works; key options and limits; a worked example; a short **Try it** (numbered steps, ending with a clean-up step when anything was created); **Exam tips** (3 to 5 bullets, only when the outline lesson has exam tags, otherwise **Common mistakes**); **Key terms**.
- The narration and the slides must come from the notes and add no new facts.

Video job (`script`, `scenes`, `youtube`): follow the renderer script guide below exactly. 650 to 1,000 spoken words, 7 to 10 scenes, 20 to 45 lines, the order hook (title), concept, build, worked example, optional contrast, quiz, recap, outro. Every cue keyword must appear in its line's `text` exactly. The outro line of a course-only lesson says what comes next by topic only ("Next, we'll look at ..."), using the next lesson the request names; a shared lesson's outro names no next topic (it plays in several courses) and closes with one line on what to try or remember, with the outro scene's items empty. Optional fields in the output schema are required strings: write "" when a field does not apply (for example `cap`, `say`, `code`, `answer`), and -1 for a cue's `item` when it is not used. Don't write `lesson_id`, `course_slug`, `course_url`, `brand`, `voice` or the YouTube title and description: the tool fills them in. `youtube.summary` is 2 to 3 sentences on what the learner will understand; `youtube.hashtags` are 2 or 3 tags without the # sign (the tool adds #WebMagicInformatica); `youtube.tags` are 5 to 11 search phrases, specific to general, with no commas or < >.

Section quiz (10 questions):
- One question per quiz focus item, in that order. Scenario and "what happens if" questions are better than definitions.
- Exactly 4 options, all different and plausible, similar in length and detail; the right one must not be the longest or most specific option. No "all of the above", "none of the above" or combined options. Don't refer to options by letter: they are shuffled afterwards.
- `correct_index` is 0-based. The explanation (1 to 3 sentences) says why the right answer is right and, briefly, why the most tempting wrong one is wrong.
- Only facts taught in the section's lessons.

Guided lab (Markdown):
- First line `# <exact lab title>`. Then a short **Goal**, **Where and cost** (environment, time, what it costs; free tiers where possible), **Before you start**, numbered steps grouped under `##` headings, **Check your work** (what proves it is done, matching the outline's done-when), and **Clean up** (always present; say "Nothing to clean up" only when nothing was created).
- Follow the outline's UI share. Cloud and GitHub labs are mostly web UI: exact menu paths, tab, blade, page and field names and the values to type ("Settings > Actions > Runners > New self-hosted runner"; "Name: `lab-runner`"). Give the CLI or YAML as a fallback block after the UI steps where useful.
- Every command and YAML block complete and copy-pasteable, with the output the learner should expect described in words.
"""

LAB_STYLE_NOTE = "Labs run in the learner's own free accounts. Never ask for paid tiers unless the outline says so; warn before any step that can cost money."

OUTLINE_RULES = """You design course outlines for WebMagic Informatica. A lesson is a 3 to 8 minute video on one idea. Shared lessons live in modules with stable ids (`core-*` cross-cutting fundamentals from the library, and domain modules such as `gh-actions`, `aws-iam`, `az-net`): a course lists a shared lesson by its `ref` ("reuse" when it already exists in the library, "new" when this course is the first to need a new shared lesson in a domain module, numbered after the module's existing lessons) or adds a course-only lesson (`kind` "course", `ref` ""). A lesson already recorded in a published course is `kind` "recorded" with `reuse_course` and `reuse_title` set to that course's slug and exact lesson title. Reuse wherever the content is truly the same: the owner records a shared lesson once.

Every section has exactly 10 quiz focus items (one question each). Labs are short and spread through the section, the way the owner teaches: lesson, lab, one or two lessons, lab. Each lab is 10 to 15 minutes (never more than 20) and practises the lesson just before it; `after_lesson` is the 1-based number of that lesson in the section. A section with hands-on content has one lab for every one or two lessons (none on pure concept or exam-strategy sections). The labs of a section build on each other: each picks up where the previous one stopped, so together they finish one piece of work (and across the course, the course project). Cloud labs are 70 to 80% portal or console UI; others run in GitHub Codespaces, the GitHub web UI or an in-browser practice terminal. Each lab has env, where (a few words), ui_share ("75%"), minutes, after_lesson, 3 to 6 steps, done_when and cleanup. Zero-to-pro and foundation courses end with a capstone section. Exam-prep courses follow the current official exam guide's domains and weights and tag every lesson with the domain tags it covers.

For every lesson give minutes, `after` (one sentence: what the learner can do after it), `covers` (the points the video must teach), `show` (what appears on screen) and `exam` (domain tags, or an empty list). Write `analogy` when an everyday analogy helps, else "". Course-page copy (`page`): a 2-paragraph HTML description, 5 to 6 highlights, 3 audience lines, 3 prerequisites, 6 to 8 outcomes, an SEO title under 60 characters and an SEO description under 160, and 3 to 6 tools. Put every doubt (exam codes or domains you are not sure are current, fast-changing limits) in `notes`. No exclamation marks, no hype.

The approved pilot outline below is the golden example: match its level of detail."""


def _read(path) -> str:
    return path.read_text(encoding="utf-8")


def stable_json(data) -> str:
    return json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def writer_system() -> str:
    guide = _read(renderer_dir() / "docs" / "script-guide.md")
    return f"{WRITER_RULES}\n{LAB_STYLE_NOTE}\n\n<script_guide>\n{guide}\n</script_guide>"


def course_context(outline: dict) -> str:
    """The course block of the cached prefix: the outline without the course-page copy (not needed to write lessons)."""
    keep = {k: v for k, v in outline.items() if k not in ("page",)}
    return (
        f"<course slug=\"{outline['slug']}\" title=\"{outline['title']}\" url=\"{course_url(outline['slug'])}\">\n"
        f"{stable_json(keep)}\n</course>"
    )


def system_blocks(outline: dict) -> list[dict]:
    return [
        {"type": "text", "text": writer_system(), "cache_control": {"type": "ephemeral"}},
        {"type": "text", "text": course_context(outline), "cache_control": {"type": "ephemeral"}},
    ]


def _neighbours(outline: dict, position: int) -> tuple[str, str]:
    refs = iter_lessons(outline)
    prev_t = refs[position - 2].lesson["title"] if position >= 2 else ""
    next_t = refs[position].lesson["title"] if position < len(refs) else ""
    return prev_t, next_t


def lesson_prompt(outline: dict, ref, *, shared: bool, feedback: list[str] | None = None) -> str:
    l = ref.lesson
    prev_t, next_t = _neighbours(outline, ref.position)
    spec = {k: l.get(k) for k in ("title", "minutes", "after", "covers", "show", "analogy", "exam") if l.get(k)}
    parts = [
        f"Write the lesson notes and the video job for this lesson of section \"{ref.section_title}\".",
        f"<lesson>{stable_json(spec)}</lesson>",
        f"Previous lesson: {prev_t or '(none)'}. Next lesson: {next_t or '(none: this is the last lesson)'}.",
    ]
    if shared:
        parts.append(
            f"This is the shared lesson `{ref.key}`: other courses will play the same video, so it must make sense on its own, "
            "must not name this course or its project, and its outro names no next topic. Examples must be generic."
        )
    if outline.get("exam") and l.get("exam"):
        tags = {d["tag"]: d["name"] for d in outline["exam"].get("domains", [])}
        parts.append("Exam domains for the tips: " + "; ".join(f"{t} {tags.get(t, '')}".strip() for t in l["exam"]) + f" ({outline['exam'].get('code', '')}).")
    if feedback:
        parts.append("Your previous answer failed these checks. Fix every one and return the whole answer again:\n- " + "\n- ".join(feedback))
    return "\n\n".join(parts)


def quiz_prompt(outline: dict, section_index: int, *, feedback: list[str] | None = None) -> str:
    s = outline["sections"][section_index - 1]
    lessons = [l["title"] for l in s["lessons"]]
    parts = [
        f"Write the 10-question quiz for section \"{s['title']}\".",
        f"<lessons>{stable_json(lessons)}</lessons>",
        f"<quiz_focus>{stable_json(s['quiz']['focus'])}</quiz_focus>",
    ]
    if s["quiz"].get("mixed"):
        parts.append("This is the course's final mixed quiz: scenario questions across the whole course.")
    if feedback:
        parts.append("Your previous answer failed these checks. Fix every one and return all 10 questions again:\n- " + "\n- ".join(feedback))
    return "\n\n".join(parts)


def lab_prompt(outline: dict, section_index: int, lab_index: int) -> str:
    s = outline["sections"][section_index - 1]
    lab = s["labs"][lab_index - 1]
    return "\n\n".join([
        f"Write the full step-by-step instructions for this lab of section \"{s['title']}\" as Markdown (no JSON, no code fence around the whole answer).",
        f"<lab>{stable_json(lab)}</lab>",
        f"<section_lessons>{stable_json([l['title'] for l in s['lessons']])}</section_lessons>",
        f"<section_labs>{stable_json([{'n': k, 'title': x['title'], 'after_lesson': x.get('after_lesson')} for k, x in enumerate(s['labs'], start=1)])}</section_labs> (this is lab {lab_index})",
        "Expand every outline step into exact, numbered UI steps (menu paths, field names and values), with CLI or YAML fallbacks where useful. Keep the outline's done-when and clean-up.",
        "This is a short lab (10 to 15 minutes, about 500 to 900 words) placed right after the lesson it practises. If an earlier lab in this section built something, start from there in one line (\"Continue in your `my-site` Codespace from the previous lab\"); don't repeat its setup. Clean up only what the next lab doesn't need, and say what to keep.",
    ])


# ---------------------------------------------------------------------------------------------
# Outline stage
# ---------------------------------------------------------------------------------------------


def outline_system(golden: dict, library: dict, domain_modules: dict) -> list[dict]:
    text = (
        f"{OUTLINE_RULES}\n\n<golden_outline>\n{stable_json(golden)}\n</golden_outline>\n\n"
        f"<library>\n{stable_json(library)}\n</library>\n\n<domain_modules>\n{stable_json(domain_modules)}\n</domain_modules>"
    )
    return [{"type": "text", "text": text, "cache_control": {"type": "ephemeral"}}]


def outline_prompt(plan_entry: dict, old_course: dict | None, published: dict | None, existing_refs: dict) -> str:
    parts = [
        f"Design the detailed outline for the course `{plan_entry['slug']}` (\"{plan_entry.get('title', '')}\").",
        f"<catalog_decision>{stable_json(plan_entry)}</catalog_decision>",
    ]
    if published:
        parts.append(
            "This course is published with recorded lessons: outline it as it is, with these lesson titles as `recorded` lessons "
            f"(`reuse_course` = this slug), and mark which of them other courses can reuse in `notes`.\n<recorded>{stable_json(published)}</recorded>"
        )
    elif old_course:
        parts.append(f"The site has old imported content for this course. Keep what is useful, but design it properly.\n<old_course>{stable_json(old_course)}</old_course>")
    if existing_refs:
        parts.append(
            "Shared lessons other courses already planned (reuse them by ref instead of writing new ones on the same topic; "
            f"new lessons in these modules continue their numbering):\n<shared_lessons>{stable_json(existing_refs)}</shared_lessons>"
        )
    return "\n\n".join(parts)


def brand() -> str:
    return BRAND
