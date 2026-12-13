"""System and user prompts for each course studio step.

The style rules are the owner's (course repo `dab8106/dabeer-ai-course`:
CLAUDE.md, briefs/script-brief.md, docs/explainer-video-playbook.md), kept
here in one place so every step writes in the same voice. The admin's
`style_notes` from settings are added to every system prompt.
"""

import json

WORDS_PER_MINUTE = 145

STYLE_RULES = """House style (follow every rule):
- This is a classroom, not a promo. Calm, clear, friendly teacher voice. No hype, no sales talk, no exclamation marks ("!") anywhere.
- Vary how lessons open: a question, a short real situation, a surprising fact, a problem, a plain statement. Never start with "Imagine" by habit, and never start two lessons the same way.
- Never mention lesson, module, section, lab or video numbers ("in lesson 3", "module 2", "the next lab"). Refer to ideas by name instead.
- Plain words, short sentences, one idea at a time. Explain every term the first time you use it.
- Vendor-neutral: teach the concept first; name products only where the topic is that product, and never favour one vendor without a reason.
- Be accurate. Verify every fact, number, command and console path. If you are not sure of something, say so plainly in the review notes instead of guessing.
- Inclusive, global audience; Indian learners are a large part of it, so prefer examples that make sense in India and anywhere else."""

CONCEPT_SHAPE = """Shape of a concept lesson (in this order):
1. Hook: a question, situation or problem that makes the idea matter (vary the kind of hook).
2. One-line definition in plain words.
3. Build-up: the idea step by step, each step adding one thing.
4. An everyday analogy that maps clearly onto the idea.
5. A pause-and-think question for the learner.
6. The answer, explained.
7. A practical tip and one common mistake to avoid.
8. A 3-point recap."""

SPEECH_RULES = f"""Narration rules (the script is read aloud by a text-to-speech voice at about {WORDS_PER_MINUTE} words a minute):
- `text` is what is spoken AND shown as the subtitle. Write it as natural speech: 1 to 3 short sentences per line.
- If a word is hard for a speech engine (acronyms, CLI names, symbols, version numbers, code), put the spoken form in `say` and the written form in `cap` (for example text "Run kubectl get pods", say "Run kube control get pods", cap "Run `kubectl get pods`"). Otherwise leave `say` and `cap` out.
- `scene` names the visual scene the line belongs to (short ids like "s1", "s2"); consecutive lines share a scene while the picture stays the same.
- `emo` is the tone: one of calm, curious, warm, serious, encouraging.
- `pre` / `post` are optional pauses in seconds (0 to 3), for example a 2 second `post` after the pause-and-think question."""


def system_prompt(role: str, brand_name: str, style_notes: str | None, extra: str = "") -> str:
    parts = [
        f"You are {role} for {brand_name}, an online academy for practical IT and cloud skills.",
        STYLE_RULES,
    ]
    if extra:
        parts.append(extra)
    if style_notes and style_notes.strip():
        parts.append("Extra notes from the academy (follow them):\n" + style_notes.strip())
    return "\n\n".join(parts)


def _feedback(feedback: str | None) -> str:
    if feedback and feedback.strip():
        return f"\n\nThe admin's feedback on the previous version (apply it):\n{feedback.strip()}"
    return ""


def _course_context(course_title: str, section_title: str, item_title: str, goals: list[str]) -> str:
    goals_txt = "\n".join(f"- {g}" for g in goals) or "- (none given; choose sensible goals)"
    return (
        f"Course: {course_title}\nSection: {section_title}\nThis item: {item_title}\nGoals:\n{goals_txt}"
    )


# --- Outline ---

OUTLINE_SHAPE = """Reply with one JSON object only, exactly this shape:
{"title": str, "subtitle": str, "description": str (2-4 short paragraphs, plain text),
 "who_this_is_for": [str], "prerequisites": [str], "learning_outcomes": [str],
 "sections": [{"title": str, "items": [{"kind": "lesson" | "lab", "title": str, "goals": [str], "minutes": int}]}]}"""


