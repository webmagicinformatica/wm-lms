# Test report: "Start with <leader>" on course pages (SEO-10)

24 Dec 2026 · branch `claude/seo-start-here`

## What it does

`GET /api/catalog/courses/{slug}/topic-path` returns the course's topic (TECHNOLOGY) learning path and that path's
first live course (`app/services/topic_path.py`). The course page shows a card under the course facts:

- on the first course: "**Start here.** This is the first course of the learning path."
- on the others: "New to Microsoft Azure? **Start with Azure Foundation**, the first course of the path."
- both: "See the Microsoft Azure learning path ›".

A course on several topic paths gets the one where it sits nearest the start, then the shorter path, then the slug.
Career-track and draft paths are ignored; a course on no topic path shows no card.

## Checks

| Check | Result |
|---|---|
| `tsc --noEmit`, `eslint src`, `next build` with no API | pass |
| Backend compile; DB test `tests/test_topic_path_db.py` (leader, non-leader, tie-break to the shorter path, coming soon, career and draft paths ignored, no path) | runs in PR checks (needs Postgres) |
| Built site against the live API through a local stand-in for the new endpoint (same rule): Azure Foundation | "Start here" card |
| Same: AZ-104 course | "New to Microsoft Azure? Start with Azure Foundation" |
| Same: Kubernetes for Beginners (on two topic paths) | Kubernetes and Containers path, start with Docker: Zero to Pro |
| Same: Intro to Python (no topic path) | no card |
| Playwright 1.66 (Docker image), desktop 1280 px and phone 390 px | screenshots in `docs/screenshots/seo-10/`; horizontal overflow 0 px on all four |

Found while checking and fixed: on phone the arrow sat apart from the wrapped link text, and the link's two lines
were spaced wider than the paragraph above it.

## Independent review (a separate agent)

Nothing serious: SQL, endpoint, route and DB test correct. Fixed:

| Finding | Fix |
|---|---|
| A course listed twice on a path counted twice (count, position) | counted once, at its first place |
| "first of N courses" counted only live courses; the path page also lists coming-soon ones | the card no longer gives a count: "the first course of the path" |
| Fetched for enrolled learners, who never see the card | skipped when enrolled |
| Icon not hidden from screen readers | `aria-hidden` on its wrapper |
| A path title ending "learning path" would read twice | guarded |
| The endpoint doesn't check the hidden-courses switch | kept, like the sibling `/career` and `/reviews` endpoints (public titles only) |
