"""Removes "free" claims about paid courses (owner, 23 Dec 2026, BLUEPRINT v53): first the three older AI courses
(AI for Beginners, Prompting for Professionals, AI Builder), then (owner, later on 23 Dec) every paid course: `--all`
takes every Published and Coming-soon course (Coming-soon prep courses at 0 are priced at launch).
Prices and videos are not touched.

For each course named, it looks at every stored text of the course: title, description, SEO title and description,
the page lists (highlights, includes, who it is for, prerequisites, outcomes), section titles, lesson titles and
bodies, lesson resource titles, lab titles and instructions, lab resource titles, quiz titles and descriptions, and
quiz question prompts and explanations. Phrases that call the course or its lessons free are rewritten (see RULES;
the course's own page fields also get PAGE_RULES, and a "free" tag is taken off the course);
"free" about something else (a free GitHub account, the free tiers of ChatGPT, free local embeddings) is correct and
stays, and every such kept mention is printed so a person can check it.

`--site` also fixes site-wide copy that calls every course free: the welcome and course-launch emails (subject and
body) and the new-course push text.

A dry run by default: prints table, field, row, old and new for every change. Add `--apply` to save. Safe to re-run.

Usage: python -m app.scripts.remove_free_wording [<slug> ...] [--all] [--site] [--apply]
  (no slugs and no --all: ai-for-beginners ai-at-work-prompting-for-professionals ai-builder)
"""

import asyncio
import re
import sys

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import AsyncSessionLocal
from app.models.course import Course, CourseStatus, Lesson, Quiz, Section, SectionLesson, SectionQuiz
from app.models.email import EmailTrigger
from app.models.lab import CourseLabAttachment, Lab
from app.models.notifications import NotificationSettings

DEFAULT_SLUGS = ["ai-for-beginners", "ai-at-work-prompting-for-professionals", "ai-builder"]

def _article(article: str, word: str) -> str:
    """'a' or 'an' (keeping the capital) for the word that now follows it; 'the' stays."""
    if article.lower() == "the":
        return article
    an = word[:1].lower() in "aeiou"
    return ("An" if an else "A") if article[0].isupper() else ("an" if an else "a")


def _drop_free(m: re.Match) -> str:
    """'A free, hands-on course' -> 'A hands-on course'; 'a free AI course' -> 'an AI course'."""
    return f"{_article(m.group(1), m.group(2))} {m.group(2)} {m.group(3)}"


def _cap(m: re.Match) -> str:
    """'Free lessons' at the start keeps a capital: 'Our free course' -> 'Our course'."""
    return m.group(1) + " " + m.group(2)


# (pattern, replacement). Each removes a claim that THIS course (or its lessons) is free, and nothing else: generic
# "a free course" could be someone else's (a free course on Coursera), so it is only printed as kept, for a person to
# check in the dry run.
RULES: list[tuple[re.Pattern, object]] = [
    # "100% free course" -> "course"
    (re.compile(r"\b100% [Ff]ree (?=[Cc]ourse)"), ""),
    # "A free, hands-on course" / "is a free, practical course" / "is the free intermediate course" (WebMagic's own
    # descriptions: the course names itself just before)
    (re.compile(r"\b([Aa]n?|[Tt]he) free,? ([\w-]+) (course|study course|prep course)\b(?= (?:by WebMagic|that|on|for))"),
     _drop_free),
    # "this free course", "our free lessons"
    (re.compile(r"\b([Tt]his|[Oo]ur) free (course|lessons|video course|videos)\b"), _cap),
    # a lab's practice prompt in AI for Beginners: "I'm starting a free course on AI for beginners."
    (re.compile(r"\b(starting|taking|doing) a free course\b"), r"\1 a course"),
    # the first lesson's title "…: Free Course Intro"
    (re.compile(r"\bFree Course Intro\b"), "Course Intro"),
    # The practice-files link in Prompting's lessons ends "(free)." after the course name: not needed.
    (re.compile(r"(prompting-for-professionals</a>) \(free\)"), r"\1"),
]

def _drop_free_page(m: re.Match) -> str:
    """'Free Kubernetes prep course' -> 'Kubernetes prep course'; 'Free hands-on Docker course' -> 'Hands-on ...'."""
    rest = m.group(2)
    return rest[:1].upper() + rest[1:] if m.group(1) == "F" else rest


