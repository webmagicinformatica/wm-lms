# Test report: "Start with <leader>" on course pages (SEO-10)

24 Dec 2026 · branch `claude/seo-start-here`

## What it does

`GET /api/catalog/courses/{slug}/topic-path` returns the course's topic (TECHNOLOGY) learning path and that path's
first live course (`app/services/topic_path.py`). The course page shows a card under the course facts:

- on the first course: "**Start here.** This is the first of 10 courses in the Microsoft Azure learning path."
- on the others: "New to Microsoft Azure? **Start with Azure Foundation**, the first of 10 courses in the learning path."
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

## Independent review

See the PR.
