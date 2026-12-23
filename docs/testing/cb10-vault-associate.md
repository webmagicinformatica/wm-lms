# CB10 HashiCorp Vault Associate Exam Prep: test report (23 Dec 2026)

**What was built:** the whole `hashicorp-vault-associate-exam-prep` course in `wm-content`: 11 sections,
60 lessons, 20 labs and 11 quizzes (110 questions). Each lesson has `lesson.md` notes and an English `video.json`;
there is no Hindi narration.
- **Lessons:** 9 are reused from the library (`core-exam.01/.02/.04/.06/.07/.08`, `core-security.03/.04/.06`) and
  51 belong to this course only.
- **Labs:** 20 labs on the learner's own computer at no cost: a Vault dev server in Docker (or a free GitHub
  Codespace), the `vault` CLI, the UI and the HTTP API. Across them the learner secures a small app with AppRole, a
  least-privilege policy, short-lived PostgreSQL credentials, transit encryption and Vault Agent.
- **Exam source:** sections follow the nine objectives of the official Vault Associate (003) content list. The exam
  tests Vault 1.19; the current Vault is 2.x, so the UI steps give the 2.x menu names with the 1.19 names in brackets.

**Written in the session** (owner decision: no Anthropic API key), checked with the generator's own checks.

**PRs:**
- wm-content: #30 (course, lessons, labs, quizzes, mock pack).
- wm-lms: #269 (mock pack copied to the importer, tracker), #275 (tracker), #305 (this report).
- wm-course-renderer: #91 (renderer sync, 51 jobs; merged with other courses' jobs).

## Library checks (wm-content)

| Check | Result |
|---|---|
| `python3 tools/validate.py --renderer ../wm-course-renderer` | **0 errors, 0 warnings** |
| `python3 -m tools.curriculum check hashicorp-vault-associate-exam-prep` | 0 problems |
| Unit tests | 103 passed, 4 skipped |
| Mock `validate` | `[]` (no errors) |
| CI on #30 ("Library checks", "Import to the site" dry run) | green |

## Independent reviews and fixes

**Course content.** Two agents that didn't write the content reviewed it: one for sections 1–5, one for 6–11. Each
ran its sections' labs on Vault 2.2.3 and 1.19 (11 and 9 labs). Every finding was fixed in #30:
- **Tokens:** a token role with `token_type=batch` needs `renewable=false`; `vault token renew -accessor` exists;
  the orphan batch token exception; the root token path.
- **Policies:** "deny wins" reworded around the most specific path (also in lesson `.48` and mock E1 Q47); the
  `default` policy ceiling noted.
- **Mounts and storage:** a mount's max TTL can exceed the system max; `sys/remount` needs `sudo`; snapshots don't;
  file and in-memory storage are officially supported; the `agent-registry/` default mount.
- **Transit:** the `min_encryption_version` explanation.
- **Other:** `SKIP_CHOWN` removed; the VSO instant-updates policy; the lesson `.50` DR exam tip; UI names in 2.x with
  the 1.19 name in brackets; quiz options rebalanced.

**Mock tests.** One agent reviewed the 108 questions: no wrong keys; 1 false fact, 2 ambiguous items, 6 duplicates
and 6 weak distractors fixed (26 fixes in all); the correct options of Choose-two items shuffled; 7 redirected
reference URLs updated and all 62 references return 200.

## Import

- **Import dry run on #30:** would create the course (Coming soon) with 11 sections, 51 new lessons, 9 shared
  lessons, 20 labs and 11 quizzes (110 questions).
- **Import on merge:** the first run failed with "error code: 521" (the site was down for a moment); the next run
  (51249027254) imported every course and created exactly that, as **Coming soon**.
- **Mock tests:** `import_mock_tests` (run 51250311298) created certification `hashicorp-vault-associate` with
  Practice Exam 1 and 2 (54 questions each, 6 per objective, since the exam publishes no weights) and linked the
  course.

## Videos

