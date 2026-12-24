# Course quality audit: 24 Dec 2026 (read-only)

**Scope:** all 58 published courses and the 6 Coming-soon course pages on webmagicinformatica.com, plus the course
catalog, 15 learning paths, 39 certification pages and 33 mock-test packs. **Nothing was changed.** The owner asked
for this audit after finding old courses still playing YouTube videos.

**How it was checked**

- Public API (logged out): every course's sections, lessons, labs, quizzes, price, cover, badges and text; every
  learning path, certification page and mock pack; the "Practice for <exam>" card each course shows.
- Read-only admin scripts through "Run a course setup script" (no `--apply`): `course_learner_records` for all 63
  courses (lessons with video, by provider) and `find_text` for `youtube.com`, `youtu.be`, `dabeer.ai`,
  `subscribe`, `AZ-204`, `AZ-500`, `AZ-400` and `Azure Developer Associate`.
- Playwright at desktop 1440 × 900 and iPhone 13, logged out: 345 URLs on each viewport (690 page loads). For each
  course that is the course page, the lesson-1 preview, the lab-1 preview, the quiz preview and one paid lesson,
  which should go to the login page. Also the catalog, learning-path, certification and mock-test pages, and 9
  old or guessed slugs. Checked for horizontal scroll, console errors, 4xx/5xx responses, broken images, YouTube
  iframes and wording.
- Three reviewers on separate agents read every course's description, highlights, outcomes, section, lesson and
  lab titles for wording, retired names, wrong counts and ordering. Their findings were spot-checked against the
  data before going in here.

**Limits:** logged out, only lesson 1 and lab 1 can be watched. Paid lessons are covered by the provider counts
from `course_learner_records`. Lab videos have no such count. `find_text` stops at 50 rows per column, so the lab
YouTube numbers below are a minimum.

## Results at a glance

| | Count |
|---|---:|
| Courses checked | 58 published + 6 Coming soon |
| Courses with no issues | 9 |
| Courses whose worst issue is critical / major / minor | 11 / 34 / 4 |
| Issues: **critical** | **7** |
| Issues: **major** | **13** |
| Issues: **minor** | **15** (groups, see the list) |

Good news, checked on both viewports:

- No horizontal scroll on any of the 345 pages.
- No console errors and no 4xx/5xx responses, except one missing chapters file (m1).
- No broken images, and every course has a cover.
- Lesson 1 and lab 1 are free previews in every published course and open logged out.
- Every paid lesson goes to the login page.
- Every course outside the 5 known old courses (and one shared lesson, C2) plays from our own player.
- No 0:00 durations, no empty sections in new courses, no draft courses in the catalog, no "dabeer.ai" in stored
  content.
- All 33 mock-test pages, 15 learning-path pages and 39 certification pages load.
- The sitemap lists exactly the 58 published courses.

## Per-course summary

Prices are checked against the rule: ₹99 small, ₹129 medium (about 35–50 lessons), ₹149 large (more than 50) or
exam prep. Prompting for Professionals is ₹59 by owner decision (CB1-11), so that is not an issue.