# Extra rules for the course's own page fields (title, description, SEO title and description, page lists), where
# any "free" that leads up to "course" describes this course (owner, 23 Dec: no paid course may say "free").
PAGE_RULES: list[tuple[re.Pattern, object]] = [
    # "A free, self-paced study course" / "A free, hands-on AWS course" -> "A self-paced ..." / "A hands-on AWS ..."
    (re.compile(r"\b([Aa]n?) free,? (?=([\w-]+)(?:(?!account)[^.,:;|<]){0,60}?\b[Cc]ourses?\b)"),
     lambda m: _article(m.group(1), m.group(2)) + " "),
    # a list item "Free, self-paced and no AWS experience needed" -> "Self-paced and ..."
    (re.compile(r"^Free, (\w)"), lambda m: m.group(1).upper()),
    # "| Free Prep Course", "Free AWS Certified Cloud Practitioner (CLF-C02) prep course", "| Free Study Guide"
    # ("account" ends the search: "A free GitHub account (the course shows how…)" is about GitHub)
    (re.compile(r"\b([Ff])ree ((?:(?!account)[^.,:;|<]){0,60}?\b(?:[Cc]ourses?|Study Guide|Study Course)\b)"), _drop_free_page),
    # "With a free certificate" (AWS Foundation): the certificate comes with the paid course
    (re.compile(r"\b([Ww]ith )?a free certificate\b"), lambda m: (m.group(1) or "") + "a certificate of completion"),
    # "quizzes and free hands-on labs" (the labs are part of the paid course)
    (re.compile(r"\b([Ff])ree (hands-on labs)\b"), _drop_free_page),
]

FREE = re.compile(r"(?i)\bfree\b")


def rewrite(value: str | None, page: bool = False) -> str | None:
    """page: the value is one of the course's own page fields, so PAGE_RULES apply too."""
    if not value:
        return value
    out = value
    for pattern, repl in (PAGE_RULES + RULES if page else RULES):
        out = pattern.sub(repl, out)
    # a doubled space left by a removal
    out = re.sub(r"(?<=\S)  +(?=\S)", " ", out) if out != value else out
    return out


def snippets(value: str) -> list[str]:
    return [value[max(0, m.start() - 70): m.end() + 50].replace("\n", " ") for m in FREE.finditer(value)]


class Report:
    def __init__(self) -> None:
        self.changes = 0
        self.kept = 0
        self.seen: set = set()

    def text(self, obj, attr: str, label: str, page: bool = False) -> None:
        key = (type(obj).__name__, getattr(obj, "id", None), attr)
        if key in self.seen:
            return
        self.seen.add(key)
        old = getattr(obj, attr)
        new = rewrite(old, page)
        if new != old:
            setattr(obj, attr, new)
            self.changes += 1
            print(f"  change {label}.{attr}\n    old: {old!r}\n    new: {new!r}")
        if new and FREE.search(new):
            for s in snippets(new):
                self.kept += 1
                print(f"  kept   {label}.{attr}: …{s}…")

    def text_list(self, obj, attr: str, label: str) -> None:
        old = list(getattr(obj, attr) or [])
        new = [rewrite(v, page=True) if isinstance(v, str) else v for v in old]
        if new != old:
            setattr(obj, attr, new)
            self.changes += 1
            print(f"  change {label}.{attr}\n    old: {old!r}\n    new: {new!r}")
        for v in new:
            if isinstance(v, str) and FREE.search(v):
                self.kept += 1
                print(f"  kept   {label}.{attr}: {v!r}")