def outline_prompts(
    *, brand_name: str, style_notes: str | None, topic: str, audience: str | None, level: str | None,
    target_lessons: int, target_minutes: int, notes: str | None, feedback: str | None, previous: dict | None,
    existing_course: str | None = None,
) -> tuple[str, str]:
    system = system_prompt(
        "the lead curriculum designer",
        brand_name,
        style_notes,
        "Design self-paced video courses: a clear path from first ideas to hands-on skill. "
        "Lessons are short narrated videos with reading notes and a quiz; labs are hands-on guides "
        "the learner does in their own account or machine. Titles are plain and specific (no numbers, "
        "no clickbait). Each item has 2 to 4 concrete, checkable goals.\n\n" + OUTLINE_SHAPE,
    )
    user = [
        f"Topic: {topic}",
        f"Audience: {audience or 'working professionals and students new to the topic'}",
        f"Level: {level or 'beginner'}",
        f"Aim for about {target_lessons} items in total (lessons plus labs; about one lab per 3 to 5 lessons "
        f"where hands-on practice makes sense), each lesson about {target_minutes} minutes. Group them into "
        "3 to 8 sections that build on each other.",
    ]
    if existing_course:
        user.append(
            f"These sections will be added to the existing course \"{existing_course}\": continue it, "
            "don't repeat what such a course would already cover at its start."
        )
    if notes and notes.strip():
        user.append(f"Notes from the admin:\n{notes.strip()}")
    if previous:
        user.append("The previous outline:\n" + json.dumps(previous, ensure_ascii=False))
    return system, "\n\n".join(user) + _feedback(feedback)


SECTION_SHAPE = """Reply with one JSON object only, exactly this shape:
{"title": "<the course title, as given>", "sections": [{"title": str, "items": [{"kind": "lesson" | "lab", "title": str, "goals": [str], "minutes": int}]}]}
`sections` has exactly ONE section."""


def section_outline_prompts(
    *, brand_name: str, style_notes: str | None, course_title: str, brief: str, lessons: int, include_lab: bool,
    minutes: int, curriculum: list[tuple[str, list[str]]], feedback: str | None, previous: dict | None,
) -> tuple[str, str]:
    """One new section for an existing course (Add section with AI)."""
    system = system_prompt(
        "the lead curriculum designer",
        brand_name,
        style_notes,
        "Plan one new section for an existing self-paced video course. Lessons are short narrated videos with "
        "reading notes and a quiz; labs are hands-on guides the learner does in their own account or machine. "
        "Titles are plain and specific (no numbers, no clickbait). Each item has 2 to 4 concrete, checkable "
        "goals.\n\n" + SECTION_SHAPE,
    )
    existing = "\n".join(
        f"- {title}: " + ("; ".join(lessons_) if lessons_ else "(no lessons yet)") for title, lessons_ in curriculum
    ) or "(the course has no sections yet)"
    lab = (
        "Include one hands-on lab (kind \"lab\") where practice fits best, counted in that number."
        if include_lab else "Lessons only, no labs."
    )
    user = [
        f"Course: {course_title}",
        f"What the new section should cover (from the admin):\n{brief.strip()}",
        f"Exactly {lessons} items, each lesson about {minutes} minutes. {lab}",
        "The course already has these sections and lessons. Don't repeat them; build on them where it helps:\n"
        + existing,
    ]
    if previous:
        user.append("The previous outline:\n" + json.dumps(previous, ensure_ascii=False))
    return system, "\n\n".join(user) + _feedback(feedback)


def _lesson_place(course_title: str, section_title: str, item_title: str, previous: list[str], later: list[str]) -> str:
    return (
        f"Course: {course_title}\nSection: {section_title or '(none)'}\nThis lesson: {item_title}\n"
        f"Lessons before it: {', '.join(previous[-6:]) or '(none)'}\n"
        f"Lessons after it: {', '.join(later[:6]) or '(none)'}"
    )


