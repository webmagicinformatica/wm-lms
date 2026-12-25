# Test report: SEO for every topic (SEO-24, SEO-25)

25 Dec 2026 · branches `claude/seo-topic-leaders` (wm-lms) and `claude/seo-leader-titles` (wm-content)

## Evidence used (Search Console, 24 Sep – 23 Dec)

- "aws certification" 1,009 impressions, position 7, shown with the **homepage**; "aws certification course" 77, "aws
  training and certification" 60: no AWS page claimed these searches.
- "devops training online" position 6 and "devops course online" on `/classrooms/devops-training-online` (72
  impressions), which forwarded to the general /courses list after live classes were switched off.
- `/classrooms/agentic-ai-training-online`: 94 impressions.
- Leaders rechecked on the live catalog (hours, lessons, labs, quizzes, enrolments): AWS Foundation rebuilt (17 h,
  56 lessons, 19 labs, 13 quizzes) and now leads AWS.

## Checks

| Check | Result |
|---|---|
| `tsc`, `eslint src`, `next build` with no API | pass |
| wm-content `tools/validate.py` | 0 errors, 0 warnings |
| 11 leader search titles | 30–41 characters, each starts with its phrase; five descriptions brought under 160 (cloud computing 154, networking 157, Docker, Google Cloud, Terraform after review) |
| Built site against the live API: path titles | AWS / Microsoft Azure / Google Cloud / Kubernetes and Containers **Certification Path**; GitHub (5 of 9 exam), DevOps, Generative AI **Learning Path** |
| `/classrooms/devops-training-online` | 308 → `/learning-paths/devops` |
| `/classrooms/agentic-ai-training-online` | 308 → `/learning-paths/ai` |
| `/classrooms/something-else`, `/classrooms` | 308 → `/courses` |
| Slug rule on samples (`azure-devops-batch` → Azure, `maintenance` → no AI match, `git-basics` → GitHub) | as expected |

No visible layout change (titles and redirects only), so no new screenshots.

## Independent review (a separate agent)

Nothing serious; safe to merge. Fixed: the `learningPathSeo` doc comment had been split from its function by the
new regex (moved, and it now mentions Certification Path); wrong tracker id in the keyword map (Y-51); three leader
descriptions over 160 (Docker 165, Google Cloud 162, Terraform 170; Terraform's last sentence "Covers Terraform
Associate 004" would have been cut); the exam-code pattern now also matches AWS codes like SAA-C03; the GitHub 60%
line noted in the keyword map. Left: the Kubernetes path title is long (would need a per-path override); slug
matching is substring-based (no real slug is affected).