- **Renderer sync:** wm-course-renderer #91 added the 51 English job files (merged 23 Dec 04:52 UTC).
- **Claims:** `claim_video_lessons hashicorp-vault-associate-exam-prep` (run 51250857376) claimed 51 lessons.
- **Renders:** `daily` dispatched by hand (limit 100) under the queue rule (no dispatch while a run is waiting).
  The course was last in `jobs/order.txt`; daily run 51297807030 rendered all 51 and attached them to their lessons
  (`state/published.json` at 11:30 UTC). YouTube upload is off for every course.
- **Result:** 60 of 60 lessons have a video, 4 h 33 min in all. The 9 reused lessons already had theirs.

## Every video names this course or no course (P10-41)

- core-security.04's jobs were set to `""` by wm-course-renderer #88 (CB5); core-security.06's DevSecOps job by #92
  (CB12). The renderer ignores `course_title` since #80.
- **All 60 lessons:** each has a renderer job with `course_title: ""`, and each is in `state/published.json`. Lesson
  ids come from the live course sidebar.

| # | Lesson | Job file | `course_title` | Video |
|---:|---|---|---|---|
| 1 | The Vault Associate (003) exam: nine objectives in one hour | `hashicorp-vault-associate-exam-prep/001-2f0dd217-26de-4df6-acbc-a2c45a533cbb.json` | "" | yes |
| 2 | How certification exams work: formats, scoring and booking | `github-actions-gh-200-exam-prep/002-84bf0a7c-ca3f-4fe4-b04e-c79f4d61bdeb.json` | "" | yes |
| 3 | Reading an exam guide: domains, weights and objectives | `github-actions-gh-200-exam-prep/003-8cca6439-f058-4e83-925a-88cb669059bd.json` | "" | yes |
| 4 | Secrets: what not to hard-code, and where to keep them | `devsecops-secure-the-pipeline/008-cad975bd-dde1-4279-a95b-748874b0f856.json` | "" | yes |
| 5 | What Vault does: secrets, identity-based access and the requ | `hashicorp-vault-associate-exam-prep/005-a41379d5-3931-4866-a5a3-0bb92f4261e2.json` | "" | yes |
| 6 | Three ways in: the Vault CLI, the UI and the HTTP API | `hashicorp-vault-associate-exam-prep/006-793f119a-2bad-4c5e-b3e6-01447074f4a6.json` | "" | yes |
| 7 | How Vault protects data: the barrier, the encryption key and | `hashicorp-vault-associate-exam-prep/007-7def2d40-2dc4-437b-8c5d-4f636af39b63.json` | "" | yes |
| 8 | Sealed and unsealed: Shamir key shares, initialisation and t | `hashicorp-vault-associate-exam-prep/008-b431f116-873c-4725-b6d0-6379aa157e5e.json` | "" | yes |
| 9 | Auto-unseal, recovery keys and seal wrapping | `hashicorp-vault-associate-exam-prep/009-2852e23e-b25f-4c68-8216-031e9426ffe9.json` | "" | yes |
| 10 | Environment variables the vault CLI reads | `hashicorp-vault-associate-exam-prep/010-5c4711ce-b350-4b41-86de-3aecad21336a.json` | "" | yes |
| 11 | Why auth methods exist: from a login to a token | `hashicorp-vault-associate-exam-prep/011-349752e4-01ce-49f0-b720-3e8da3309420.json` | "" | yes |
| 12 | Human and machine auth methods: choosing one for a use case | `hashicorp-vault-associate-exam-prep/012-ab13c5fe-459b-4c95-9b42-0ffe12f6ce34.json` | "" | yes |
| 13 | Workload identity: roles, managed identities and OIDC federa | `devsecops-secure-the-pipeline/017-6a9d0d79-1f7a-4be0-86df-dbee492915e6.json` | "" | yes |
| 14 | AppRole: role ID, secret ID and secure introduction | `hashicorp-vault-associate-exam-prep/014-d2685445-68ad-4819-a0cf-d4ae3367ce7a.json` | "" | yes |
| 15 | Entities, aliases and groups: one identity across auth metho | `hashicorp-vault-associate-exam-prep/015-03d9cbfa-2707-4d3b-805b-b98fe7fb786b.json` | "" | yes |
| 16 | Enable, configure and use auth methods with the CLI, UI and  | `hashicorp-vault-associate-exam-prep/016-661962ec-ad71-4e36-b633-80a0a8d28932.json` | "" | yes |
| 17 | Policies: deny by default, and the default and root policies | `hashicorp-vault-associate-exam-prep/017-dbb49648-1c59-42ef-b2d0-d12f1c925868.json` | "" | yes |
| 18 | Least privilege and role-based access | `devsecops-secure-the-pipeline/016-51bbd389-a131-494c-9f64-be3e95944862.json` | "" | yes |
| 19 | Policy paths: exact paths, the * glob and the + segment wild | `hashicorp-vault-associate-exam-prep/019-de587f95-99ae-4d52-943f-fc5fff89ae84.json` | "" | yes |
| 20 | Capabilities: create, read, update, patch, delete, list, sud | `hashicorp-vault-associate-exam-prep/020-fb8c38fa-1006-410b-be12-808deddbd5c4.json` | "" | yes |
| 21 | Choosing a policy from requirements: worked scenarios | `hashicorp-vault-associate-exam-prep/021-332f5ea8-354a-47bd-9cf1-618afe0c0335.json` | "" | yes |
| 22 | Write, test and attach policies with the CLI and UI | `hashicorp-vault-associate-exam-prep/022-b6658775-81c9-4397-ae68-81b7e7eca257.json` | "" | yes |
| 23 | Tokens: what a token carries and how to inspect it | `hashicorp-vault-associate-exam-prep/023-122732fa-aecb-4850-90c7-e229abfb901a.json` | "" | yes |
| 24 | Service tokens vs batch tokens | `hashicorp-vault-associate-exam-prep/024-90119b0a-d7e9-44f6-abc2-9e45172387d8.json` | "" | yes |
| 25 | The root token: when to use it, how to revoke it and how to  | `hashicorp-vault-associate-exam-prep/025-0278fdc8-e53b-4498-a598-712f9451bd30.json` | "" | yes |
| 26 | Token accessors: look up, renew and revoke without the token | `hashicorp-vault-associate-exam-prep/026-6d577d8b-893c-4c7c-8e57-f3c5ddc7233b.json` | "" | yes |
| 27 | Time to live: TTL, max TTL, renewal and periodic tokens | `hashicorp-vault-associate-exam-prep/027-4be070b8-843b-44ca-96a3-5f742103d612.json` | "" | yes |
| 28 | Token hierarchy and orphan tokens | `hashicorp-vault-associate-exam-prep/028-2dfc2f6d-3b6b-49db-9f2c-3bcca1895d42.json` | "" | yes |
| 29 | Creating tokens for a need: policies, use limits, roles and  | `hashicorp-vault-associate-exam-prep/029-53ede176-1b93-448d-9738-ae00d91d1ada.json` | "" | yes |
| 30 | Secrets engines: what they are, mounts and paths | `hashicorp-vault-associate-exam-prep/030-6fb701c4-dac8-47a5-8be7-70c8dfdbe5ac.json` | "" | yes |
| 31 | Choosing a secrets engine for a use case | `hashicorp-vault-associate-exam-prep/031-3aa720e7-9eb0-408e-a4f1-8969004f244f.json` | "" | yes |
| 32 | Key/value secrets: KV version 1 vs version 2 | `hashicorp-vault-associate-exam-prep/032-507907e0-0faa-4457-afb7-e111dc4faad2.json` | "" | yes |
| 33 | Enable and tune secrets engines with the CLI, UI and API | `hashicorp-vault-associate-exam-prep/033-ebf9dc18-6e1a-4bcb-8459-3656de86212f.json` | "" | yes |
| 34 | Read and write secrets with the CLI, UI and API | `hashicorp-vault-associate-exam-prep/034-be5d16e1-6202-48f9-8f2e-bd248bc1ac73.json` | "" | yes |
| 35 | Cubbyhole and response wrapping | `hashicorp-vault-associate-exam-prep/035-c9c7beb7-88c3-4d18-9c3f-95fb5fcb7792.json` | "" | yes |
| 36 | Static vs dynamic secrets, and why short-lived credentials w | `hashicorp-vault-associate-exam-prep/036-e2bb1e9b-222b-408d-aa68-0de8984a9a3c.json` | "" | yes |
| 37 | The database secrets engine: connections, roles and generate | `hashicorp-vault-associate-exam-prep/037-b6bc650c-a86d-4943-86fe-fdd2da39c120.json` | "" | yes |
| 38 | Leases: lease IDs, durations and what Vault tracks | `hashicorp-vault-associate-exam-prep/038-cb5eeb8a-29f6-4ba8-8b1f-49d1002c574d.json` | "" | yes |
| 39 | Renewing and revoking leases | `hashicorp-vault-associate-exam-prep/039-c4d16b53-5d16-4b21-a192-233d847e0b4c.json` | "" | yes |
| 40 | PKI, SSH and cloud secrets engines in brief | `hashicorp-vault-associate-exam-prep/040-ed318794-bf89-4381-9e09-f8e60d892752.json` | "" | yes |
| 41 | The transit engine: encryption as a service | `hashicorp-vault-associate-exam-prep/041-859ad779-802f-4835-8cb7-a4b67b3cff17.json` | "" | yes |
| 42 | Encrypt and decrypt: base64, ciphertext and key versions | `hashicorp-vault-associate-exam-prep/042-b4ed3568-b7b8-4c8d-b8f2-6424b7cfda5d.json` | "" | yes |
| 43 | Rotate keys, rewrap ciphertext and set the minimum decryptio | `hashicorp-vault-associate-exam-prep/043-af2bbaea-3715-4fe8-a87f-295fbf5ffc37.json` | "" | yes |
| 44 | Self-managed Vault vs HCP Vault Dedicated | `hashicorp-vault-associate-exam-prep/044-e679082d-604e-4520-9537-a6fb68e9bf8e.json` | "" | yes |
| 45 | Cluster strategy: nodes, the active node, standbys and quoru | `hashicorp-vault-associate-exam-prep/045-17802886-ef1c-429f-9e4b-aeaa6a8b0c60.json` | "" | yes |
| 46 | Storage backends: Integrated Storage, Consul and the rest | `hashicorp-vault-associate-exam-prep/046-50b793ef-38c0-44c1-ade9-244d92975afe.json` | "" | yes |
| 47 | Disaster recovery replication vs performance replication | `hashicorp-vault-associate-exam-prep/047-124d1907-0a2b-449f-9578-014a9dc0bdc3.json` | "" | yes |
| 48 | Shamir and unsealing in a production cluster | `hashicorp-vault-associate-exam-prep/048-9911bc82-1f99-4ef6-abaa-ea3ee5136dbc.json` | "" | yes |
| 49 | Vault Agent: auto-auth, token sinks and caching | `hashicorp-vault-associate-exam-prep/049-94b7dd9d-65ae-4002-9d43-321a5af1ffef.json` | "" | yes |
| 50 | Vault Agent templates and process supervisor mode | `hashicorp-vault-associate-exam-prep/050-64995568-9c7a-443d-af48-04a8e9ba50df.json` | "" | yes |
| 51 | The Vault Secrets Operator: syncing Vault secrets into Kuber | `hashicorp-vault-associate-exam-prep/051-a059c95c-a267-4050-8231-e6fc526b5502.json` | "" | yes |
| 52 | Vault Secrets Operator features: encrypted client cache, ins | `hashicorp-vault-associate-exam-prep/052-34e39ccd-40bd-44bd-803f-0e9b2c27bf8e.json` | "" | yes |
| 53 | Answering scenario questions: keywords and elimination | `github-actions-gh-200-exam-prep/066-d6af9f45-980a-4dcd-81ad-26d2b8cf10f9.json` | "" | yes |
| 54 | Final review: auth methods, policies and tokens | `hashicorp-vault-associate-exam-prep/054-f1836233-291c-4f21-8fd8-5afbb61e0479.json` | "" | yes |
| 55 | Final review: leases, secrets engines and encryption as a se | `hashicorp-vault-associate-exam-prep/055-bff5b6d1-c436-4b5f-b623-12e4c3922dde.json` | "" | yes |
| 56 | Final review: architecture, deployment and access management | `hashicorp-vault-associate-exam-prep/056-fbcc6726-7d92-4ace-bdc1-14259bfbad50.json` | "" | yes |
| 57 | Reading CLI output and policies in exam questions | `hashicorp-vault-associate-exam-prep/057-c8e2fd15-57a4-4cc5-b5f8-853fa60e3df1.json` | "" | yes |
| 58 | Using mock tests well: review, gap list and retake | `github-actions-gh-200-exam-prep/070-45f9eec6-15cb-4b5c-811c-5abb135f35c0.json` | "" | yes |
| 59 | Exam day: online proctoring checklist and time management | `github-actions-gh-200-exam-prep/071-ed5e04f5-0d0a-4a1f-868f-c00ee13e42c7.json` | "" | yes |
| 60 | After you pass: badge, LinkedIn, resume and renewals | `github-actions-gh-200-exam-prep/072-a84a4e5b-18db-4b04-bacf-b97e7b924c3a.json` | "" | yes |