# --- Existing lessons (course editor) ---


FROM_TEXT_RULES = (
    "Keep to the lesson's own content: every fact, example, command and number in the script must come from the "
    "lesson text. Add nothing new beyond light framing (a hook, short transitions, a pause-and-think question about "
    "what the text covers, and a short recap). Where the text is unclear, keep it simple rather than adding claims."
)


def script_from_text_prompts(
    *, brand_name: str, style_notes: str | None, course_title: str, section_title: str, item_title: str,
    lesson_text: str, minutes: int, previous_titles: list[str], later_titles: list[str], feedback: str | None,
) -> tuple[str, str]:
    """A narration script that teaches what an existing lesson's text says."""
    words = minutes * WORDS_PER_MINUTE
    system = system_prompt(
        "an expert teacher turning a written lesson into the narration script for a short explainer video",
        brand_name,
        style_notes,
        "\n\n".join([FROM_TEXT_RULES, SPEECH_RULES, SCRIPT_SHAPE]),
    )
    user = (
        _lesson_place(course_title, section_title, item_title, previous_titles, later_titles)
        + f"\n\nLength: about {words} spoken words in `text` overall ({minutes} minutes at {WORDS_PER_MINUTE} words "
        "a minute); shorter is fine if the text is short.\n\nThe lesson text:\n" + lesson_text
    )
    return system, user + _feedback(feedback)


# The improve reply: the new lesson text, then this line, then what changed.
IMPROVE_NOTES_MARK = "===CHANGES==="

IMPROVE_SHAPE = f"""Reply in Markdown only (no JSON, no code fences around the whole reply): the full improved lesson
text, using `##` headings, short paragraphs, bullet lists and code blocks where useful. Don't start with the lesson
title as a heading (the page shows it). After the lesson, add a line with only {IMPROVE_NOTES_MARK} and then a short
bullet list of what you changed and anything the admin should double-check."""


def improve_prompts(
    *, brand_name: str, style_notes: str | None, course_title: str, section_title: str, item_title: str,
    lesson_text: str, previous_titles: list[str], later_titles: list[str], note: str | None,
) -> tuple[str, str]:
    """A better version of an existing lesson's text (a proposal the admin
    keeps or discards)."""
    system = system_prompt("a careful editor improving a written lesson", brand_name, style_notes, IMPROVE_SHAPE)
    ask = (
        f"The admin's note (what to improve):\n{note.strip()}"
        if note and note.strip()
        else "Improve clarity, structure and accuracy; fix mistakes; keep the scope and length about the same."
    )
    user = (
        _lesson_place(course_title, section_title, item_title, previous_titles, later_titles)
        + f"\n\n{ask}\n\nKeep what is right and the lesson's scope; don't pad it.\n\nThe current lesson text:\n"
        + lesson_text
    )
    return system, user


# --- Lesson steps ---

SCRIPT_SHAPE = """Reply with one JSON object only:
{"id": str (short slug), "title": str, "subtitle": str,
 "lines": [{"id": "l1", "scene": "s1", "emo": "calm", "text": str, "say"?: str, "cap"?: str, "pre"?: number, "post"?: number}]}
Line ids are l1, l2, l3... in order."""


