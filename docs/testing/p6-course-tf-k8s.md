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

## Independent content review (second agent, 30 Nov 2026)

Every lesson and quiz in both courses was read against the current Terraform Associate (004) objectives and the CKA/CKAD
curricula (domain names match `data/mock_tests/*.json` exactly). Quiz answers were re-derived; each quiz was compared with the
mock-test question banks for reuse. No personal names remain (example user names and third-party image/repo owners replaced).

| Area | Fix |
|---|---|
| Terraform: "registry, editions and licence" lesson | Added the missing licence content (BSL 1.1 since 1.6; OpenTofu fork) |
| Terraform: modules | Clarified that a private registry address adds a hostname (`HOSTNAME/ORG/NAME/PROVIDER`) |
| Terraform: HCP policy | Sentinel has advisory / soft- / hard-mandatory; OPA is advisory or mandatory |
| Terraform: quizzes | Rewrote two questions (sensitive values, providers) that were too close to mock-test questions as original scenarios |
| Terraform: examples | Personal-name IAM users replaced with role names |
| K8s: kubeadm upgrade | Added the pkgs.k8s.io per-minor apt repository step and its "version not found" trap |
| K8s: etcd | `etcdctl snapshot restore/status` were removed in etcd 3.6; use `etcdutl` |
| K8s: Services | `kubectl get svc,endpointslices -l ...` hid the Service; split into two commands |
| K8s: troubleshooting | Replaced a third-party debug image with `busybox` and busybox-available commands |
| K8s: Helm | Bitnami's free chart catalogue changed in 2025; examples now use a placeholder repo plus an OCI example |
| K8s: Kustomize | `commonLabels` (deprecated) replaced with `labels`; patch file added to the tree |
| K8s: ServiceAccounts | `kubectl create token` issues a short-lived token; long-lived needs a token Secret |
| K8s: RBAC example, API versions | Personal-name user replaced; `cronjobs.v1.batch` casing |

Re-checked on scratch DB `tfk8s_review` (restore of local `lms`, plus `devops` category and `kubernetes-cka` certification):
run 1 created both courses and three certification links; run 2 reported "updated" / "already linked" with identical counts
(68 lessons, 17 quizzes, 85 questions, 22 sections, 5 certification links). One lesson per section (19 pages) rendered at 390 px
signed in as the student: `scrollWidth` 390 on all, no element overflowing outside code blocks and tables. Scripts compile with
warnings as errors and import alongside `app.main`. Scratch DB dropped; servers on :8441 and :4441 stopped.