async def fix_course(db, slug: str, report: Report) -> bool:
    course = await db.scalar(
        select(Course).where(Course.slug == slug).options(
            selectinload(Course.tags),
            selectinload(Course.sections).selectinload(Section.lesson_links).selectinload(SectionLesson.lesson)
            .selectinload(Lesson.resources),
            selectinload(Course.sections).selectinload(Section.quiz_links).selectinload(SectionQuiz.quiz)
            .selectinload(Quiz.questions),
            selectinload(Course.lab_attachments).selectinload(CourseLabAttachment.lab).selectinload(Lab.resources),
        )
    )
    if course is None:
        print(f"{slug}: not found")
        return False
    print(f"{slug} ({course.status.value}, price {course.price} {course.currency}):")
    c = f"course {slug}"
    for attr in ("title", "description", "seo_title", "seo_description"):
        report.text(course, attr, c, page=True)
    free_tags = [t for t in course.tags if t.slug == "free"]
    for tag in free_tags:
        course.tags.remove(tag)
        report.changes += 1
        print(f"  change {c}.tags: removed the tag {tag.name!r}")
    for attr in ("highlights", "includes", "who_this_is_for", "prerequisites", "learning_outcomes"):
        report.text_list(course, attr, c)
    for section in course.sections:
        report.text(section, "title", f"section {section.title!r}")
        for link in section.lesson_links:
            lesson = link.lesson
            label = f"lesson {lesson.id}"
            report.text(lesson, "title", label)
            report.text(lesson, "body_content", label)
            for res in lesson.resources:
                report.text(res, "title", f"lesson resource {res.id}")
        for qlink in section.quiz_links:
            quiz = qlink.quiz
            report.text(quiz, "title", f"quiz {quiz.id}")
            report.text(quiz, "description", f"quiz {quiz.id}")
            for q in quiz.questions:
                report.text(q, "prompt", f"quiz question {q.id}")
                report.text(q, "explanation", f"quiz question {q.id}")
    for attachment in course.lab_attachments:
        lab = attachment.lab
        report.text(lab, "title", f"lab {lab.id}")
        report.text(lab, "description", f"lab {lab.id}")
        for res in lab.resources:
            report.text(res, "title", f"lab resource {res.id}")
    return True


# Site-wide copy that calls every course free (exact phrases from the seeded templates and defaults).
SITE_PHRASES = [
    ("Every course is free: short video lessons", "Every course has short video lessons"),
    ("Browse free courses", "Browse courses"),
    (" is now live and free to start.", " is now live."),
    (" is now open and free to start.", " is now open."),
    ("Start learning for free.", "Start learning today."),
]


def site_rewrite(value: str | None) -> str | None:
    if not value:
        return value
    for a, b in SITE_PHRASES:
        value = value.replace(a, b)
    return value


async def fix_site(db, report: Report) -> None:
    print("site-wide copy:")
    for trig in (await db.scalars(select(EmailTrigger).order_by(EmailTrigger.key))).all():
        for attr in ("subject", "body_html"):
            old = getattr(trig, attr)
            new = site_rewrite(old)
            if new != old:
                setattr(trig, attr, new)
                report.changes += 1
                print(f"  change email {trig.key}.{attr}\n    old: {old!r}\n    new: {new!r}")
            for s in snippets(new or ""):
                report.kept += 1
                print(f"  kept   email {trig.key}.{attr}: …{s}…")
    for row in (await db.scalars(select(NotificationSettings))).all():
        for attr in ("new_course_title", "new_course_body"):
            old = getattr(row, attr)
            new = site_rewrite(old)
            if new != old:
                setattr(row, attr, new)
                report.changes += 1
                print(f"  change push settings.{attr}\n    old: {old!r}\n    new: {new!r}")


async def run(slugs: list[str], site: bool, apply: bool, all_paid: bool = False) -> Report:
    report = Report()
    async with AsyncSessionLocal() as db:
        if all_paid:
            paid = (await db.scalars(
                # every course on sale or coming: Coming-soon prep courses still at 0 get their price at launch
                select(Course.slug).where(Course.status.in_((CourseStatus.PUBLISHED, CourseStatus.COMING_SOON)))
                .order_by(Course.slug)
            )).all()
            slugs = list(dict.fromkeys([*slugs, *paid]))
            print(f"--all: {len(slugs)} course(s): {' '.join(slugs)}")
        missing = []
        for slug in slugs:
            if not await fix_course(db, slug, report):
                missing.append(slug)
        if missing:
            await db.rollback()
            raise SystemExit(f"nothing changed: not found: {', '.join(missing)}")
        if site:
            await fix_site(db, report)
        if apply:
            await db.commit()
            print(f"saved: {report.changes} change(s); {report.kept} other mention(s) of 'free' kept")
        else:
            await db.rollback()
            print(f"dry run: {report.changes} change(s) would be made; {report.kept} other mention(s) of 'free' kept; "
                  "nothing saved (add --apply)")
    return report


def main(argv: list[str]) -> None:
    apply = "--apply" in argv
    site = "--site" in argv
    all_paid = "--all" in argv
    slugs = [a for a in argv if a not in ("--apply", "--site", "--all")]
    if any(a.startswith("-") for a in slugs):
        raise SystemExit(__doc__.split("Usage: ")[1].strip())
    asyncio.run(run(slugs or ([] if all_paid else DEFAULT_SLUGS), site, apply, all_paid))


if __name__ == "__main__":
    main(sys.argv[1:])