def script_prompts(
    *, brand_name: str, style_notes: str | None, course_title: str, section_title: str, item_title: str,
    goals: list[str], minutes: int, level: str | None, audience: str | None, feedback: str | None,
    previous_titles: list[str], later_titles: list[str] | None = None, current_text: str | None = None,
) -> tuple[str, str]:
    words = minutes * WORDS_PER_MINUTE
    system = system_prompt(
        "an expert teacher writing the narration script for a short explainer video",
        brand_name,
        style_notes,
        "\n\n".join([CONCEPT_SHAPE, SPEECH_RULES, SCRIPT_SHAPE]),
    )
    earlier = ", ".join(previous_titles[-6:]) or "(this is the first)"
    user = (
        _course_context(course_title, section_title, item_title, goals)
        + f"\nLevel: {level or 'beginner'}\nAudience: {audience or 'general'}\n"
        f"Earlier items in the course (don't repeat them; you may build on them without numbering): {earlier}\n\n"
        f"Length: about {words} spoken words in `text` overall ({minutes} minutes at {WORDS_PER_MINUTE} words a minute)."
    )
    if later_titles:
        user += f"\nLater items in the course (leave their topics for them): {', '.join(later_titles[:6])}"
    if current_text and current_text.strip():
        user += f"\n\nThe lesson already has these short notes (use them as a starting point):\n{current_text.strip()}"
    return system, user + _feedback(feedback)


REVIEW_SHAPE = """Reply with one JSON object only:
{"script": <the full corrected script, same shape as the input>, "notes": [str]}
`notes` lists what you changed and anything you are unsure about (facts to double-check). Use an empty list if nothing."""


def review_script_prompts(
    *, brand_name: str, style_notes: str | None, script: dict, minutes: int, goals: list[str],
) -> tuple[str, str]:
    words = minutes * WORDS_PER_MINUTE
    system = system_prompt(
        "a careful senior editor and technical reviewer",
        brand_name,
        style_notes,
        "\n\n".join([CONCEPT_SHAPE, SPEECH_RULES, REVIEW_SHAPE]),
    )
    user = (
        "Review this narration script and return a fixed version. Check: every house-style rule (no \"!\", "
        "no lesson/module/lab numbers, opening not \"Imagine\" by habit, calm classroom tone), the concept-lesson "
        f"shape, length (about {words} spoken words; trim or extend to within 10%), factual accuracy of every "
        "claim, command and number, and that hard words have `say`/`cap`. Keep line ids stable where you can.\n"
        "Goals the lesson must meet:\n" + "\n".join(f"- {g}" for g in goals) + "\n\nScript:\n"
        + json.dumps(script, ensure_ascii=False)
    )
    return system, user


SCENE_SHAPE = """Reply with one JSON object only:
{"scenes": [{"id": "s1", "template": "title"|"bullets"|"diagram"|"code"|"compare"|"quiz"|"recap"|"outro",
  "title"?: str, "items"?: [str], "code"?: str, "language"?: str, "answer"?: int,
  "cues": [{"line": "<line id>", "keyword": "<a word or short phrase copied exactly from that line's text>",
            "action": "show"|"highlight"|"answer", "item"?: int}]}]}
Template guide (items are always plain strings):
- title: opening card; items[0] = subtitle. No cues.
- bullets: 2 to 5 short items; one "show" cue per item, in order.
- diagram: items are flows like "Build image -> Test image -> Run in cloud" or "App -> Database: reads data";
  a plain "Host" adds a box. One "show" cue per item. Max 6 boxes in total.
- code: a short snippet in `code` (max 12 lines) with `language`; separate the parts you explain with a blank
  line and give one "show" cue per part. Up to 4 short side notes in items.
- compare: items are rows "Left | Right", the first row being the two headings; one "show" cue per row.
- quiz: the pause-and-think question: title = the question (short), items = 3 or 4 options, "answer" = index of
  the correct option, and an "answer" cue on the line that gives the answer.
- recap: the 3 recap points; one "show" cue per point.
- outro: closing card (title optional). No cues.
"highlight" re-emphasises an item already shown ("item" = its index). Screen text is short (2 to 6 words per
item), no lesson or module numbers."""


def scene_plan_prompts(*, brand_name: str, style_notes: str | None, script: dict) -> tuple[str, str]:
    system = system_prompt("a motion designer planning slides for a narrated explainer video", brand_name, style_notes, SCENE_SHAPE)
    scene_ids = list(dict.fromkeys(line.get("scene") for line in script.get("lines", []) if line.get("scene")))
    user = (
        f"Plan one scene for each scene id the script uses ({', '.join(scene_ids)}), in order. Cues make things "
        "appear in time with the narration: each cue names a line of that scene and a keyword that appears "
        "word for word in that line's `text`.\n\nScript:\n" + json.dumps(script, ensure_ascii=False)
    )
    return system, user