## Published (23 Dec)

- **Price by size:** 60 lessons → **₹149**.
- **Dry run** (run 51321763848): price 0.00 → 149 INR; COMING_SOON → PUBLISHED; one launch announcement (waitlist
  email and push).
- **`--apply`** (run 51322667511): "saved; 1 launch announcement(s) sent".
- **Live** at https://webmagicinformatica.com/courses/hashicorp-vault-associate-exam-prep: ₹149, "Log in to enroll",
  11 sections · 60 lessons · 20 labs · 11 quizzes, and the "Practice for Vault Associate (003)" card. Free previews:
  "The Vault Associate (003) exam: nine objectives in one hour" and "Lab: Start a Vault dev server in Docker and talk
  to it three ways".

## Live check (Playwright, Chromium, logged out)

| Page | Desktop 1440×900 | iPhone 13 |
|---|---|---|
| Course page: ₹149, "Log in to enroll", no "Coming soon" | 1440/1440, 0 errors | 390/390, 0 errors |
| Free-preview lesson: video player loads (4:35, chapters), notes | 1440/1440, 0 errors | 390/390, 0 errors |
| Free-preview lab: goal, where and cost, steps | 1440/1440, 0 errors | 390/390, 0 errors |
| A locked lesson | redirects to the login page, 0 errors | same |

- **No horizontal scroll** (scrollWidth equals clientWidth) and **no console errors** on all eight pages. The
  lesson's `<video>` reached `readyState` 4 with a duration of 275.6 s.
- **Not checked:** locked lessons and labs from inside, because there is no learner test login.

Screenshots: `cb10/cb10-live-{course,lesson,lab,locked}-{desktop,iphone13}.png`.

![Course page, iPhone 13](cb10/cb10-live-course-iphone13.png)
![Free-preview lesson, desktop](cb10/cb10-live-lesson-desktop.png)
![Free-preview lab, iPhone 13](cb10/cb10-live-lab-iphone13.png)

## Open notes

- **YouTube titles:** the renderer's YouTube title for the 51 jobs ends "| HashiCorp Vault Associate Exam Prep"
  (this course). YouTube upload is off.
- **Version drift:** the exam tests Vault 1.19 while learners will install 2.x; the labs were run on both, and the
  lessons name both where the UI differs.
