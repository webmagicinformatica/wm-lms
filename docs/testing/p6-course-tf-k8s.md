# Test report: Terraform Associate (004) and Kubernetes (CKA/CKAD) prep courses

Date: 30 Nov 2026. Branch `wip/p6-course-tf-k8s`. Screenshots: [`../screenshots/p6-course-tf-k8s/`](../screenshots/p6-course-tf-k8s/)
(desktop 1280 px, phone 390 px, light and dark).

## What was built

| Script | Course | Content |
|---|---|---|
| `backend/app/scripts/create_terraform_associate_004_prep.py` | Terraform Associate (004) Prep (`terraform-associate-004-prep`) | 8 domain sections + "Check your readiness"; 29 lessons; 8 quizzes, 40 questions; linked to `hashicorp-terraform-associate` |
| `backend/app/scripts/create_kubernetes_essentials_cka_ckad.py` | Kubernetes Essentials for CKA and CKAD (`kubernetes-essentials-cka-ckad`) | 9 domain sections (5 CKA + 5 CKAD, Services and Networking shared) + exam technique and readiness; 35 lessons; 9 quizzes, 45 questions; linked to `kubernetes-cka` and `kubernetes-ckad` |
| `backend/app/scripts/_prep_course.py` | Shared engine | Idempotent upsert of course, sections, lessons, quizzes and certification links |

Courses are published, free (price 0, included in Premium), TEXT lessons, category `devops`, certificate on. Section titles are exactly the domain
names in `data/mock_tests/*.json`. The certification link uses stage "Exam prep" and is created only when missing; a certification that does not
exist is skipped with a printed warning (so is a missing `devops` category: the course is then created without one).

## Checks (scratch database `p6course`, a restore of the local `lms` dump; `devops` category and the `kubernetes-cka` certification were added there because they are missing locally)

| Check | Result |
|---|---|
| Run 1 of each script | Terraform: 9 sections, 29 lessons, 40 questions, linked. Kubernetes: 10 sections, 35 lessons, 45 questions, linked to both certifications |
| Run 2 of each script | "updated", "already linked" for every link; DB counts unchanged (lessons 4 + 29 + 35 = 68, quizzes 17, no duplicates) |
| Section titles vs mock test domains | Identical strings (taken from the same constants as the JSON files) |
| Lesson page at 390 px (`/courses/<slug>/lessons/<id>`, signed in as the student) | No horizontal scroll (`scrollWidth` 390), tables wrap, code blocks scroll inside their box with the Copy button; no overflow outside code and tables. Light and dark checked |
| Course pages at 1280 and 390 px | Render, no horizontal scroll |
| Facts | Checked against the current exam domains and Kubernetes and Terraform docs as known on 30 Nov 2026 (Terraform 1.12 features, `use_lockfile`, `import`/`moved`/`removed` blocks, Gateway API v1, Pod Security Admission, native sidecars). See open items |

Scratch database dropped, local servers on :8431 and :4431 stopped.

## Open items for review

- Content facts worth a second look by a reviewer with the official guides open: ingress-nginx retirement wording, native sidecar GA version, the `use_lockfile` S3 locking note.
- `exam_domains[].course_id` on the certification rows is not set by these scripts; link it in the admin if the certification page should send each domain to the course.
- Register both scripts in `docs/admin-scripts.md` and the deploy workflow at merge (deliberately not done here).