| Course | Price | Lessons / labs / quizzes | Hours | Worst | Issues (IDs below) |
|---|---:|---|---:|---|---|
| [Prompting for Professionals](https://webmagicinformatica.com/courses/ai-at-work-prompting-for-professionals) | ₹59 | 12 / 4 / 3 | 0.8 | Critical | C1; preview links to a personal GitHub handle; 5 lesson + 2 lab previews |
| [AI Automation With n8n (No Code)](https://webmagicinformatica.com/courses/ai-automation-with-n8n) | ₹129 | 47 / 22 / 10 | 11.2 | OK | OK |
| [AI Builder: From AI Demo to Real Product](https://webmagicinformatica.com/courses/ai-builder) | ₹99 | 60 / 46 / 11 | 14.0 | Critical | C1, C3; M5 price ₹99 (60 lessons); M6 "89 lessons and labs" (106) |
| [AI Coding Assistants for Engineers](https://webmagicinformatica.com/courses/ai-coding-assistants-for-engineers) | ₹129 | 35 / 11 / 9 | 7.6 | OK | OK |
| [AI for Beginners](https://webmagicinformatica.com/courses/ai-for-beginners) | ₹75 | 38 / 17 / 9 | 3.1 | Critical | C1, C3; M5 price ₹75 |
| [AWS Certified AI Practitioner (AIF-C01) Exam Prep](https://webmagicinformatica.com/courses/aws-certified-ai-practitioner-exam-prep) | ₹149 | 75 / 16 / 13 | 12.8 | OK | OK |
| [AWS Certified Cloud Practitioner (CLF-C02) Exam Prep](https://webmagicinformatica.com/courses/aws-certified-cloud-practitioner) | ₹149 | 79 / 13 / 16 | 14.6 | Major | M1 (lesson 1 and description disagree); AppStream 2.0 name |
| [AWS Certified Developer – Associate (DVA-C03) Exam Prep](https://webmagicinformatica.com/courses/aws-certified-developer-associate) | ₹149 | 71 / 12 / 13 | 14.1 | Major | M1; M2 |
| [AWS Certified Security – Specialty (SCS-C03) Exam Prep](https://webmagicinformatica.com/courses/aws-certified-security-specialty-exam-prep) | ₹149 | 86 / 22 / 14 | 17.3 | Major | M2; M7 CodeGuru Security |
| [AWS Certified Solutions Architect – Associate (SAA-C03) Exam Prep](https://webmagicinformatica.com/courses/aws-certified-solutions-architect-associate) | ₹149 | 77 / 13 / 15 | 14.8 | Critical | C6 links the SAP-C03 mock pack; M1; M2 |
| [AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep](https://webmagicinformatica.com/courses/aws-certified-sysops-administrator) | ₹149 | 74 / 17 / 13 | 16.0 | Major | M2 |
| [AWS Certified DevOps Engineer – Professional (DOP-C02) Exam Prep](https://webmagicinformatica.com/courses/aws-devops-engineer-professional-exam-prep) | ₹149 | 95 / 15 / 18 | 20.0 | Major | M1; M2 |
| [AWS Foundation](https://webmagicinformatica.com/courses/aws-foundation) | ₹75 | 39 / 18 / 2 | 3.9 | Critical | C1, C3; M5 price ₹75; M10 quizzes in 2 of 14 sections; empty "Capstone project" section |
| [AWS Certified Generative AI Developer - Professional (AIP-C01) Exam Prep](https://webmagicinformatica.com/courses/aws-generative-ai-developer-professional-exam-prep) | ₹149 | 87 / 15 / 16 | 15.5 | Major | M1 (lesson 1) |
| [AWS Certified Solutions Architect – Professional (SAP-C03) Exam Prep](https://webmagicinformatica.com/courses/aws-solutions-architect-professional-exam-prep) | ₹149 | 103 / 12 / 15 | 17.5 | Major | M1; M2; M11 empty highlights and audience |
| [Microsoft Azure AI Apps and Agents Developer (AI-103) Exam Prep](https://webmagicinformatica.com/courses/azure-ai-apps-and-agents-developer-ai-103-exam-prep) | ₹149 | 87 / 17 / 13 | 18.5 | Major | M1 |
| [Azure AI Fundamentals (AI-901) Exam Prep](https://webmagicinformatica.com/courses/azure-ai-fundamentals-ai-901-exam-prep) | ₹149 | 57 / 13 / 11 | 11.3 | Major | M1; M2 |
| [Azure Foundation](https://webmagicinformatica.com/courses/azure-foundation) | ₹129 | 42 / 42 / 15 | 16.2 | Major | Lab 1 chapters file missing; M7 Azure Cache for Redis (verify); "practice tests in Premium" highlight |
| [Certified Argo Project Associate (CAPA) Exam Prep](https://webmagicinformatica.com/courses/capa-argo-exam-prep) | ₹149 | 54 / 17 / 11 | 11.5 | Major | M1 (lesson 1); M2; "free labs" wording |
| [CKA: Certified Kubernetes Administrator Exam Prep](https://webmagicinformatica.com/courses/cka-exam-prep) | ₹149 | 75 / 15 / 14 | 18.2 | Major | M2; "every section has a lab" (one has none); ordering |
| [CKAD: Certified Kubernetes Application Developer Exam Prep](https://webmagicinformatica.com/courses/ckad-exam-prep) | ₹149 | 66 / 15 / 15 | 14.5 | Major | M1; M2; borrowed "CKA, LFCS" lesson title; ordering |
| [CKS: Certified Kubernetes Security Specialist Exam Prep](https://webmagicinformatica.com/courses/cks-exam-prep) | ₹149 | 51 / 17 / 11 | 17.7 | Major | M1; M2; borrowed "CKA, LFCS" lesson title |
| [Cloud Computing Fundamentals](https://webmagicinformatica.com/courses/cloud-computing-fundamentals) | ₹129 | 47 / 8 / 12 | 9.7 | Minor | Minor: "...on AWS" lesson in a vendor-neutral course |
| [Cloud and DevOps Interview Prep: Resume, Projects and Interviews](https://webmagicinformatica.com/courses/cloud-devops-interview-prep) | ₹129 | 45 / 18 / 10 | 10.6 | Minor | Minor: no category |
| [Agentic DevOps Engineer Expert (AZ-401) Exam Prep](https://webmagicinformatica.com/courses/designing-and-implementing-microsoft-devops-solutions) | ₹149 | 100 / 15 / 16 | 19.6 | Major | M1; M2; M3 (AZ-400 cert page); ordering x2 |
| [CI/CD with GitHub Actions](https://webmagicinformatica.com/courses/devops-continuous-integration-and-deployment) | ₹129 | 62 / 37 / 12 | 16.2 | Critical | C2; M5 ₹129 (62 lessons); M7 lesson names AZ-400; minor ordering |
| [DevSecOps: Secure the Pipeline](https://webmagicinformatica.com/courses/devsecops-secure-the-pipeline) | ₹149 | 77 / 44 / 12 | 18.7 | Critical | C2; minor AWS-lab wording |
| [Docker: Zero to Pro](https://webmagicinformatica.com/courses/docker-zero-to-pro) | ₹99 | 39 / 24 / 12 | 10.2 | Critical | C1, C3; M5 price ₹99; M6 "12 labs" (17); no lesson notes |
| [Generative AI on AWS: Amazon Bedrock in Practice](https://webmagicinformatica.com/courses/generative-ai-on-aws-bedrock) | ₹129 | 49 / 13 / 10 | 11.4 | Minor | Minor: "every section has labs" |
| [Git and GitHub: Zero to Pro](https://webmagicinformatica.com/courses/git-for-beginners) | ₹129 | 60 / 42 / 12 | 15.9 | Major | M5 ₹129 (60 lessons) |
| [GitHub Actions (GH-200) Exam Prep](https://webmagicinformatica.com/courses/github-actions-gh-200-exam-prep) | ₹129 | 72 / 27 / 11 | 14.6 | Critical | C2; M2; M4 no mock pack; M5 ₹129; M6 "nine labs" (27) |
| [GitHub Administration (GH-100) Exam Prep](https://webmagicinformatica.com/courses/github-administration-gh-100-exam-prep) | ₹149 | 79 / 21 / 15 | 15.0 | Major | M2; no category; shared lesson gh-security.22 video (CB8-10, known) |
| [GitHub Advanced Security (GH-500) Exam Prep](https://webmagicinformatica.com/courses/github-advanced-security-gh-500-exam-prep) | ₹99 | 43 / 20 / 9 | 10.3 | Major | M2; M4; M5 ₹99; M6 "seven labs" (20) |
| [GitHub Copilot (GH-300) Exam Prep](https://webmagicinformatica.com/courses/github-copilot-gh-300-exam-prep) | ₹99 | 59 / 20 / 9 | 10.8 | Major | M2; M4; M5 ₹99; M6 "six labs" (20); M7 Copilot billing (verify) |
| [GitHub Foundations (GH-900) Exam Prep](https://webmagicinformatica.com/courses/github-foundations-gh-900-exam-prep) | ₹99 | 59 / 27 / 11 | 12.6 | Major | M2; M4; M5 ₹99; M6 "nine labs" (27); M7 Projects classic |
| [Google Cloud Associate Cloud Engineer Exam Prep](https://webmagicinformatica.com/courses/google-cloud-associate-cloud-engineer) | ₹149 | 88 / 14 / 17 | 19.1 | Major | M1; M2; near-duplicate IaC lessons |
| [Google Cloud Digital Leader Exam Prep](https://webmagicinformatica.com/courses/google-cloud-digital-leader) | ₹149 | 60 / 10 / 15 | 12.5 | Major | M1; "every section has labs" |
| [Google Cloud Foundation](https://webmagicinformatica.com/courses/google-cloud-foundation) | ₹129 | 47 / 17 / 10 | 13.6 | OK | OK |
| [Google Cloud Generative AI Leader Exam Prep](https://webmagicinformatica.com/courses/google-cloud-generative-ai-leader-exam-prep) | ₹149 | 59 / 10 / 14 | 12.6 | Major | M1; M3 duplicate cert page; product names (verify) |
| [Google Cloud Professional Agentic Architect Exam Prep](https://webmagicinformatica.com/courses/google-cloud-professional-agentic-architect-exam-prep) | ₹149 | 53 / 17 / 10 | 10.9 | Major | M2; borrowed "CKA, LFCS" lesson title |
| [Google Cloud Professional Cloud Architect Exam Prep](https://webmagicinformatica.com/courses/google-cloud-professional-cloud-architect) | ₹149 | 100 / 10 / 15 | 16.1 | Major | M1; M2; "two case studies" title; "reuses its lessons" wording |
| [Google Cloud Professional Cloud DevOps Engineer Exam Prep](https://webmagicinformatica.com/courses/google-cloud-professional-cloud-devops-engineer-exam-prep) | ₹149 | 63 / 18 / 14 | 12.4 | Major | M2 |
| [HashiCorp Vault Associate Exam Prep](https://webmagicinformatica.com/courses/hashicorp-vault-associate-exam-prep) | ₹149 | 60 / 20 / 11 | 11.4 | Major | M1 (lesson 1); M2; "free labs" wording |
| [Python for Cloud, DevOps and AI](https://webmagicinformatica.com/courses/intro-to-python) | ₹129 | 39 / 13 / 10 | 12.5 | OK | OK |
| [KCNA: Kubernetes and Cloud Native Associate Exam Prep](https://webmagicinformatica.com/courses/kcna-exam-prep) | ₹149 | 75 / 8 / 14 | 12.4 | Major | M1; M2; "free labs"; "every section has labs" |
| [Kubernetes: Zero to Pro](https://webmagicinformatica.com/courses/kubernetes-for-beginners) | ₹129 | 45 / 18 / 10 | 14.4 | OK | OK |
| [Linux Foundation Certified System Administrator (LFCS) Exam Prep](https://webmagicinformatica.com/courses/lfcs-exam-prep) | ₹149 | 66 / 25 / 12 | 14.4 | Major | M2; "free" Linux servers wording |
| [Linux: Zero to Pro](https://webmagicinformatica.com/courses/linux-for-beginners) | ₹99 | 38 / 26 / 10 | 11.2 | Major | M5 ₹99 (38 lessons); internal "shared lessons" wording |
| [LLMOps: Running AI in Production](https://webmagicinformatica.com/courses/llmops-running-ai-in-production) | ₹129 | 46 / 13 / 10 | 10.0 | OK | OK |
| [Azure Solutions Architect Expert (AZ-305) Exam Prep](https://webmagicinformatica.com/courses/microsoft-azure-architect-design) | ₹149 | 70 / 9 / 15 | 14.5 | Major | M1; M2 |
| [Azure Fundamentals (AZ-900) Exam Prep](https://webmagicinformatica.com/courses/microsoft-azure-fundamentals) | ₹149 | 53 / 10 / 13 | 10.3 | Major | M1; M2 |
| [Cloud and AI Security Engineer (SC-500) Exam Prep](https://webmagicinformatica.com/courses/microsoft-azure-security-technologies) | ₹149 | 96 / 14 / 20 | 19.2 | Critical | C4 retired badge; M1; near-duplicate lessons |
| [Azure Administrator (AZ-104) Exam Prep](https://webmagicinformatica.com/courses/microsoft-certified-azure-administrator-associate) | ₹149 | 71 / 16 / 18 | 16.8 | Major | M1; M2 |
| [Azure AI Cloud Developer (AI-200) Exam Prep](https://webmagicinformatica.com/courses/microsoft-certified-azure-developer-associate) | ₹149 | 57 / 12 / 15 | 13.5 | Critical | C5 retired badge (Y-46); M1 |
| [Networking for Cloud and DevOps](https://webmagicinformatica.com/courses/networking-for-cloud-and-devops) | ₹129 | 50 / 14 / 13 | 14.4 | OK | OK |
| [Prometheus Certified Associate (PCA) Exam Prep](https://webmagicinformatica.com/courses/prometheus-certified-associate-pca-exam-prep) | ₹149 | 61 / 10 / 12 | 11.0 | Major | M1 (lesson 1); M2; "free labs"; "every section has labs" |
| [Terraform: Zero to Pro](https://webmagicinformatica.com/courses/terraform-for-beginners) | ₹129 | 50 / 16 / 10 | 14.7 | OK | OK |
| [Working With Customers: The Forward Deployed Engineer's Playbook](https://webmagicinformatica.com/courses/working-with-customers-fde-playbook) | ₹129 | 44 / 15 / 10 | 15.0 | Minor | Minor: lesson order in section 4 |

**Coming-soon pages** (public, with a waitlist):

| Page | Price stored | Content | Worst |
|---|---:|---|---|
| [HashiCorp Terraform Associate Exam Prep](https://webmagicinformatica.com/courses/hashicorp-certified-terraform-associate) | ₹5,000 | 45 old 003-outline lessons, no videos | Critical (C7) |
| [Terraform Associate (004) Prep](https://webmagicinformatica.com/courses/terraform-associate-004-prep) | ₹0 | 29 lessons, no videos; not in any path or sitemap but the page is live | Critical (C7) |
| [Ansible: Zero to Pro](https://webmagicinformatica.com/courses/ansible-for-beginners) | ₹250 | 26 text lessons, 0 labs, typos | Major (M8) |
| [GitOps with Argo CD](https://webmagicinformatica.com/courses/gitops-with-argo-cd) | ₹0 | empty | Major (M8) |
| [Observability: Prometheus, Grafana and OpenTelemetry](https://webmagicinformatica.com/courses/observability-prometheus-grafana-opentelemetry) | ₹0 | empty | Major (M8) |
| [Platform Engineering and SRE](https://webmagicinformatica.com/courses/platform-engineering-and-sre) | ₹0 | empty | Major (M8) |

## Issues

Who fixes each one: **Claude** (no owner input needed), **Owner** (a decision or an admin-only step), or both.

### Critical

**C1. 188 lessons in 5 old courses still play YouTube** (known, P8-27 in progress). Confirmed with
`course_learner_records`. Every lesson in these courses has a YouTube video:

| Course | YouTube lessons |
|---|---:|
| AI Builder (`ai-builder`) | 60 |
| AWS Foundation (`aws-foundation`) | 39 |
| Docker: Zero to Pro (`docker-zero-to-pro`) | 39 |
| AI for Beginners (`ai-for-beginners`) | 38 |
| Prompting for Professionals (`ai-at-work-prompting-for-professionals`) | 12 |
| **Total** | **188** |

The free preview of lesson 1 plays in a youtube.com iframe on all five, desktop and phone. A logged-out visitor
sees the old **dabeer.ai** branding, a **"FREE COURSE"** banner and **"Watch on YouTube"** inside a paid course.
Example: [Docker lesson 1](https://webmagicinformatica.com/courses/docker-zero-to-pro/lessons/eb16c5b3-fbaf-4873-99b5-27496b5dbacb)
(screenshot `screenshots/course-audit-2026-12-24/docker-lesson1-youtube-desktop.jpg`). These lessons also have no
written notes; the Overview tab says only "Watch the video above."
*Fix:* finish P8-27. Until then, consider switching off the lesson-1 preview on these five courses so new
visitors don't see the YouTube player (Owner decision). **Claude** (P8-27).

**C2. A shared lesson plays YouTube in 3 newer courses** (new, not part of the 188). The lesson "Docker in CI
with GitHub Actions: Build, Test, Scan, Push to GHCR + Caching" is one lesson linked from three courses:
- GitHub Actions (GH-200), section "Domain 5: Optimize and ship"
- DevSecOps: Secure the Pipeline, section "Container image security"
- CI/CD with GitHub Actions, section "Real pipelines: containers, IaC and releases"

On each it plays from YouTube. `course_learner_records` reports `YOUTUBE: 1` for each of the three.
*Fix:* add it to P8-27, or re-render it from its wm-content source and attach the new video. **Claude.**

**C3. Lab videos still on YouTube** (partly known, P8-40/P8-41). `find_text` found at least 50 labs with a
youtube.com video; it stops counting at 50, so there are likely more:

| Where | Labs found |
|---|---:|
| AI Builder | 18 |
| Docker: Zero to Pro | 6 |
| AI for Beginners | 3 |
| Not attached to any published course | 23 |

The lab-1 preview plays in a youtube.com iframe on AI Builder, AI for Beginners and
[AWS Foundation](https://webmagicinformatica.com/courses/aws-foundation)
(screenshot `aws-foundation-lab1-youtube-phone.jpg`), so AWS Foundation's labs are on YouTube too but fell beyond
the 50-row cap.
*Fix:* P8-31's inventory should count lab videos per course; add a lab line to `course_learner_records`. Then
P8-40 (clear the YouTube lab videos) and P8-41 (record them again). **Claude.**

**C4. The SC-500 course shows a retired certification badge** (new).
[Cloud and AI Security Engineer (SC-500)](https://webmagicinformatica.com/courses/microsoft-azure-security-technologies)
shows "Prepares you for: Microsoft Certified: Azure Security Engineer Associate". That is the AZ-500
certification, which retired on 31 Aug 2026. The page's own title and text say it was replaced. Same cause as
Y-46: the badge is a Tool of kind *cert*, which the content import doesn't manage.
*Fix:* rename the Tool to "Microsoft Certified: Cloud and AI Security Engineer Associate" or remove it.
**Owner** (Admin → Tools), or Claude with a small admin script.

**C5. The AI-200 course shows the retired AZ-204 badge** (known, Y-46).
[Azure AI Cloud Developer (AI-200)](https://webmagicinformatica.com/courses/microsoft-certified-azure-developer-associate)
shows "Microsoft Certified Azure Developer Associate". *Fix:* as Y-46. **Owner.**

**C6. The SAA-C03 course offers the wrong mock test** (new).
[AWS Solutions Architect – Associate (SAA-C03)](https://webmagicinformatica.com/courses/aws-certified-solutions-architect-associate)
shows a "Practice for SAP-C03" card, which is the **Professional** pack. The course is a step in both the SAA and
the SAP certification tracks, and `/api/mock-tests/for-course` (`mock_readiness.py`) takes the first track by
`CertificationCourse.order`. The same logic sends non-exam courses to related packs. For example, CI/CD with
GitHub Actions offers the AI-200 pack and Kubernetes: Zero to Pro offers CKS. That is defensible but odd.
*Fix:* prefer the certification whose pack matches the course's own exam. For example, prefer the track where the
course is the last step, or pick the course's cert badge first. **Claude** (code, small).

**C7. Two Terraform Associate Coming-soon pages, one priced ₹5,000 with a retired outline** (new).
- [`hashicorp-certified-terraform-associate`](https://webmagicinformatica.com/courses/hashicorp-certified-terraform-associate)
  is listed on the Terraform Associate certification page. It is stored at **₹5,000** and follows the retired 003
  outline (taint, "Terraform Cloud", "OSS and TFE Workspaces"). Its highlights promise "Instructor-led training"
  (live classes are off) and "Hands-on labs" (it has none).
- [`terraform-associate-004-prep`](https://webmagicinformatica.com/courses/terraform-associate-004-prep) is a
  second Coming-soon page at ₹0 with 29 lessons. It isn't linked from any path or the sitemap, but it is live.
- Meanwhile Terraform: Zero to Pro says it covers all of 004, and a Terraform Associate (004) mock pack is live.

*Fix:* decide the plan for curriculum row 46 (rebuild for 004, or point the cert page at Terraform: Zero to Pro
plus the mock pack). Until then, hide or retire both Coming-soon pages, or at least set a sane price and remove
the instructor-led and labs claims. **Owner decision, then Claude.**

### Major

**M1. "Two full practice exams" are promised as part of the course, but they are sold separately.** Mock packs
are ₹199 each or come with Premium. `pack_access()` in `mock_tests.py` gives nothing for buying a course. Yet 25
exam-prep courses say the course includes the exams, in the description, highlights, SEO description or the
lesson-1 preview:

- AWS: CLF-C02, SAA-C03, DVA-C03, SOA-C03 (lesson 1), DOP-C02, SAP-C03, AIP-C01 (lesson 1)
- Azure: AZ-900, AZ-104, AZ-305, AI-200, SC-500, AI-103, AI-901, AZ-401
- Google Cloud: ACE, Professional Cloud Architect, Cloud Digital Leader, Generative AI Leader
- Kubernetes: KCNA, CKAD, CKS
- Others: CAPA, Vault, PCA (lesson 1 only for all three)

CLF-C02 even contradicts itself: the description says "available as a mock-test pack" while lesson 1 says "the
course includes two full practice exams". A buyer who expects the exams is likely to ask for a refund.
*Fix:* either reword to "practice exams available as a separate pack (included in Premium)" in wm-content and
re-render the lesson-1 videos that say it (**Claude**), or give the matching pack with each exam-prep course
(**Owner decision**: pricing).

**M2. 28 of the 36 exam-prep courses show no "Prepares you for" badge.** The 8 that have one are AIF-C01, CLF-C02,
AIP-C01, AI-103, CDL, Gen AI Leader, and SC-500/AI-200 (whose badges are wrong, C4/C5). The ones without include:
- all four AWS associate courses, SCS, DOP and SAP
- AZ-900, AZ-104, AZ-305, AZ-401 and AI-901
- KCNA, CKA, CKAD and CKS
- all five GitHub exam preps
- ACE, PCA (Google), Agentic Architect and Cloud DevOps
- LFCS, Prometheus PCA, CAPA and Vault

*Fix:* add the badge everywhere or remove it everywhere. Badges are admin-managed Tools, not imported. An admin
script that sets a course's cert Tool would let Claude do it in one run. **Owner decision** (badge or no badge),
then **Claude**.

**M3. Duplicate and retired certification pages.** Six exams have two certification pages each:

| Exam | Pages |
|---|---|
| SC-500 | `cloud-and-ai-security-engineer-sc-500`, `azure-security-engineer-sc-500` |
| AZ-401 | `azure-devops-engineer-az-401`, plus `azure-devops-engineer-az-400`, titled **"Azure DevOps Engineer Expert (AZ-400)"**; it still gets visits and lists the AZ-401 and CI/CD courses |
| AZ-305 | `azure-solutions-architect-expert-az-305`, `azure-solutions-architect-az-305` |
| AI-103 | `azure-ai-apps-and-agents-developer-ai-103`, `azure-ai-apps-and-agents-developer` |
| Gen AI Leader | `google-cloud-certified-generative-ai-leader`, `google-cloud-generative-ai-leader` |
| DVA-C03 | `aws-certified-developer-associate`, `aws-developer-associate` |

In each pair, one page holds the mock pack and the other the learning steps.
*Fix:* merge each pair into the page that has the mock pack, redirect the other slug, and retitle or redirect the
AZ-400 page to AZ-401. **Claude** (admin script or data fix; needs a redirect).

**M4. The four GitHub exam preps have no mock-test pack**: GH-900, GH-200, GH-300 and GH-500. Every other
exam-prep course has one, including GH-100. *Fix:* build packs (Claude, written in-session as for the others), or
accept and drop any "practice exam" wording. **Owner decision** on priority.

**M5. Prices that don't follow the size rule.**

| Course | Lessons | Price | Rule says |
|---|---:|---:|---:|
| GitHub Advanced Security (GH-500) | 43 | ₹99 | ₹149 (exam prep) |
| GitHub Copilot (GH-300) | 59 | ₹99 | ₹149 |
| GitHub Foundations (GH-900) | 59 | ₹99 | ₹149 |
| GitHub Actions (GH-200) | 72 | ₹129 | ₹149 |
| Git and GitHub: Zero to Pro | 60 | ₹129 | ₹149 |
| CI/CD with GitHub Actions | 62 | ₹129 | ₹149 |
| AI Builder | 60 | ₹99 | ₹149 |
| Docker: Zero to Pro | 39 | ₹99 | ₹129 |
| Linux: Zero to Pro | 38 | ₹99 | ₹129 |
| AI for Beginners | 38 | ₹75 | ₹129 |
| AWS Foundation | 39 | ₹75 | ₹129 |

The old courses may be deliberately cheap until they are off YouTube.
*Fix:* `set_course_price_and_publish` once decided. **Owner decision.**

**M6. Wrong counts in course text.**
- AI Builder: the description says "about 89 detailed lessons and labs"; it has 60 lessons and 46 labs.
- Docker: Zero to Pro: highlights and SEO say "12 labs"; there are 17 labs plus 6 warm-ups and a capstone.
- GH-200: highlights say "nine guided labs"; there are 27.
- GH-500: "seven"; there are 20.
- GH-300: "six"; there are 20.
- GH-900: "nine"; there are 27.

*Fix:* correct the numbers in wm-content. **Claude.**

**M7. Retired or changed names in lessons.**
- CI/CD with GitHub Actions, last lesson: "What next: the GH-200 exam, **AZ-400**, and DevSecOps". AZ-400 is
  replaced by AZ-401. The title, notes and video all need the change.
- AWS Security Specialty, section "Compute security": the lesson presents **Amazon CodeGuru Security** as current.
  Our own DOP-C02 course says it was discontinued in Nov 2025.
- GitHub Foundations: lesson "Project workflows, insights and **Projects classic**". Projects classic is retired.
- To verify against current docs before changing:
  - GH-300 "Models, premium requests and multipliers" (Copilot billing changed in 2026)
  - Azure Foundation "Caching with Azure Cache for Redis" (Azure Managed Redis is the successor)
  - CDL "GKE Enterprise" (now part of GKE)
  - Gen AI Leader "Customer Engagement Suite"

*Fix:* wm-content edits plus re-renders of the affected lessons. **Claude.**

**M8. Coming-soon pages that look broken or free.**
- GitOps with Argo CD, Observability, and Platform Engineering and SRE are empty shells: no sections, lessons,
  highlights or audience, a one-line description, and a stored price of ₹0.
- Ansible: Zero to Pro is stored at ₹250. It has 26 text-only lessons (about 1.4 h), 0 labs (yet "Hands-on from
  setup to roles"), some lessons with no duration, and typos: "Ansibles Roles Overview", "Load Balancer with
  Dynamic Configuring", "Congregating Ansible Playbook".
- None of the six Coming-soon pages has an SEO title or description.
- FP-00 asked for a lesson-1 preview on Coming-soon courses; none has one, because none has videos yet.

*Fix:* fill in the basics (description, outcomes, the planned price ₹129/₹149) or move them back to Draft and off
the learning paths. **Owner decision** (keep them public or not), then **Claude**.

**M9. A broken link to an old Docker slug.** `/practice/docker-first-container` permanently redirects to
`/courses/docker-for-beginners`, which no longer exists, so visitors land on "Page not found". The sample data for
the admin "send test email" button uses the same slug. *Fix:* point both at `/courses/docker-zero-to-pro`.
**Claude** (code).

**M10. AWS Foundation: quizzes in only 2 of its 14 sections, and an empty "Capstone project" section** (two labs,
no lessons or quiz). Every other course has a quiz per section. *Fix:* add quizzes when P8-27 re-imports the
course. **Claude.**

**M11. SAP-C03 course: empty highlights and empty "Who this is for"**, unlike every sibling course.
*Fix:* fill both in wm-content. **Claude.**

**M12. Unknown course URLs return HTTP 200, not 404.** For example `/courses/docker-for-beginners` shows "Page not
found" with status 200. *Update (follow-up, 24 Dec):* this is by design. `courses/loading.tsx` streams the page, so
the status is sent before the course lookup, and Next adds `<meta name="robots" content="noindex">` to these pages.
Top-level unknown URLs return a real 404. **Not changed:** keeping the loading skeleton is worth more than the status
code.

**M13. Old-course lessons have no written notes.** On the five YouTube courses the lesson Overview reads only
"Watch the video above." (seen on the previews). Newer courses have full notes. *Fix:* P8-27 re-imports from the
source, which includes notes. **Claude.**

### Minor

- **m1.** Azure Foundation lab 1 (free preview): the English `chapters.vtt` is missing from Blob (404), so the
  chapters menu is empty and the console logs an error. The video and captions play. *Update (follow-up, 24 Dec):*
  by design. Chapters are optional (`playable_chapters_url`), and the player hides them on a 404. The Azure lab
  videos come from the VM recording pipeline (P9-31), which makes no chapters file. No change; that pipeline is
  off limits.
- **m2.** "Free labs" or "free Linux servers" wording on paid courses: Vault, KCNA, PCA, LFCS, CAPA, Linux. It means
  "no cloud costs" but can read as a free offer. Reword to "labs at no extra cost". *Claude.*
- **m3.** Text says every section has a lab, but some don't: CKA, KCNA, PCA, SC-500, CDL, Gen AI Leader, Bedrock.
  Say "most sections". *Claude.*
- **m4.** Labs placed before the lesson that teaches them:
  - CKA: NetworkPolicy lab before the fundamentals lesson
  - CKAD: the same
  - AZ-401: KQL lab before the KQL lesson, and log-review lab before its lesson
  - CI/CD: starter-workflow lab before its lesson
  - FDE Playbook: "MCP in one picture" after the lesson that uses MCP

  *Claude.*
- **m5.** A borrowed lesson title, "Hands-on (performance-based) exams: CKA, LFCS and lab tasks", appears in CKAD,
  CKS and Google Cloud Agentic Architect. Retitle per course. *Claude.*
- **m6.** Near-duplicate lessons: SC-500 (authentication methods; private endpoints, three lessons) and ACE (two
  "Infrastructure as code on Google Cloud" lessons). *Claude.*
- **m7.** Internal wording shown to buyers:
  - Linux: "The shared lessons lead on to LFCS…"
  - Google Cloud PCA prerequisites: "the course reuses its lessons where needed"
  - AI Builder: "New lessons are added as they are released"

  *Claude.*
- **m8.** Prompting for Professionals preview notes link to a personal GitHub handle. Move the sample repository
  to the WebMagic organisation. *Owner* (repo move), then *Claude*.
- **m9.** Old courses have extra free previews beyond lesson 1 and lab 1 (FP-00):
  - Prompting: 5 lessons and 2 labs
  - AI Builder: 3 lessons
  - AWS Foundation: 3 lessons and 2 labs
  - AI for Beginners: 2 lessons

  All of these previews currently play YouTube. Trim with `set_free_previews` when P8-27 lands. *Claude.*
- **m10.** Azure Foundation highlight: "practice tests in Premium". Fine while Premium is sold, but it's the only
  course that sells Premium in its highlights. *Owner* (keep or drop).
- **m11.** Small naming:
  - Google Cloud PCA lesson 1 "two case studies" (the exam uses two of four)
  - CLF-C02 "AppStream 2.0" (now WorkSpaces Applications)
  - Cloud Computing Fundamentals lesson "…on AWS" in a vendor-neutral course
  - CKA lab 1 title mixes Multipass VMs and kind

  *Claude.*
- **m12.** No category set on Cloud and DevOps Interview Prep and GitHub Administration (GH-100); they don't
  appear under a category filter. *Claude.*
- **m13.** Slugs keep retired names: `aws-certified-sysops-administrator`, `microsoft-azure-security-technologies`,
  `microsoft-certified-azure-developer-associate`. Leave them as they are: changing a slug costs search ranking.
  Note only.
- **m14.** A lesson not attached to any course has a placeholder YouTube video (a well-known non-course video id),
  and 23 YouTube labs are unattached (C3). Nobody can reach them, but they should be cleaned up with P10-31.
  *Claude.*
- **m15.** The Prompting course's title ("Prompting for Professionals") differs from its slug and SEO name ("AI at
  Work"). Fine if deliberate. *Owner.*

## Mock tests

There are 33 packs and every page loads (desktop and phone). Every exam-prep course links to a pack, with these
exceptions:
- GH-900, GH-200, GH-300 and GH-500 have no pack (M4).
- SAA-C03 links the wrong pack (C6).
- The Terraform Associate (004) pack is live while its course is only Coming soon (C7).

## Duplicates and old slugs

- **Courses:** two Terraform Associate Coming-soon pages (C7). No other two published courses target the same exam.
- **Certification pages:** six duplicate pairs, including a retired AZ-400 page (M3).
- **Old slugs that redirect correctly:** `aws-cloud-practitioner-clf-c02-prep` → CLF-C02,
  `azure-fundamentals-az-900-prep` → AZ-900, `kubernetes-essentials-cka-ckad` → CKA.
- **Old slug still linked but not found:** `docker-for-beginners` (M9).

## Who needs to act

- **Owner decisions:**
  - C4/C5 (or approve an admin script)
  - C7 (Terraform plan)
  - M1 (reword, or include the packs)
  - M2 (badges everywhere or nowhere)
  - M4 (GitHub packs priority)
  - M5 (prices)
  - M8 (Coming-soon pages)
  - m8, m10, m15
  - Whether to hide the YouTube previews until P8-27 is done (C1)
- **Claude, no decision needed:**
  - C1–C3 (P8-27, P8-31, P8-40/41)
  - C6
  - M3, M6, M7, M9–M13
  - most minor items

Screenshots of problems only: `docs/testing/screenshots/course-audit-2026-12-24/`.

## Follow-up (24 Dec, same day)

The parent asked for every fix that needs no owner decision:

- **C2, C3** (the shared YouTube lesson and the YouTube lab count) were handed to the P8-27 session.
- **AUD-04 (C6), AUD-06 (M3), AUD-08 (M9):** wm-lms PR #440. It covers the mock-pack picker, the
  `merge_certification` script with redirects for the six duplicate certification pages, and the Docker redirect.
  The PR was sent to the parent for merge; it lists the six script runs to do after the deploy.
- **AUD-07** (M6 for the GitHub preps, M11, m2, m3, m4 except FDE, m7): wm-content PR #102.
  - The SAP-C03 page's empty audience was a key typo (`who_for`).
  - The FDE lesson swap was dropped: lesson 17's video leads straight into the lesson that follows it.
  - Merging it needs approval, because a wm-content merge imports to the live site; it was handed to the parent.
- **Not done, needing a lesson rewrite and a re-render:** the lesson-title items in M7 (AZ-400, CodeGuru Security,
  Projects classic) and m5, m6 and m11.
- **Not done, waiting on P8-27:** M6 for AI Builder and Docker, M10 and M13. Those old courses aren't in wm-content
  yet.
- **M12 and m1:** by design (see above).
