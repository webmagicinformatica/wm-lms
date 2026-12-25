"""Shared arguments and output for the lab video scripts (P8-40): lab ids, `--course <slug>`, `--all`, `--apply`.

Never prints a video link or a YouTube id (Actions logs are public and some videos are unlisted), only a short
fingerprint of the id: sha256, first 10 hex digits.
"""
import hashlib
import uuid

from sqlalchemy import select

from app.models.course import Course
from app.models.lab import CourseLabAttachment, Lab, VideoPipelineLab
from app.services.youtube import extract_youtube_video_id


async def _course_labs(db, slugs: list[str]) -> tuple[list[uuid.UUID], list[str]]:
    """Lab ids attached to the given courses (any status), in course order."""
    courses = (await db.execute(select(Course.id, Course.slug).where(Course.slug.in_(slugs)).order_by(Course.slug))).all()
    missing = sorted(set(slugs) - {c.slug for c in courses})
    ids: list[uuid.UUID] = []
    for c in courses:
        ids += list(await db.scalars(
            select(CourseLabAttachment.lab_id).where(CourseLabAttachment.course_id == c.id)
            .order_by(CourseLabAttachment.order, CourseLabAttachment.id)
        ))
    return list(dict.fromkeys(ids)), missing


async def youtube_labs(db) -> list[uuid.UUID]:
    """Every lab whose video is a YouTube link, in a course or not."""
    rows = (await db.execute(select(Lab.id, Lab.video_url).where(Lab.video_url.is_not(None)).order_by(Lab.title, Lab.id))).all()
    return [r.id for r in rows if extract_youtube_video_id(r.video_url or "")]


async def saved_youtube_labs(db) -> list[uuid.UUID]:
    """Every lab with a saved YouTube id."""
    return list(await db.scalars(
        select(Lab.id).join(VideoPipelineLab, VideoPipelineLab.lab_id == Lab.id)
        .where(VideoPipelineLab.youtube_id.is_not(None)).order_by(Lab.title, Lab.id)
    ))


async def lab_ids_from_args(db, argv: list[str], all_labs) -> tuple[list[uuid.UUID] | None, bool, list[str]]:
    """(lab ids, apply, messages). `all_labs(db)` gives the ids for --all. None ids means bad or missing arguments."""
    apply = "--apply" in argv
    every = "--all" in argv
    args = [a for a in argv if a not in ("--apply", "--all")]
    slugs: list[str] = []
    raw: list[str] = []
    i = 0
    while i < len(args):
        if args[i] == "--course" and i + 1 < len(args):
            slugs.append(args[i + 1])
            i += 2
            continue
        raw.append(args[i])
        i += 1
    if not (raw or slugs or every):
        return None, apply, []
    try:
        ids = [uuid.UUID(a) for a in raw]
    except ValueError as exc:
        return None, apply, [f"Not a lab id: {exc}"]
    msgs: list[str] = []
    if slugs:
        more, missing = await _course_labs(db, slugs)
        msgs += [f"NOT FOUND course {s}" for s in missing]
        ids += more
    if every:
        ids += await all_labs(db)
    return list(dict.fromkeys(ids)), apply, msgs


def fingerprint(youtube_id: str | None) -> str:
    return hashlib.sha256(youtube_id.encode()).hexdigest()[:10] if youtube_id else "-"


async def describe(db, ids: list[uuid.UUID]) -> dict[uuid.UUID, str]:
    """'yt#<fingerprint> <title>' per lab: the id it plays now, else the one saved for it."""
    labs = {l.id: l for l in (await db.scalars(select(Lab).where(Lab.id.in_(ids)))).all()}
    saved = dict((await db.execute(
        select(VideoPipelineLab.lab_id, VideoPipelineLab.youtube_id).where(VideoPipelineLab.lab_id.in_(ids))
    )).all())
    out: dict[uuid.UUID, str] = {}
    for lid in ids:
        lab = labs.get(lid)
        yid = extract_youtube_video_id((lab.video_url if lab else "") or "") or saved.get(lid)
        out[lid] = f"yt#{fingerprint(yid)} {(lab.title if lab else '?')[:70]}"
    return out


def report(results, labels: dict[uuid.UUID, str], apply: bool, done_word: str, dry_word: str) -> None:
    """Prints each lab's outcome and summary counts (lab ids, titles and fingerprints only)."""
    counts: dict[str, int] = {}
    for lid, outcome in results:
        print(f"lab {lid} {labels.get(lid, '')}: {outcome}")
        key = outcome.split(";")[0] if outcome.startswith("skipped") else (done_word if apply else dry_word)
        counts[key] = counts.get(key, 0) + 1
    for k, n in sorted(counts.items()):
        print(f"{n} {k}")
    if not apply:
        print("dry run; add --apply to save")
