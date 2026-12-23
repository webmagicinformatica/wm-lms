"""Shared argument parsing for the lesson scripts that take lesson ids and/or `--course <slug>` and `--apply`."""
import uuid

from app.scripts.rerender_video_lessons import _course_lessons


async def lesson_ids_from_args(db, argv: list[str]) -> tuple[list[uuid.UUID] | None, bool, list[str]]:
    """(lesson ids in course order, apply, messages). None ids means bad or missing arguments."""
    apply = "--apply" in argv
    args = [a for a in argv if a != "--apply"]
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
    if not (raw or slugs):
        return None, apply, []
    try:
        ids = [uuid.UUID(a) for a in raw]
    except ValueError as exc:
        return None, apply, [f"Not a lesson id: {exc}"]
    msgs: list[str] = []
    if slugs:
        more, missing = await _course_lessons(db, slugs)
        msgs += [f"NOT FOUND course {s}" for s in missing]
        ids += more
    return list(dict.fromkeys(ids)), apply, msgs


def report(results, apply: bool, done_word: str, dry_word: str) -> None:
    """Prints each lesson's outcome (lesson ids only, never video links: Actions logs are public)."""
    counts: dict[str, int] = {}
    for lid, outcome in results:
        print(f"{lid}: {outcome}")
        key = outcome if outcome.startswith("skipped") else (done_word if apply else dry_word)
        counts[key] = counts.get(key, 0) + 1
    for k, n in sorted(counts.items()):
        print(f"{n} {k}")
    if not apply:
        print("dry run; add --apply to save")