def body_md_prompts(*, brand_name: str, style_notes: str | None, script: dict, item_title: str) -> tuple[str, str]:
    system = system_prompt(
        "a teacher writing the reading notes that sit under a lesson video",
        brand_name,
        style_notes,
        "Write in Markdown only (no JSON, no code fences around the whole reply). Use `##` headings, short "
        "paragraphs, bullet lists and code blocks where useful. Include a \"Key points\" list, a "
        "\"Common mistake\" section and a short \"Recap\" at the end. Don't start with the lesson title as a "
        "heading (the page shows it). Don't refer to \"this video\".",
    )
    user = f"Write the reading notes for \"{item_title}\" from this narration script:\n" + json.dumps(script, ensure_ascii=False)
    return system, user


QUIZ_SHAPE = """Reply with one JSON object only:
{"questions": [{"prompt": str, "options": [str, str, str, str], "correct_index": int (0-based), "explanation": str}]}
Write 4 to 6 multiple-choice questions with 4 options each. Test understanding, not trivia; one clearly correct
option; plausible wrong options; no "all of the above"; vary the position of the correct answer. The explanation
says why the answer is right in one or two sentences."""


def quiz_prompts(*, brand_name: str, style_notes: str | None, body_md: str, item_title: str, goals: list[str]) -> tuple[str, str]:
    system = system_prompt("a teacher writing a short check-your-understanding quiz", brand_name, style_notes, QUIZ_SHAPE)
    user = (
        f"Lesson: {item_title}\nGoals:\n" + "\n".join(f"- {g}" for g in goals) + "\n\nLesson notes:\n" + body_md
    )
    return system, user


# --- Lab steps ---

LAB_SHAPE = """Write the lab guide in Markdown only (no JSON, no code fences around the whole reply), with these
`##` sections in order: Objective, What you need (prerequisites, accounts, tools, cost notes and free-tier
warnings), Steps (numbered; exact commands in code blocks and exact console paths like
"Console → Service → Page → Button"), Expected output (what the learner should see), Verify (how to check it
worked), Clean up (remove everything that could cost money), Troubleshooting (common errors and fixes).
Don't start with the lab title as a heading."""


def lab_prompts(
    *, brand_name: str, style_notes: str | None, course_title: str, section_title: str, item_title: str,
    goals: list[str], minutes: int, level: str | None, feedback: str | None,
) -> tuple[str, str]:
    system = system_prompt("a hands-on lab author and practising engineer", brand_name, style_notes, LAB_SHAPE)
    user = (
        _course_context(course_title, section_title, item_title, goals)
        + f"\nLevel: {level or 'beginner'}\nThe lab should take about {max(minutes, 15)} minutes. Use current, "
        "real commands and console paths; prefer free tiers and local tools; note anything that can cost money."
    )
    return system, user + _feedback(feedback)


LAB_REVIEW_SHAPE = """Reply with one JSON object only:
{"lab_md": "<the full corrected lab guide in Markdown>", "notes": [str]}
`notes` lists what you changed and anything you are unsure about (commands or paths to double-check)."""


def lab_review_prompts(*, brand_name: str, style_notes: str | None, lab_md: str, goals: list[str]) -> tuple[str, str]:
    system = system_prompt("a careful senior engineer reviewing a hands-on lab", brand_name, style_notes, LAB_REVIEW_SHAPE)
    user = (
        "Review this lab guide and return a fixed version. Check every command, flag, console path and expected "
        "output for accuracy, that the steps work in order from a clean start, that clean-up removes everything "
        "billable, and the house style. Goals:\n" + "\n".join(f"- {g}" for g in goals) + "\n\nLab guide:\n" + lab_md
    )
    return system, user
