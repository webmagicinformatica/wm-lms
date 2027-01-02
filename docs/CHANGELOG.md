# Changelog

What changed on webmagicinformatica.com, newest first. Each entry links its PR.


## 2 Jan 2027 (buy a whole career path once, CP-01..06, #568, #570)

- A career path can be bought in one payment, and its courses are yours for good, including coming-soon ones when they
  open. What you already paid for its courses comes off the price. All nine career tracks: ₹499, ₹799 or ₹1,299.
- Learners are emailed when a coming-soon course they already own opens.
- Admin: a **Price** tab on career paths, career path revenue, **Undo…** on course and path orders after a refund, and
  a note on orders whose payment doesn't add up.

## 2 Jan 2027 (Docker: Zero to Pro lab videos, LV-17..LV-19)

- All 17 labs in Docker: Zero to Pro now have a narrated walkthrough video with captions (wm-content #190,
  wm-course-renderer #145, #146): the big picture, each step with real output, the result running, then clean-up.
- Fixes in three lab guides, found by running them. The main one: the capstone's web health check failed with
  `localhost`, so the last deploy step could not finish; it now uses `127.0.0.1`.

## 1 Jan 2027 (one search article a day, SEO-28)

- Six new guides start appearing on the blog, one a day at 9:00 India time from 1 January: DevOps roadmap 2027,
  DevOps course syllabus (both on day one), AWS certification path, CKA exam questions (12 practice tasks
  with solutions), AZ-104 30-day study plan, Terraform Associate 004. Exam facts are checked against the
  official exam pages; each guide links its topic's main course and free practice test.
- After those, a new article is written and published every day from a list of 29 more topics.
- Wide tables and code in blog posts now scroll inside the article on phones instead of widening the page.

## 31 Dec 2026 (Contact form CAPTCHA, CF-01..03)

- The Contact us form now has a CAPTCHA (Cloudflare Turnstile): most people see just a tick, and messages without
  a passed check aren't accepted. It switches on once its keys are added.
- A hidden trap field catches bots straight away: they see "thanks", but nothing is saved or emailed.

## 31 Dec 2026 (Lab videos: lab jobs, replacing a lab's video, LV-02..LV-15)

- The video pipeline can now make lab walkthrough videos as well as lesson videos (the renderer's daily run,
  `kind: "lab"` jobs). Lab videos never go to YouTube and never name a course.
- An admin can let the pipeline replace a lab's own video after the 3-day window (`rerender_video_labs`), so labs
  can be re-recorded when their guide changes. The first ones are the Azure Foundation ShopKart capstone labs,
  re-recorded on a real deployment.

## 30 Dec 2026 (Website traffic: people and bots, TR-01..05)

- New admin page **Overview → Website traffic**: visitors and page views per day, top pages, landing pages and
  where visitors came from, with a **People / Bots / All** filter. Bots are kept and labelled instead of being
  thrown away: named bots (Googlebot and others, or automated browsers) and likely bots (one look at the login
  page and nothing else).
- The dashboard's Visitors tile and the morning report now count people, with the number of bots beside them.
  Before this, bots posing as browsers made 29 Dec look like a record day.
- Search engines are told not to crawl the login and sign-up pages, which crawlers were loading thousands of times a day.

## 26 Dec 2026 (Ansible: Zero to Pro launched, CB47)

- **Ansible: Zero to Pro is live at ₹129.** It has 44 short animated lessons on ansible-core 2.22 and Ansible 15:
  inventory and ad hoc commands, playbooks, variables, facts and templates, handlers and error handling, roles and
  collections, Vault, dynamic inventory and zero-downtime rolling updates, execution environments with
  ansible-navigator and ansible-builder, ansible-lint, Molecule and CI, AWX and Ansible Automation Platform, and
  Event-Driven Ansible. 21 written labs grow one project in a GitHub Codespace that manages a fleet of Ubuntu and
  Rocky Linux containers, ending with a full rebuild in one command. There is a quiz after every section. The 26 old
  placeholder lessons were replaced; the 30 enrolled learners keep access. Test report: `docs/testing/cb47-ansible.md`
  (wm-content #160, renderer #139, wm-lms #519).

## 25 Dec 2026 (Terraform Associate (004) Exam Prep, CB46)

- **HashiCorp Terraform Associate (004) Exam Prep is live at ₹149.** 59 short video lessons in 12 sections, one per
  exam objective plus a start and a final review: Terraform 1.12 and HCP Terraform, what changed from 003, the CLI
  commands and flags, the common traps and a last-week plan. 16 written labs run in your own GitHub Codespace with
  Terraform 1.12 and Docker (no cloud account), two more use the free HCP Terraform plan, and every section ends with a
  quiz. The older "Terraform Associate 004 prep" page now leads here, and its learner keeps access.
- **Terraform Associate practice exams refreshed:** two 57-question exams weighted by the 004 objectives, with the new
  004 topics (ephemeral values and write-only arguments, Vault, custom conditions, HCP Terraform projects, health
  assessments). Test report: `docs/testing/cb46-terraform-associate.md` (wm-content #155, renderer #136, wm-lms #515).

## 25 Dec 2026 (25 free practice questions on every practice-test page, SEO-27)

- Every practice-test page (for example the CKA or AZ-104 one) shows **up to 25 free questions with answers and
  explanations**, no sign-up needed, instead of 5. They're the questions that were already free on the topic
  pages, now also on the main page Google shows for "<exam> practice test"; the full exams are unchanged.
- The page's Google title names the year and the count, for example "CKA Practice Test 2027: 25 Free Questions"
  (long exam names keep just "<exam> Practice Test 2027" so the title isn't cut off).
- The CI/CD with GitHub Actions course's Google title is now "CI/CD Course with GitHub Actions" (wm-content #161),
  so searches for the GH-200 exam go to the GH-200 course.



## 25 Dec 2026 (Payment webhook on, PAY-05)

- Razorpay now tells the site directly when a payment succeeds or fails, so an order completes even if the buyer
  closes the page or loses signal mid-payment. The webhook's secret was a placeholder and has been replaced.

## 25 Dec 2026 (Checkout survives site updates, PAY-04, PR #415)

- A course page left open while the site is updated can still start a payment: the buy and payment-check buttons
  keep working across updates, instead of showing "Something went wrong" until the page is reloaded.

## 25 Dec 2026 (search words people use, SEO-26, PR #523)

- Course pages call the lesson list the **Course syllabus**, and the price is labelled a **course fee**: both are
  how people in India search ("devops course syllabus", "aws course fees").
- Certification pages show the exam fee **in rupees too**, for example "USD 150 (about ₹14,000)", for searches like
  "cka exam cost in india".
- The DevOps learning path has a description and two new questions: its syllabus and whether it is a roadmap.
- A competitor review for 20 searches is in `docs/seo/2026-12-25-competitor-analysis.md`.

## 25 Dec 2026 (GitOps with Argo CD, CB48)

- **GitOps with Argo CD is live (₹149).** 52 short animated lessons on Argo CD 3.6: the Application resource,
  sync policies, waves and hooks, Helm, Kustomize and OCI sources, repository layouts and promotion by pull request,
  CI with Argo CD Image Updater, app of apps and ApplicationSets, Sealed Secrets and External Secrets Operator,
  projects, SSO and RBAC, many clusters, progressive delivery with Argo Rollouts, and day-2 operations. It has 24
  written labs on a kind cluster in a GitHub Codespace and a quiz after every section. Test report:
  `docs/testing/cb48-argocd.md` (wm-content #154 and #158, renderer #138).

## 25 Dec 2026 (Observability course launched, CB49)

- **New course: Observability: Prometheus, Grafana and OpenTelemetry (₹149).**
  - **What it is:** 16 sections and 58 short animated lessons (4 hr 27 min), updated to December 2026, with 24
    written hands-on labs and a quiz after every section.
  - **What learners do:** instrument a small two-service shop with OpenTelemetry, then store and explore its
    metrics, logs, traces and profiles. The tools are Prometheus 3, Alertmanager, Grafana 13, the OpenTelemetry
    Collector, Tempo, Loki with Alloy, Pyroscope and Mimir.
  - **Kubernetes:** the same app runs in kind with kube-prometheus-stack and the OpenTelemetry Operator.
  - **The ending:** SLOs with burn-rate alerts, a planted-fault investigation, and a capstone published to GitHub.
  - **Labs:** they run free in a GitHub Codespace or with Docker on the learner's computer.
  - Test report: `docs/testing/cb49-observability.md` (wm-content #159, renderer #138, wm-lms #518).
## 25 Dec 2026 (Platform Engineering and SRE, CB50)

- **New course: Platform Engineering and SRE (₹129).** 46 short animated lessons on the two disciplines as they are
  practised today: SLIs, SLOs and error budgets, burn-rate alerting, toil and capacity, incident response, blameless
  postmortems and chaos engineering, then platform as a product, Backstage developer portals and golden paths,
  self-service infrastructure with Kyverno guardrails and Argo CD, DORA metrics, developer experience and FinOps, AI
  in reliability and platforms, and a capstone review. 15 written labs run in your own GitHub Codespace on a kind
  cluster, with no cloud account, plus a quiz after every section. Test report: `docs/testing/cb50-platform-sre.md`
  (wm-content #156, renderer #137, wm-lms #516).

## 25 Dec 2026 (AI Builder rebuilt, OC3)

- **AI Builder: From AI Demo to Real Product now plays our own videos.** Its 60 YouTube lessons are replaced by 60
  short animated lessons, updated to December 2026, in roughly the same order: reliable model calls, prompts and
  structured output, RAG, evaluation, workflows and agents, MCP and Agent Skills, documents, shipping with FastAPI,
  Docker and the cloud, security and the rules, open models and fine-tuning, and three capstones. The course has 22
  written labs that build one support copilot in a GitHub Codespace with local models, and a quiz after every
  section. Same price (₹99); enrolled learners keep access. Test report: `docs/testing/oc3-ai-builder.md`
  (wm-content #147, renderer #135, wm-lms #453).
## 25 Dec 2026 (SEO for every topic, SEO-24 and SEO-25, PR #505)

- **Every topic now has one main page for Google.** AWS Foundation, Google Cloud Foundation, Docker, Kubernetes,
  Linux, Terraform, AI for Beginners, DevSecOps, Cloud Computing, Python and Networking have search titles that
  start with what people type ("Docker Course with Hands-On Labs") and fit in Google's results. The DevOps learning
  path is the main DevOps page.
- **AWS, Azure, Google Cloud and Kubernetes paths are now "Certification Paths"**, matching searches like "aws
  certification", which Google was answering with our homepage.
- **Old classroom pages forward to their topic** (DevOps, AI, AWS…) instead of the course list, so the rankings
  they had pass to the right page.

## 25 Dec 2026 (Docker: Zero to Pro rebuilt, OC5)

- **Docker: Zero to Pro now plays our own videos.** Its 39 YouTube lessons are replaced by 39 short animated
  lessons, updated to Docker Engine 29 and Compose v5, in the same order: running and debugging containers,
  Dockerfiles, registries, networking and volumes, Compose, configuration and secrets, smaller images, backups,
  scanning and hardening, production habits, CI/CD and a capstone. The course has 17 written labs in a GitHub
  Codespace and a 10-question quiz after every section. The shared "Docker in CI with GitHub Actions" lesson has its
  new video in all four courses that use it. Same price (₹99); enrolled learners keep access. Test report:
  `docs/testing/oc5-docker.md`.
## 25 Dec 2026 (AI for Beginners rebuilt, OC2)

- **AI for Beginners now plays our own videos.** Its 38 YouTube lessons are replaced by 39 short animated lessons
  written for December 2026, in the same nine parts: how AI works, prompting, AI for everyday work, no-code
  assistants and n8n automation, Python and AI APIs, chatting with your documents (RAG), agents, tool calling and
  MCP (with your own MCP server), and responsible AI and careers. 19 written labs on free plans (no card) and a
  10-question quiz after every section. Same price (₹75); enrolled learners keep access. Test report:
  `docs/testing/oc2-ai-for-beginners.md`.

## 25 Dec 2026 (More hands-on labs in six AWS courses, LAB-21 to LAB-42)

- **33 new written labs, each checked by an independent review**, in the learner's own AWS account with costs stated:
  - Developer Associate (+9, 21 in all)
  - Solutions Architect Associate (+9)
  - AI Practitioner (+6)
  - SysOps / CloudOps (+5)
  - Security Specialty (+3)
  - Generative AI on Amazon Bedrock (+1)

  Videos are recorded later; the list is in `docs/labs-to-record.md`.

## 25 Dec 2026 (Prompting for Professionals rebuilt, OC1)

- **Prompting for Professionals now plays our own videos.** Its 12 YouTube lessons are replaced by 18 short animated
  lessons written for December 2026, in the same three parts: the method (brief, show, give it your material,
  refine, pick the right mode, check), six roles (managers, sales and marketing, HR, finance, teachers, customer
  support) and your prompt kit (custom instructions and memory, projects and custom assistants, safe use at work).
  8 written labs with made-up practice material and a 10-question quiz after every section. Same price (₹59);
  enrolled learners keep access. Test report: `docs/testing/oc1-prompting-for-professionals.md`.

## 25 Dec 2026 (Tool logos on the live site, TL-03 and TL-06)

- **138 tools that showed only a letter now show their official logo** on course pages, the catalogue and the
  home page (`set_tool_icons --apply` after #444). systemd's generic gear is replaced by its own mark, and AWS
  Foundation lists Amazon CloudWatch among its tools.
- **9 more logos** for tools that courses gained after the audit: the Terraform Associate certification, Amazon ECS,
  FastAPI, HCL (HashiCorp's mark), LangGraph, Maven, Model Context Protocol, Postman and SonarQube. Official files
  only. Google Colab added the same day. 11 tools have no official file and keep the neutral letter (TL-05). Report: `docs/testing/tool-logos-audit.md`.

## 25 Dec 2026 (AWS Foundation rebuilt, OC4)

- **AWS Foundation now plays our own videos.** Its 39 YouTube lessons are replaced by 56 short animated lessons from
  the AWS library, in the same order (account basics, IAM, VPC, EC2, S3 and CloudFront, databases, Route 53,
  containers and serverless, messaging, monitoring, security, infrastructure as code, costs and resilience), with
  19 written console labs and a 10-question quiz after every section. Same price (₹75); enrolled learners keep
  access. Test report: `docs/testing/oc4-aws-foundation.md`.

## 25 Dec 2026 (Course audit fixes, AUD-04 and AUD-06, PR #440)

- **The "Practice for" card on a course picks the right mock test.** A course on several certification paths now
  shows the pack for the exam it prepares for (the SAA-C03 course shows SAA-C03, not SAP-C03).
- **Six duplicate certification pages merged.** The SC-500, AZ-400, AZ-305, AI-103, Gen AI Leader and AWS Developer
  pages each had an older twin. The twins are now drafts, their followers moved to the main page, and their old
  URLs redirect permanently to it. Admins can merge future duplicates with the `merge_certification` script
  (see `docs/admin-scripts.md`).
- **The old Docker practice page redirects to the "Docker: Zero to Pro" course**, and the admin test email uses
  that course.
- Audit report: `docs/testing/course-audit-2026-12-24.md`.

## 24 Dec 2026 (Tool logos for every course, TL-01..05)

- **138 tools that showed only a letter now have their official logo**, across 42 courses: every AWS service in the
  AWS courses, Azure services (Firewall, AI Search, Language, Speech, Container Apps…), Google Cloud services, the
  Kubernetes, Argo, Prometheus and Vault tools, and Python and AI tools such as uv, Ruff, Pydantic, httpx and promptfoo. Certifications show
  their vendor's mark.
- **systemd** shows its own logo instead of a generic gear.
- **AWS Foundation** lists the tools it teaches (it showed none).
- Official files only, from the vendors' icon packs and the projects' own repositories; nothing drawn. 10 tools have
  no official logo file and keep the letter.
- Test report: `docs/testing/tool-logos-audit.md`.

## 24 Dec 2026 (Tool logos readable in both themes, UI-01..05)

- **Dark logos no longer vanish in the dark theme.** Black or near-black tool logos (GitHub, GitHub CLI, Copilot,
  Desktop, Projects, Advanced Security, Codespaces, CodeQL, Anthropic, Trivy) turn light in the dark theme.
- **Light logos change in the light theme.** The pale-yellow Linux penguin turns deep gold on white cards and on the
  home page's white logo tiles.
- **Logos that read on both themes are untouched** (Docker, Kubernetes, the Azure and Google Cloud icons and 50 more).
- **Automatic for new logos.** The site measures each logo when it's added or changed (and checks every 10 minutes
  for logos changed any other way), so nobody keeps a list. Official logo files only, nothing redrawn.
- Test report: `docs/testing/ui-icon-themes.md`.

## 24 Dec 2026 (Rebuild an old published course in place, OC3, PR #453)

- **The old YouTube courses can be rebuilt without taking them off sale.** A course import with `replace` can now
  also take `rebuild_published` (the command-line `--rebuild-published`): it runs the replace on a Published course,
  and the old lessons and labs whose only video is a YouTube link are deleted after the usual backup, which keeps
  their links. The course stays published, at its price, and everyone enrolled keeps access. Without the new option
  nothing changes: a Published course still refuses a replace. First for AI Builder (OC3). Every replace backup now also keeps
  the labs' video pipeline rows, so a YouTube id saved by P8-40 survives a lab being deleted.

## 24 Dec 2026 (YouTube lab videos off the site, P8-40, #430)

- **New admin scripts `clear_youtube_lab_videos` and `restore_youtube_lab_videos`** (run-course-script): take the old lab walkthrough videos on YouTube (old dabeer.ai branding) off the site until they are re-made, by lab id, `--course <slug>` or `--all`. Each lab keeps its written guide; its YouTube id is saved so it can be put back. Nothing is deleted from YouTube, and the logs never show a video link.
- Database: `video_pipeline_labs.youtube_id` (migration `e2a9c5f1b7d3`).

## 24 Dec 2026 (No ads on the site, SR-03, PR #462)

- **Google ads are gone from every page**, at the owner's request. Pages load about 250 KB less, and the privacy
  policy now says we show no ads and use no advertising cookies.

## 24 Dec 2026 ("Start here" on course pages, SEO-10, PR #460)

- **Every course page shows where to start its topic.** An Azure exam course says "New to Microsoft Azure? Start
  with Azure Foundation, the first course of the path", and Azure Foundation says "Start here".
  Both link to the topic's learning path. This helps beginners who land on an exam course, and tells Google which
  course leads each topic. It follows the order of each topic's learning path, so there is nothing to set up.

## 24 Dec 2026 (Learning path pages in search, SEO-22, SEO-09, PR #458)

- **Learning path pages tell Google what they are.** Search titles now read like "Microsoft Azure Learning
  Path" or "Cloud Security Engineer Career Path" instead of just "Microsoft Azure". A short
  description adds how many courses the path has and which one to start with. The page heading and the names on
  cards don't change.
- **Azure Foundation no longer competes with the AZ-104 course in search.** Its description now ends "The base for
  every Azure certification." (wm-content #106). Keyword map: `docs/seo/keyword-map.md`.

## 24 Dec 2026 (Share images for learning paths and certification pages)

- Sharing a learning path or certification page on WhatsApp, LinkedIn, X or Slack now shows a **generated preview
  card**, like courses already do: the brand, "Career path", "Learning path" or "Certification", the title, a few
  facts (courses, labs, exam length) and the page's picture. A certification page uses its exam-prep course's
  cover, and a path without its own picture uses its first course's cover.
- New path pictures for AWS, Cloud Security Engineer and Platform Engineer / SRE (`ops/learning-path-images/`).

## 24 Dec 2026 (Jobs section: only jobs with a matching title, PATH-11)

- "Jobs this path prepares you for" now counts only open jobs whose **title** matches the page's roles (whole
  words). Matching by two shared skills was too loose on large paths: the Forward Deployed Engineer page listed
  security-architect and SRE jobs. A page with no role keywords still matches by skills.

## 24 Dec 2026 (Every learning path and certification page complete, PATH-04/05/07/10)

- **All 15 learning paths** now hold every course their role or topic needs, in order and grouped into stages
  (Foundations → build → run → certify → get hired), with outcomes, who it's for, what you need before you start,
  FAQs, and the jobs they lead to. Every one of our courses is now in at least one path. Technology paths start
  with the topic's main course ("Start here").
- **New GitHub path** with Git, CI/CD, Copilot, DevSecOps and all five GitHub exam preps.
- **Five planned courses as Coming soon**, each backed by real job ads (`docs/research/path-jobs-2026-12.md`):
  AI Agents in Practice; APIs and Integrations for AI Engineers; Cloud Security Fundamentals; Jenkins: Zero to Pro;
  Cloud Architecture and System Design. Visitors can tap "Notify me"; lessons come in later course builds.
- **New certification pages** for GitHub Foundations (GH-900), GitHub Actions (GH-200), GitHub Copilot (GH-300) and
  GitHub Advanced Security (GH-500), with facts from the official exam pages.
- Every path and certification page shows **"Jobs this path prepares you for"** with researched roles.

## 24 Dec 2026 (Jobs on path and certification pages, PATH-08, PATH-09)

- **"Jobs this path prepares you for"** on every learning path and career track page, and **"Jobs this
  certification helps you get"** on every certification page, with a **Jobs** tab in the page menu:
  - the roles the path leads to (title, what the job involves, typical experience), written by admins;
  - how many open jobs on our job board match it (by job title keyword, or by at least two of the skills its
    courses teach), up to three examples (title, company, city) and the companies hiring now;
  - a **See matching jobs** button, and one line saying Premium shows match scores and how to apply.
  No apply links on these pages. The section is hidden when there's nothing to show.
- **Admin:** a **Jobs** tab in the path and certification editors for the roles (up to 6) and job title keywords
  (up to 12).
- New public endpoints `GET /api/catalog/learning-paths/{slug}/jobs` and `/api/catalog/certifications/{slug}/jobs`;
  migration `e9b4c2d7a1f6` adds `job_roles` and `job_keywords`. No roles are filled in yet: they're added per
  path in the editor (or by PATH-02's research). Test report: `docs/testing/path-08-09-jobs-section.md`.

## 24 Dec 2026 (Path and certification scripts, PATH-03, PATH-06)

- Admin scripts (run through "Run a course setup script", dry run first):
  - **`update_learning_path`** now adds courses to a path, removes a course only when the data file names it under
    `remove`, can create a new path, and sets job roles and keywords once the jobs section ships;
  - **`update_certification_path`** sets a certification page's prep courses (in order, with stage labels), exam
    facts, domains and FAQs, and can create a page;
  - **`create_coming_soon_courses`** creates planned courses as Coming-soon pages ("Notify me", no lessons yet,
    a price so the page never reads ₹0); it never touches a Published course or one that already has lessons.
- Data for **all 39 certification pages**: each lists the courses to take before the exam course (for example
  CKS now lists Kubernetes and the CKA course first; AZ-305 lists AZ-104).
- A PR check validates every path, certification and Coming-soon data file.

## 24 Dec 2026 (More labs: Google Cloud Professional Agentic Architect, LAB-10, wm-content #101)

- **13 new guided labs** in Google Cloud Professional Agentic Architect Exam Prep (17 → 30). Each exam objective now has hands-on practice: CX Agent Studio flows, Workflow Builder, multimodal data, a sandboxed coding agent, model choice, Agents CLI, a custom MCP server with Agent Registry, RAG Engine reranking, Agent Runtime with Memory Bank, continuous evaluation, troubleshooting, OAuth tool calls with a Principal Access Boundary, and Sensitive Data Protection.
- Each lab lists its cost and ends with a clean-up. No lab videos yet: they are on the owner's recording list (`docs/labs-to-record.md`).
- Plan for the rest: 251 more labs in 35 courses (`docs/labs-plan.md`).

## 24 Dec 2026 (One address, no dead old pages, SEO-17, SEO-18, PR #435)

- **Old live-class pages lead somewhere.** `/classrooms`, `/events` and `/talk-to-advisor` (and the pages under
  them) send visitors and Google to the course catalog instead of a "not found" page, while live training is off.
  One of them was still listed in Google.
- **One address for the site.** `www.webmagicinformatica.com` now sends visitors to `webmagicinformatica.com`
  (same page), so Google no longer sees two copies of every page.

## 24 Dec 2026 (course quality audit, docs only)

- **Read-only audit of every course** (`testing/course-audit-2026-12-24.md`): 7 critical, 13 major and 15 minor issues. Nothing on the site was changed. Follow-ups are tracker rows AUD-02..09; owner decisions are Y-50.

## 24 Dec 2026 (Google Cloud Professional Cloud Architect Exam Prep, CB41, wm-content #97, wm-lms #406)

- **Course rebuilt and published:** **Google Cloud Professional Cloud Architect Exam Prep**, ₹149.
  - 15 sections, 100 video lessons (about 17 hr 30 min), 10 labs and 15 quizzes (150 questions).
  - It follows the current exam guide (v6.1): six sections, with lessons on the four case studies (Altostrat Media, Cymbal Retail, EHR Healthcare and KnightMotives Automotive).
  - 44 new lessons: 36 shared Professional Cloud Architect lessons (`gcp-pca`) and 8 course lessons on the exam, reading case studies, each case study and two final reviews.
  - It reuses Google Cloud Foundation, Associate Cloud Engineer, Digital Leader, Cloud DevOps and exam-skills lessons. No video names a course.
  - Labs run in Cloud Shell in the learner's own project. Each one lists its cost and ends with a clean-up.
- **New mock pack:** two Professional Cloud Architect practice exams of 50 questions each, by section weight, with case-study questions in both. It is linked from the course.
- **Existing learners:** all 93 enrolments were kept. The old lessons were backed up before they were replaced.
- Test report: `docs/testing/cb41-gcp-pca.md`.

## 24 Dec 2026 (Networking for Cloud and DevOps, CB43, wm-content #92, #100, wm-lms #412)

- **Course built and published: Networking for Cloud and DevOps**, ₹129.
  - 13 sections and 50 video lessons, 14 guided labs and 13 quizzes (130 questions).
  - Topics: IP addressing and subnetting, routing and NAT, TCP and UDP, DNS, HTTP and TLS, proxies, load balancers
    and CDNs, firewalls, VPNs and private access, cloud networking on AWS, Azure and Google Cloud, Kubernetes
    networking, and troubleshooting with captures and flow logs.
  - 27 new lessons: 25 shared networking lessons (`net`) and two course lessons, the start-here lesson and a capstone.
    It reuses 23 AWS, Azure, Google Cloud, Kubernetes and Linux lessons.
  - Labs build real networks from Linux network namespaces in the learner's own GitHub Codespace, so no cloud account
    or card is needed. They end with a troubleshooting drill and a capstone design. Three optional cloud labs use
    only free resources.
  - Lesson 1 and lab 1 are free previews.
- **New cover** in the site's house style.

## 24 Dec 2026 (Google Cloud Digital Leader Exam Prep, CB39, wm-content #85, wm-lms #390, #419)

- **Course rebuilt and published:** **Google Cloud Digital Leader Exam Prep**, ₹149.
  - 15 sections, 60 video lessons (about 12 hr 27 min), 10 labs and 15 quizzes (150 questions).
  - It follows the exam guide launched in August 2026: digital transformation, data, AI, modernising infrastructure and applications, trust and security, and scaling with operations.
  - 49 new lessons: 45 shared Cloud Digital Leader concept lessons (`gcp-cdl`) and four course lessons on the exam, 2026 product names and two final reviews. It reuses 11 exam-skills, AI, security and Google Cloud lessons. No video names a course.
  - Written for business and technical professionals, with no code. Labs are short and browser-based, and each one has a clean-up.
  - Current names throughout, including Gemini Enterprise Agent Platform, Managed Service for Apache Spark, Data Studio and Google Security Operations.
  - Lesson 1 and lab 1 are free previews.
- **Existing learners:** all 9 keep their access. The old lessons were replaced on the safe path, with a backup first.
- **New mock tests:** **Cloud Digital Leader Practice Exam 1** and **Practice Exam 2** have 55 questions each, weighted by the guide's sections, with links to the official docs. The certification details are filled in.
- **New cover** in the site's house style.

## 24 Dec 2026 (Python for Cloud, DevOps and AI, CB42, wm-content #98, wm-lms #405, #419)

- **Course rebuilt and published: Python for Cloud, DevOps and AI**, ₹129. It replaces the old content of
  `/courses/intro-to-python`.
  - 10 sections and 39 video lessons (2 hr 52 min) of practical Python 3.15 for cloud, DevOps and AI work: uv,
    the language core, files and config formats, errors and logging, secrets, subprocess, argparse and Typer,
    httpx and Pydantic, concurrency, boto3, the Azure and Google Cloud SDKs, pytest, Ruff and mypy, packaging,
    Docker and GitHub Actions, and calling AI models safely.
  - 13 guided labs build one `opsctl` tool in the learner's own repository in a GitHub Codespace. No cloud
    account or card is needed: fake AWS, test doubles and an offline AI mode. 10 quizzes (100 questions).
  - 33 new shared lessons (`python.*`) are course-neutral, and no video names a course. New cover.
  - Lesson 1 and lab 1 are free previews. The 1 existing enrolment was kept; 1 old community post was backed up
    and deleted, as the owner chose.
- Testing report: `docs/testing/cb42-python.md`.

## 24 Dec 2026 (Replace import clears community posts on removed lessons, CB39, #419)

- **Admin:** when an old course is replaced with `clear_progress` (owner's choice per course), community posts on lessons being removed are now saved in the backup and deleted, with their replies, upvotes, reports and tags, instead of stopping the replace. Posts on lessons another course still uses stay. Without `clear_progress` nothing changes.

## 24 Dec 2026 (Google Cloud Associate Cloud Engineer Exam Prep, CB40, wm-content #87, wm-lms #391, #408)

- **Course rebuilt and published:** **Google Cloud Associate Cloud Engineer Exam Prep**, ₹149.
  - 17 sections, 88 video lessons (about 19 hr), 14 labs and 17 quizzes (170 questions).
  - It follows the current exam guide's four domains: setting up the environment, planning and implementing, operating, and access and security.
  - 26 new lessons: 23 shared Associate Cloud Engineer lessons (`gcp-ace`) and three course lessons on the exam itself, a domain review and scenario practice.
  - It reuses the Google Cloud Foundation lessons and other Google Cloud, Kubernetes and exam-skills lessons. No video names a course.
  - Labs run in Cloud Shell in the learner's own project. Each one lists its cost and ends with a clean-up.
  - The content reflects late-2026 Google Cloud, including Observability Analytics, instance-based billing on Cloud Run, and the shorter renewal exam being offered only until 31 January 2027.
  - Lesson 1 and lab 1 are free previews. The course builds on Google Cloud Foundation.
- **Existing learners:** all 93 keep their access. The old lessons were replaced on the safe path, with a backup first.
- **New mock tests:** **Associate Cloud Engineer Practice Exam 1** and **Practice Exam 2** have 50 questions each, weighted by domain, with links to the official docs. The certification details are filled in.
- **New cover** in the site's house style.

## 24 Dec 2026 (Cloud and AI Security Engineer (SC-500) Exam Prep, CB36, wm-content #83, #95, #378, #388, #399)

- **Course rebuilt and published:** **Cloud and AI Security Engineer (SC-500) Exam Prep**, ₹149.
  - It replaces the AZ-500 course at the same address. Microsoft retired AZ-500 on 31 Aug 2026.
  - 20 sections and 96 video lessons (about 7 hr 43 min), following the four SC-500 skill areas.
  - Topics: identity, access and governance; storage, databases and networking; compute, containers and AI
    workloads (Foundry, agents, Copilot Studio); security posture with Defender for Cloud, Sentinel and Security
    Copilot.
  - 14 guided labs in the learner's own Azure subscription, each with its cost and clean-up, and 20 quizzes (200
    questions).
  - 59 new shared Azure security lessons (`azure-sec`) and 32 reused lessons. No video names a course.
  - Lesson 1 and lab 1 are free previews.
- **Existing learners:** all 288 enrolled learners keep their access. The old 42 lessons were replaced with a backup
  first; there was no progress to clear.
- **New mock tests:** **SC-500 Practice Exam 1** and **Practice Exam 2**, 50 questions each, weighted by domain, are
  linked to the course.
- Testing report: `docs/testing/cb36-sc-500.md`.

## 24 Dec 2026 (Cloud Computing Fundamentals, CB44, wm-content #91, #96, wm-lms #394, #402)

- **New course published: Cloud Computing Fundamentals**, ₹129. It fills the empty Coming-soon page.
  - 12 sections and 47 video lessons (about 3 hr 43 min): a vendor-neutral beginner course that explains the cloud
    once and shows AWS, Microsoft Azure and Google Cloud side by side.
  - Topics: what the cloud is (NIST's five characteristics), service and deployment models, shared responsibility,
    regions and zones, compute, storage, networking, databases and AI services, identity and security, pricing and
    cost control, monitoring, infrastructure as code, well-architected design, migration, choosing a provider and
    cloud careers.
  - 8 guided labs on free tiers (budgets and MFA, the cloud shells, a VM, Cloud Run, a static website, a virtual
    network, IAM and the pricing calculators), each with a clean-up. 12 quizzes (120 questions).
  - 29 new shared lessons (`cloud-fund`) plus 18 reused library lessons. No video names a course.
  - Lesson 1 and the first lab are free previews.
- Testing report: `docs/testing/cb44-cloud-fundamentals.md`.

## 24 Dec 2026 (Google Cloud Foundation, CB38, wm-content #86)

- **New course published: Google Cloud Foundation**, ₹129. It fills the empty Coming-soon page.
  - 10 sections and 47 video lessons (about 3 hr 28 min): a hands-on start on the December 2026 console and gcloud.
  - Topics: projects and billing, cost control, IAM, Compute Engine, VPC networking and load balancing, storage
    and databases, Cloud Run and events, GKE, monitoring and logging, infrastructure as code, and security.
  - 17 guided labs in the learner's own project in Cloud Shell, each with its cost and clean-up, ending with a
    clean-up lab that deletes the project. 10 quizzes (100 questions).
  - 36 new shared Google Cloud lessons (`gcp-core`) are course-neutral; the Associate Cloud Engineer course
    reuses them. No video names a course.
  - Lesson 1 and lab 1 are free previews.
- Testing report: `docs/testing/cb38-gcp-foundation.md`.

## 24 Dec 2026 (Azure AI Cloud Developer (AI-200) Exam Prep, CB37, wm-content #82, #88, #89, wm-lms #379, #389, #393)

- **Course rebuilt and published:** **Azure AI Cloud Developer (AI-200) Exam Prep**, ₹149. It replaces the AZ-204
  course at the same address. AZ-204 and its certification are retired.
  - 15 sections and 57 video lessons (about 4 hr 31 min), following the four skill areas of Microsoft's AI-200 study
    guide (updated 30 Nov 2026).
  - Topics: container images and Azure Container Registry, App Service, Azure Container Apps with KEDA, and AKS;
    vector search and the change feed in Azure Cosmos DB for NoSQL; PostgreSQL with pgvector and RAG; Azure Managed
    Redis; Service Bus, Event Grid and Azure Functions; Key Vault, App Configuration, OpenTelemetry and KQL.
  - 12 guided hands-on labs in the learner's own Azure account, and 15 quizzes (150 questions).
  - 31 new shared Azure developer lessons (`az-dev`) and 23 reused library lessons. No video names a course.
  - Lesson 1 and lab 1 are free previews.
- **Existing learners:** all 308 keep their access. The old lessons were replaced on the safe path: a backup first,
  then 1 progress row cleared.
- **New mock tests:** **AI-200 Practice Exam 1** and **Practice Exam 2**, 50 questions each, weighted by skill area
  and independently reviewed. The certification page lists the course and the tests.
- Testing report: `docs/testing/cb37-ai-200.md`.

## 24 Dec 2026 (Azure Fundamentals (AZ-900) Exam Prep, CB30, wm-content #59, wm-lms #335, #336, #344, #357)

- **Course rebuilt and published:** **Azure Fundamentals (AZ-900) Exam Prep**, ₹149.
  - 13 sections and 53 video lessons (about 3 hr 43 min), following the AZ-900 skills measured as of 20 July 2026.
  - Topics: cloud concepts; Azure architecture, compute, networking, storage, identity and security; cost management,
    governance, management tools and monitoring.
  - 10 guided hands-on labs in the learner's own Azure account, each with its cost and clean-up, and 13 quizzes
    (130 questions).
  - 33 new shared Azure lessons (`az-core`) are course-neutral and reused by the AZ-104, AZ-305 and AZ-401 courses.
    No video names a course.
  - Lesson 1 and lab 1 are free previews.
- **Existing learners:** all 305 keep their access. The old lessons were replaced on the safe path: a backup first,
  then 2 progress rows and 1 bookmark cleared (owner decision).
- **Mock tests refreshed:** **AZ-900 Practice Exam 1** and **Practice Exam 2** have 45 questions each, weighted by
  domain, with current service names. The certification details (fee, duration, delivery) are filled in.
- **Short course retired:** the duplicate `azure-fundamentals-az-900-prep` is archived, and its page now redirects
  permanently to the main course.
- **Course replace (admin import):**
  - `--clear-progress` now also backs up and clears lesson bookmarks on removed lessons (#344).
  - A bare render claim no longer blocks `--replace` (#357).
- Testing report: `docs/testing/cb30-azure-az-900.md`.

## 24 Dec 2026 (Azure Solutions Architect Expert (AZ-305) Exam Prep, CB27, wm-content #63, #345, #346)

- **New course: Azure Solutions Architect Expert (AZ-305) Exam Prep**, ₹149. It replaces the old 51-lesson course.
  - **Size:** 15 sections and 70 video lessons (about 5 hr 43 min), following the four domains of Microsoft's
    AZ-305 study guide (skills measured as of 17 April 2026).
  - **Identity, governance and monitoring:** management groups and Azure Policy, Microsoft Entra authentication,
    Conditional Access and hybrid identity, RBAC, PIM and Key Vault, and Azure Monitor design.
  - **Data storage:** Azure SQL tiers and scaling, Cosmos DB APIs and consistency, Blob, Files and Data Lake, data
    protection, and data integration and analysis with Data Factory, Databricks and Microsoft Fabric.
  - **Business continuity:** RTO and RPO, Azure Backup and Site Recovery, database recovery, and high availability
    with zones and regions.
  - **Infrastructure:** compute choices, messaging and API design, caching with Azure Managed Redis, migrations with
    Azure Migrate, and network connectivity, security and load balancing.
  - **Practice:** a full case study, a final review, 15 section quizzes (150 questions) and 9 guided labs in the
    learner's own Azure subscription.
  - **Enrolments:** everyone enrolled in the old course keeps access (317 enrolments).
- **New mock-test pack: AZ-305**, two practice exams of 50 questions weighted by domain, linked from the course page.
- **Course replace (admin):** `clear_progress` now also backs up and clears quiz attempts on removed quizzes (#345).

## 24 Dec 2026 (Course covers for every course, CI, #354, #355)

- 26 courses that showed a plain colour block now have a proper cover in the site's style: a glowing tile with the
  course's main product and the logos of the tools it teaches. Among them: HashiCorp Vault, CAPA (Argo), Cloud and
  DevOps Interview Prep, the Google Cloud, AWS and Azure AI exam courses, LLMOps, n8n and the Coming-soon courses
  (Python, Networking, Observability, Platform Engineering and SRE and more).
- Link previews on WhatsApp, LinkedIn and X show the new cover too.
- AI for DevOps and Cloud Engineers (AIOps) has its cover too (#380). Every course on the site now has one.

## 24 Dec 2026 (CKA exam prep, CB33, wm-content #78, #362, #375, #361)

- **CKA: Certified Kubernetes Administrator Exam Prep** is rebuilt on the CNCF CKA curriculum v1.37 and its five
  domains: 14 sections, 75 video lessons, 15 hands-on labs on three local VMs (kubeadm install and upgrade, etcd
  restore, RBAC, Gateway API, NetworkPolicies, storage, troubleshooting, a timed mock exam) and 14 quizzes with
  explained answers. Published at ₹149 on 24 Dec 2026; lesson 1 and lab 1 are free previews.
- **Mock tests:** the CKA pack (2 practice exams, 40 questions each, 120 minutes) is refreshed for current Kubernetes.
- **Mock tests on phones:** an answer option that is a code block now scrolls inside the option instead of making the
  page wider than the screen (the CKA pack page was 496px wide on a 390px phone).
- **Retired:** the short "Kubernetes Essentials (CKA/CKAD)" course is archived; its page redirects to the CKA course and
  its learner was enrolled there at no charge.

## 24 Dec 2026 (CKAD exam prep, CB34, wm-content #75, #363, #364)

- **CKAD: Certified Kubernetes Application Developer Exam Prep** is rebuilt and published at ₹149. It follows the
  CNCF CKAD curriculum v1.37 and its five domains: 15 sections, 66 video lessons, 15 hands-on labs on a local kind
  cluster in a GitHub Codespace, and 15 quizzes with explained answers.
- **Exam practice:** two timed drills, kubectl speed (imperative commands, dry-run YAML), Helm and Kustomize,
  debugging, deprecated APIs, Gateway API and NetworkPolicies, plus an exam-day checklist.
- **Mock tests:** the CKAD pack (2 practice exams, 40 questions each) is refreshed for current Kubernetes and
  linked to the course and the CKAD prep plan (Docker → Kubernetes: Zero to Pro → CKAD).
- **For other courses:** 18 new shared application-developer lessons (`k8s-dev.*`); the CKA course reuses several.
- Test report: `docs/testing/cb34-ckad.md`.

## 24 Dec 2026 (KCNA: Kubernetes and Cloud Native Associate Exam Prep, CB32, wm-content #70, #79, wm-lms #360, #368)

- New **KCNA: Kubernetes and Cloud Native Associate Exam Prep**, published at ₹149.
  - 14 sections, 75 video lessons, 8 free hands-on labs on a kind cluster in a GitHub Codespace, and 14 quizzes.
  - It follows the four-domain KCNA curriculum in force since November 2025: Kubernetes Fundamentals 44%,
    Container Orchestration 28%, Cloud Native Application Delivery 16%, Cloud Native Architecture 12%.
- Current to December 2026: Kubernetes v1.38, the Gateway API and the retirement of Ingress NGINX, native sidecars,
  Pod Security Admission, OpenTelemetry as a graduated CNCF project, and Argo CD and Flux.
- New **KCNA practice tests**: two timed 60-question exams weighted like the real one, every answer explained with
  official documentation links. The KCNA certification page now has the exam facts and links the course.
- 15 new shared cloud native lessons (`cloudnative.*`) that other courses can reuse: what cloud native means,
  container runtimes, service mesh, API request checks, CI/CD, GitOps tools, progressive delivery, serverless,
  open standards, telemetry, cost, the CNCF, how Kubernetes is built, the landscape, and cloud native roles.

## 23 Dec 2026 (Kubernetes: Zero to Pro, CB31, wm-content #76, #371)

- **Kubernetes: Zero to Pro** is rebuilt and published at ₹129: a hands-on path from containers to production on
  current Kubernetes (v1.38). It has 10 sections, 45 video lessons (about 3.5 hours), 18 labs and 10 quizzes.
- **Labs:** they build one app, step by step, on your own three-node kind cluster in a GitHub Codespace. They cover:
  - Pods, probes and resources;
  - rollouts and rollbacks;
  - Services, DNS, Gateway API and NetworkPolicies;
  - ConfigMaps, Secrets and Postgres storage;
  - scheduling, autoscaling and drains;
  - RBAC and the restricted Pod Security level;
  - Helm, Kustomize and GitOps;
  - a troubleshooting drill;
  - a production capstone.
- **Current to December 2026:**
  - **Kubernetes:** native sidecars, in-place resize, kuberc, nftables kube-proxy.
  - **Networking:** Gateway API v1.6 with Envoy Gateway, and what replaced Ingress NGINX.
  - **Tools:** Helm 4 with OCI charts.
- **Existing learners:** everyone already enrolled (173 learners) keeps access. The old lessons were replaced after a
  backup.
- **For other courses:** 36 new shared Kubernetes lessons (`k8s-core.*`, `core-containers.*`) are ready for the CKA,
  CKAD, KCNA and CKS courses to reuse.

## 23 Dec 2026 (CKS: Certified Kubernetes Security Specialist Exam Prep, CB35, wm-content #69, #77, #365)

- New course **CKS: Certified Kubernetes Security Specialist Exam Prep**, ₹149. It has 11 sections and 51 video
  lessons (about 3 hr 55 min), following the six domains of the CNCF's CKS curriculum for Kubernetes v1.37.
  - It covers network policies (including Cilium L7 rules), CIS benchmark fixes with kube-bench, ingress TLS, RBAC
    and service accounts, API access and upgrades, AppArmor and seccomp, Pod Security Admission and admission
    policies, Secrets encryption, gVisor, pod-to-pod encryption, image scanning, SBOMs, trusted registries, audit
    logs, Falco and investigating a suspicious pod.
  - It has 17 guided labs on one free practice cluster on the learner's own computer (kubeadm, containerd and Cilium
    on two Multipass VMs), with an upgrade lab and a 60-minute timed mini exam, and 11 quizzes (110 questions).
  - 36 new shared Kubernetes security lessons (`k8s-security`) are course-neutral and are reused by the CKA course.
    10 lessons are reused from other courses. No video names a course.
  - Lesson 1 and lab 1 are free previews.
- New mock tests **CKS Practice Exam 1** and **Practice Exam 2**: 40 questions in 120 minutes each, weighted by
  domain like the real exam. They are linked from the course page.
- Testing report: `docs/testing/cb35-cks.md`.

## 23 Dec 2026 (Azure Administrator (AZ-104) Exam Prep, CB26, wm-content #65, #347)

- New **Azure Administrator (AZ-104) Exam Prep**, published at ₹149. It replaces the old Coming-soon course with
  18 sections, 71 video lessons (about 5.5 hours), 16 hands-on labs in your own Azure subscription and 18 quizzes,
  following the five skill areas of the AZ-104 skills outline dated 17 April 2026:
  - identities and governance
  - storage
  - compute
  - networking
  - monitoring and maintenance
- Current to December 2026:
  - private-by-default subnets and NAT gateway
  - the Cold access tier and the redundancy conversion rules
  - restoring blobs from versions
  - App Service linked-database backup retirement
  - Node 22
  - ACR Tasks limits on free subscriptions
  - Backup vaults and Azure Disk Backup
  - Site Recovery for Azure VMs
- Refreshed **AZ-104 practice tests**: two timed 50-question exams weighted like the real one, with 7 new questions
  and every answer explained with Microsoft Learn links.
- Everyone already enrolled (389 learners) keeps access to the new course at no charge.
- 49 new shared Azure administration lessons (`az-admin.*`) are ready for the other Azure courses to reuse.

## 23 Dec 2026 (Agentic DevOps Engineer Expert (AZ-401) Exam Prep, CB28, wm-content #61, #68, #348)

- New **Agentic DevOps Engineer Expert (AZ-401) Exam Prep**, published at ₹149. It replaces the old Coming-soon
  AZ-400 course at the same address.
  - 16 sections, 100 video lessons, 15 hands-on labs in your own Azure DevOps and GitHub accounts, and 16 quizzes.
  - It follows the five domains of the AZ-401 study guide.
- The course page says plainly that **AZ-401 is still in beta**. One lesson explains that AZ-400 closes on
  1 February 2027.
- Current to December 2026:
  - GitHub Agentic Workflows and the Copilot cloud agent.
  - Azure SRE Agent and the Azure Copilot Observability Agent.
  - The Azure DevOps MCP server.
  - Workload identity federation with the Microsoft Entra issuer.
  - GitHub Advanced Security for Azure DevOps.
- New **AZ-401 practice tests**: two timed 50-question exams weighted like the real one, every answer explained
  with Microsoft and GitHub documentation links.
- Everyone already enrolled (106 learners) keeps access to the new course at no charge.
- 30 new shared Azure DevOps lessons (Boards, Repos, Pipelines, Artifacts, environments and checks, service
  connections, GitHub Advanced Security for Azure DevOps, monitoring) that other courses can reuse.

## 23 Dec 2026 (WhatsApp Status video for Premium, MV-01..03)

- New **WhatsApp Status video** that sells Premium, for the owner to post: a 30-second video, a 15-second cut and a
  poster, in the site's colours and font, with real phone screenshots of the live site and a voice-over. Files and
  suggested captions: `docs/marketing/whatsapp-status/`. Nothing on the site changed.

## 23 Dec 2026 (AWS Certified Solutions Architect – Professional (SAP-C03) Exam Prep, CB24, wm-content #58, #64, #66)

- New course **AWS Certified Solutions Architect – Professional (SAP-C03) Exam Prep**, ₹149. It has 15 sections and
  103 video lessons (about 17 hr 29 min), following the five domains of AWS's SAP-C03 exam guide (live since
  17 Nov 2026).
  - It covers multi-account organizations and governance, hybrid and multi-Region networking, security at scale,
    and new designs (multi-tenant SaaS, event-driven, edge, generative AI with Amazon Bedrock).
  - It also covers cost and performance improvement, migration and modernization with AWS Transform, and
    resilience and operations (disaster recovery, ARC, FIS, observability).
  - It has 12 guided hands-on labs in the learner's own account, each with its cost and clean-up, and 15 quizzes
    (150 questions).
  - 25 new shared architecture lessons (`aws-arch`) are course-neutral. 75 lessons are reused from other AWS
    courses, 7 of them from the new DevOps Professional module. No video names a course or an exam.
  - Lesson 1 and lab 1 are free previews.
- New mock tests **SAP-C03 Practice Exam 1** and **Practice Exam 2**: 75 questions in 180 minutes each, weighted by
  domain like the real exam. They are linked from the course page.
- Fix: 14 Associate lessons shared with this course said "SAA-C03" in their notes, and 3 also said it in their
  videos. The wording is now neutral, and those 3 videos were re-rendered.
- Testing report: `docs/testing/cb24-aws-sap.md`.

## 23 Dec 2026 (AWS Certified Cloud Practitioner (CLF-C02) Exam Prep, CB29, wm-content #57, #331)

- New **AWS Certified Cloud Practitioner (CLF-C02) Exam Prep**. It replaces the old Coming-soon course of the same
  name: 16 sections, 79 video lessons, 13 hands-on labs in your own AWS account and 16 quizzes, following the four
  domains of the current CLF-C02 guide (cloud concepts, security and compliance, cloud technology and services,
  billing, pricing and support).
- Current to December 2026: the new AWS Support plans, the Free Tier credits, Amazon Quick, Security Hub CSPM,
  WorkSpaces Applications (formerly AppStream 2.0) and AWS Transform for migrations.
- The **CLF-C02 practice tests** were refreshed: two timed 65-question exams with explained answers, now linked to
  the course.
- Everyone already enrolled (69 learners) keeps access to the new course at no charge.
- The short duplicate course "AWS Cloud Practitioner (CLF-C02) Prep" was retired. Its address now opens the full
  course.
- 28 new shared AWS lessons (cloud concepts, global infrastructure, migration, security services, support, pricing
  and cost tools) are ready for other AWS courses to reuse.

## 23 Dec 2026 (AWS AI Practitioner: agents lesson and labs refreshed, CB16-10, wm-content #62, #67, #349)

- The lesson "Agents on AWS: Bedrock Agents, AgentCore and Strands Agents" now says Amazon Bedrock Agents is
  **Bedrock Agents Classic**, closed to new accounts since 30 July 2026. It teaches the AgentCore harness for new
  managed agents, how Classic ideas map to AgentCore, and Strands Agents. Its video was made again.
- The help-desk agent labs (build the agent, add a guardrail, find its calls in the logs) now build the agent with
  Strands Agents in AWS CloudShell, so new AWS accounts can follow them.
- Two section 8 quiz questions were reworded; their answers are unchanged.

## 23 Dec 2026 (AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep, CB22, wm-content #41, #320)

- New **AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep**, published at ₹149. It replaces the old
  Coming-soon SysOps course: 13 sections, 74 video lessons, 17 hands-on labs in your own AWS account and 13 quizzes,
  following the five domains of the current SOA-C03 guide (monitoring and remediation, reliability, deployment and
  automation, security, networking).
- Current to December 2026: CloudWatch Database Insights, AWS DevOps Agent and Kiro, S3 Files, Terraform and the CDK,
  the new CloudFront wizard, and EBS volumes that can change four times a day.
- New **SOA-C03 practice tests**: two timed 65-question exams weighted like the real one, every answer explained with
  AWS documentation links, plus the free readiness check.
- Everyone already enrolled (181 learners) keeps access to the new course at no charge.
- 20 new shared AWS operations lessons (CloudWatch, EventBridge, Systems Manager, AWS Backup, CloudFormation, VPC,
  Route 53, CloudFront, flow logs) are ready for the other AWS courses to reuse.

## 24 Dec 2026 (CB25-12: Security Specialty video endings)

- The 13 Security Specialty lessons that the DevOps Engineer – Professional course also uses have new videos. They
  now end with the shared "Thanks for learning with us" card instead of a "Next: …" line from the Security
  Specialty order.

## 23 Dec 2026 (AWS Certified DevOps Engineer – Professional (DOP-C02) Exam Prep, CB25, wm-content #60)

- New course **AWS Certified DevOps Engineer – Professional (DOP-C02) Exam Prep**: 18 sections and 95 video lessons,
  following the six domains of the DOP-C02 exam guide. Published at ₹149 with every lesson's video
  (95/95); lesson 1 is a free preview.
  - It covers pipelines with CodePipeline V2 and CodeBuild, testing and scanning, and deployments to EC2, Lambda, ECS
    (native blue/green, linear and canary) and EKS.
  - It covers CloudFormation, CDK, StackSets, Control Tower and Systems Manager.
  - It covers resilience, scaling, backup and DR, monitoring and logging, event-driven response, troubleshooting,
    and identity, data protection and detection at scale.
  - It teaches the current state of retired and renamed services: OpsWorks, Incident Manager, CodeGuru Security,
    CloudTrail Lake for new customers, CodeConnections, Security Hub CSPM and the X-Ray SDK.
  - It has 15 hands-on labs that cost cents, with clean-up, and 18 quizzes (180 questions).
- New **DOP-C02 practice exams**: two 75-question exams by domain weight, 180 minutes, linked to the course and the
  certification page.
- 33 new shared AWS DevOps lessons (`aws-devops.*`) that other AWS courses can reuse; the SAP-C03 course already does.
- 13 Security Specialty lessons that are also used here now end without a "next lesson" pointer, so they read right
  in both courses.

## 23 Dec 2026 (Microsoft Azure AI Apps and Agents Developer (AI-103) Exam Prep, CB19, wm-content #46, #319)

- New course **Microsoft Azure AI Apps and Agents Developer (AI-103) Exam Prep**, ₹149: 13 sections and 87 video
  lessons (about 6 hr 59 min), following the five domains of Microsoft's AI-103 study guide (AI-103 replaced
  AI-102).
  - Planning and managing Microsoft Foundry: projects, model deployments, keyless access with managed
    identities and Entra roles, guardrails, monitoring and evaluation.
  - Generative AI and agents: Foundry Agent Service and its tools, Foundry IQ knowledge with Azure AI Search, the
    agent object model and publishing to Microsoft 365 Copilot and Teams, and Microsoft Agent Framework.
  - Computer vision, text analysis and speech, and information extraction with Content Understanding.
  - 17 guided hands-on labs in the learner's own Azure subscription (Foundry portal and Python in Cloud Shell,
    keyless), each with cost notes and clean-up. 13 quizzes (130 questions).
  - 29 lessons are shared with other Azure, AI and GitHub courses. No video names a course.
- New AI-103 mock tests **Practice Exam 1** and **Practice Exam 2**: 50 questions each, weighted by domain like the
  real exam, for the new certification "Microsoft Certified: Azure AI Apps and Agents Developer Associate", which
  is linked from the course page (#319).
- Testing report: `docs/testing/cb19-azure-ai-103.md`.

## 23 Dec 2026 (AWS Certified Solutions Architect – Associate (SAA-C03) Exam Prep, CB21, wm-content #47)

- **AWS Certified Solutions Architect – Associate (SAA-C03) Exam Prep** is rebuilt for exam guide v1.1 and published
  at ₹149: 15 sections and 77 video lessons (about 8 hr 2 min).
  - It follows the four exam domains: secure, resilient, high-performing and cost-optimized architectures.
  - It covers IAM and multi-account security, VPC networking, EC2 and Auto Scaling, load balancers, Lambda and
    containers, SQS, SNS, EventBridge and Step Functions, S3, EBS, EFS and FSx, and RDS, Aurora, DynamoDB and
    ElastiCache.
  - It also covers Route 53 and CloudFront, disaster recovery, analytics, migration and cost optimization.
  - It has 13 guided labs in the learner's own AWS account and 15 quizzes (150 questions).
  - The old 191-lesson draft was replaced. Every enrolled learner keeps access.
- The SAA-C03 mock-test pack (3 × 65) was refreshed for current service names and facts after an independent review.
  It is linked to the course, and the certification page now shows the exam facts.
- 15 lessons are reused from other courses, and 34 new AWS lessons are written so other courses can reuse them. No
  video names a course.
- Testing report: `docs/testing/cb21-aws-saa-c03.md`.

## 23 Dec 2026 (Google Cloud Generative AI Leader Exam Prep, CB20, wm-content #42, #44)

- New course **Google Cloud Generative AI Leader Exam Prep**, ₹149: 14 sections and 59 video lessons (about 5 hours),
  following the four sections of Google's exam guide. No coding is needed.
  - It covers gen AI fundamentals, data and the ML lifecycle, and Google's models (Gemini, Gemma, Imagen and Veo).
  - It covers the 2026 product line-up: the Gemini app and Gems, Gemini Notebook, Gemini in Workspace, Gemini
    Enterprise, Agent Search, customer engagement, and Gemini Enterprise Agent Platform with Agent Studio.
  - It covers ways to improve model output (prompting, grounding, RAG, tuning) and business strategy, Secure AI
    (SAIF) and Responsible AI.
  - It has 10 guided hands-on labs (browser, document and one console lab with clean-up) and 14 quizzes
    (140 questions).
  - 17 lessons are shared with other AI and exam courses. No video names a course.
  - Lesson 1 and lab 1 are free previews.
- New mock tests **Generative AI Leader Practice Exam 1** and **Practice Exam 2**: 50 questions in 90 minutes each,
  weighted by domain like the real exam. They are linked from the course page ("Practice for Generative AI Leader"),
  and the certification page lists the exam's duration, question count, fee and delivery (#318).
- Fix: course durations just under a whole hour read like "4 hr 60 min". They now read "5 hr". Section badges and
  clock times ("0:60") had the same rounding flaw and are fixed too.
- Testing report: `docs/testing/cb20-gcp-genai-leader.md`.

## 23 Dec 2026 (LLMOps: Running AI in Production, CB14, wm-content #35)

- **LLMOps: Running AI in Production** is rebuilt from an empty Coming-soon shell: 10 sections and 46 video lessons
  (about 3 hr 32 min).
  - It covers where models run and how inference works (prefill, decode, KV cache, batching, quantization, GPU
    sizing).
  - It covers AI gateways with timeouts, retries, fallbacks and caching, plus prompts, model versions and output
    schemas as code.
  - It covers evaluation with LLM-as-judge and CI gates, and OpenTelemetry tracing with metrics, SLOs and incident
    response.
  - It covers token cost control, guardrails, the OWASP lists, AI supply-chain security (the 2026 LiteLLM
    compromises), governance (EU AI Act dates) and safe releases on Kubernetes.
  - It has 13 guided labs in a GitHub Codespace on small open models in Ollama, so no API key or cloud bill is
    needed, and 10 quizzes (100 questions).
  - 11 lessons are shared with other courses. No video names a course.
- Testing report: `docs/testing/cb14-llmops.md`.

## 23 Dec 2026 (AWS Certified Generative AI Developer - Professional (AIP-C01) Exam Prep, CB17, wm-content #36, #38)

- New course **AWS Certified Generative AI Developer - Professional (AIP-C01) Exam Prep**, ₹149: 16 sections and
  87 video lessons (about 6 hr 53 min), following the five domains of AWS's AIP-C01 exam guide.
  - It covers foundation model integration, data management and compliance (the Bedrock Converse API, model
    selection and resilience, embeddings and vector stores, Bedrock Knowledge Bases).
  - It covers implementation and integration (prompt management, Bedrock Flows, agents with Strands Agents and
    Amazon Bedrock AgentCore, MCP).
  - It covers AI safety, security and governance (Bedrock Guardrails, data privacy, CloudTrail and model
    invocation logging), plus cost and latency optimisation, monitoring, evaluation and troubleshooting.
  - It has 15 guided hands-on labs in the learner's own AWS account, each with cost notes and clean-up, and
    16 quizzes (160 questions).
  - 19 lessons are shared with other AWS and AI courses. No video names a course.
- New mock tests **AIP-C01 Practice Exam 1** and **Practice Exam 2**: 75 questions each, weighted by domain like the
  real exam. They are linked from the course page ("Practice for AIP-C01"), and the certification page now lists
  the exam's duration, question count, fee and delivery (wm-lms #289).
- Testing report: `docs/testing/cb17-aws-aip-c01.md`.

## 23 Dec 2026 (AWS Certified Developer – Associate (DVA-C03) Exam Prep rebuilt, CB23, wm-content #40, #315)

- **AWS Certified Developer – Associate (DVA-C03) Exam Prep** is rebuilt for the DVA-C03 exam (live since 1 Dec
  2026). It replaces the old 27-lesson course and is **published at ₹149**.
  - All 179 enrolled learners keep access to the new version at no charge (owner decision, BLUEPRINT v60).
  - The old structure was backed up before the replace.
- 13 sections with 71 video lessons:
  - Development with AWS services: SDKs, Lambda, API Gateway, messaging, streaming, DynamoDB, S3 and caching.
  - AI services and Kiro.
  - Security: IAM, Cognito, KMS, secrets, sensitive data and securing AI services.
  - Packaging, SAM, CDK, testing and CI/CD.
  - Logging, metrics, tracing, troubleshooting and optimisation.
  - Two final reviews.
- 47 new shared `aws-dev` lessons can be reused by the other AWS associate courses.
- 12 hands-on labs in the learner's own AWS account, each with a cost note and clean-up.
- 13 section quizzes (130 questions).
- New **DVA-C03 mock tests**: two 65-question practice exams weighted by domain (130 minutes, 72 % pass mark). The new
  AWS Certified Developer – Associate certification page links the course.
- No video names the course. Test report: `docs/testing/cb23-aws-dva.md`.

## 23 Dec 2026 (Google Cloud Agentic Architect labs on a current Gemini model, REV-FDE-04, wm-content #43)

- The **Google Cloud Professional Agentic Architect Exam Prep** labs and code examples now use **`gemini-3.8-flash`**
  (Google retired `gemini-2.5-flash` on 20 Oct 2026). Current Gemini models are offered at `global`, so the labs send
  model calls there and keep BigQuery, Cloud Run, Model Armor and evaluations in `us-central1`.
- "Agent Platform Studio" is now **Agent Studio**; the Agents CLI lesson and quiz use the real `-i` and `-y` flags; the
  Model Armor lesson and lab gained small corrections. Lesson videos are unchanged for now (REV-FDE-06).

## 23 Dec 2026 (Generative AI on AWS: Amazon Bedrock in Practice, CB16, wm-content #32, #314)

- New course **Generative AI on AWS: Amazon Bedrock in Practice**, published at ₹129. It replaces the Coming-soon shell
  with a hands-on Bedrock course that is current to December 2026.
- 10 sections with 49 video lessons, 15 of them shared with the AWS AI Practitioner and AI fundamentals courses:
  - Models and inference.
  - Calling Bedrock from code: the Converse API, streaming and tool use.
  - Prompt Management.
  - RAG with Managed Knowledge Bases.
  - Agents with Strands and the AgentCore harness (Bedrock Agents is now "Agents Classic").
  - Guardrails and Automated Reasoning.
  - Evaluations.
  - Security.
  - Cost and operations.
- 13 guided labs in the learner's own AWS account, building one help desk end to end. Each lab has a cost note and a
  clean-up step, and the last lab tears everything down.
- 10 section quizzes (100 questions).
- No video names the course. Test report: `docs/testing/cb16-bedrock.md`.

## 23 Dec 2026 (Forward Deployed Engineer path page, REV-FDE-05, PR #312)

- The **Forward Deployed Engineer** path page now says what you'll be able to do, who it's for and what you need
  before you start, and answers six questions (what an FDE does, course order, is it for beginners, what you can
  show employers, certification, Premium).
- The courses are grouped in a clearer order: **Optional: new to AI** (AI for Beginners) → **Build AI products**
  (AI Builder) → **Deploy them anywhere** (Docker, AWS Foundation, Google Cloud Agentic Architect) → **Work with
  customers** (Working With Customers: The FDE's Playbook).
- New admin script `update_learning_path` sets a path's page text and order from a file (dry run first).

## 23 Dec 2026 (Azure AI Fundamentals (AI-901) Exam Prep, CB18, wm-content #33, #285)

- New course **Azure AI Fundamentals (AI-901) Exam Prep**, published at ₹149. It replaces the Coming-soon shell with
  content for the current AI-901 exam (skills measured as of 15 Apr 2026, which replaced AI-900 in 2026).
- 11 sections with 57 video lessons:
  - AI concepts: generative models, tokens, choosing and configuring a model, AI workloads and responsible AI.
  - Microsoft Foundry hands-on: prompts and the Foundry SDK in Python, agents with tools and knowledge, Azure Language,
    Azure Speech and Voice Live, multimodal and image generation models, and Content Understanding for documents,
    images, audio and video.
  - Exam strategy.
- 13 guided labs in the learner's own Azure subscription (Foundry portal and Python in Cloud Shell, each with a cost
  note and clean-up), and 11 quizzes with 110 questions.
- The AI-901 mock tests were rewritten for the current skills: two practice exams of 45 questions, by domain weight.
  The course is linked to the certification.
- Report: `docs/testing/cb18-azure-ai-901.md`.

## 23 Dec 2026 (Working With Customers: The Forward Deployed Engineer's Playbook, CB15, wm-content #34)

- New course **Working With Customers: The Forward Deployed Engineer's Playbook**: 10 sections and 44 video lessons
  on the customer half of the Forward Deployed Engineer job: discovery calls and problem statements, scoping a pilot
  with baselines, success metrics and kill criteria, working in a customer's environment (access, data handling,
  security reviews), integrating with customer systems (APIs, webhooks, OAuth, SQL, tools and MCP with least
  privilege), evaluations on the customer's own examples, debugging and incident communication, demos, executive
  updates, the business case and readout, handover and the product feedback loop, then a capstone and FDE interview
  practice. 10 section quizzes (100 questions) and 15 practical labs that run one fictional engagement from first call
  to handover, including a SQL lab on a sample database. 12 lessons are shared with the library. Live at ₹129, with
  the launch email sent to its waitlist.

## 23 Dec 2026 (Pricing page and Premium wording, SR-01..02, PR #260)

- **The Pricing page now shows what we actually sell**: Premium (₹499/month or ₹2,999/year), one course (pay once),
  one mock test (₹199, pay once) and what's free. The old 7-day trial and ₹800 Standard plan cards are gone.
- **Premium's price reads the same everywhere**: "₹499/month" on every upgrade prompt, the header and the share
  image (previously "₹499 / 30 days" on some pages).

## 23 Dec 2026 (Website review, P9-05, PR #260)

- Review of the live site with what to fix, cut and polish: `docs/reviews/2026-12-22-site-review.md` (owner picks
  what gets built).

## 23 Dec 2026 (Checkout: Razorpay timeouts, RZ-01, #301)

- Buying a course, Premium pass or mock-test pack no longer fails with a generic error when Razorpay is slow. The
  site tries again (up to three times in about 24 seconds, without ever creating a second order for one checkout)
  and, if Razorpay still doesn't answer, shows **"Payment service is slow, please try again."** Nobody is charged
  in that case.
- Cause of the "ReadTimeout on POST /api/orders" alerts (7 times, 14-23 Dec): the site waited 20 seconds for
  Razorpay to create the order and then gave up without trying again; most likely it was reusing a connection that
  had sat idle for minutes and been silently dropped by the network, so no answer could ever come. While it waited, other visitors' requests on the same server worker
  were held up too. Idle connections are now replaced, waits are shorter, and the wait no longer blocks the server.
- New read-only admin script `payment_reconcile_check`: lists payments taken at Razorpay that didn't turn into a
  paid order or enrolment on the site (counts and dates only).

## 23 Dec 2026 (Certified Argo Project Associate (CAPA) Exam Prep, CB9, wm-content #25)

- New course **Certified Argo Project Associate (CAPA) Exam Prep**, live at ₹149: 11 sections and 54 video lessons
  on the four exam domains (Argo Workflows, Argo CD, Argo Rollouts and Argo Events), with 11 section quizzes
  (110 questions) and 17 free hands-on labs on a local kind cluster or a GitHub Codespace. Its first lesson and first
  lab are free previews.
- New certification page **Certified Argo Project Associate (CAPA)**, with two 60-question practice exams weighted
  like the real exam (90 minutes), each answer explained with links to the official docs. They're included in Premium.

## 23 Dec 2026 (HashiCorp Vault Associate Exam Prep, CB10, wm-content #30)

- New course **HashiCorp Vault Associate Exam Prep**, ₹149 or with Premium: 11 sections and 60 video lessons
  (4 h 33 min) following the nine objectives of the Vault Associate (003) exam: Vault architecture, seal and unseal,
  auth methods and identity, policies, tokens and leases, KV and dynamic secrets, encryption as a service with
  transit, deployment and replication, Vault Agent and the Vault Secrets Operator, and exam strategy.
- 20 hands-on labs on your own computer at no cost (a Vault dev server in Docker or a free GitHub Codespace), and
  11 section quizzes (110 questions). The first lesson and the first lab are free previews.
- Two 54-question practice exams for the certification, linked from the certification page.

## 23 Dec 2026 (Linux Foundation Certified System Administrator (LFCS) Exam Prep, CB4, wm-content #27)

- New course **Linux Foundation Certified System Administrator (LFCS) Exam Prep**, ₹149 or with Premium: 12 sections
  and 66 video lessons covering the five official domains (Operations Deployment, Networking, Storage, Essential
  Commands, Users and Groups) on both Ubuntu and Red Hat-family systems: systemd, packages, containers with Podman,
  networking and nftables, LVM, RAID, NFS and quotas, SELinux, users, sudo and PAM, and exam strategy.
- 25 hands-on labs written as exam-style tasks on your own two Ubuntu VMs (Multipass) plus a Rocky Linux VM, at no
  cost, and 12 section quizzes (120 questions). The first lesson and the first lab are free previews.
- Two 40-question practice exams for the certification (120 minutes, 67% to pass), weighted by domain and linked
  from the certification page.

## 23 Dec 2026 (Google Cloud Professional Cloud DevOps Engineer Exam Prep, CB11, wm-content #28)

- New course **Google Cloud Professional Cloud DevOps Engineer Exam Prep**, ₹149 or with Premium: 14 sections and
  63 video lessons following the new exam guide (November 2026). It covers organizations and IAM, infrastructure as
  code, Cloud Build and Artifact Registry, Cloud Deploy with canary rollouts, secrets and a secure supply chain,
  SLOs and error budgets, incidents, logs, metrics, alerts and traces, troubleshooting, cost, and exam strategy.
- 18 hands-on labs in your own Google Cloud project, each with a cost note and clean-up steps, plus 14 section
  quizzes (140 questions). The first lesson and the first lab are free previews.
- Two 50-question practice exams for the certification, linked from the certification page.

## 23 Dec 2026 (AI Automation With n8n (No Code), CB12, wm-content #21)

- New course **AI Automation With n8n (No Code)**, ₹129 or with Premium: 10 sections and 47 lessons for people who don't write code.
  It covers how n8n workflows, triggers and data work, connecting email, Google Sheets, Slack, Telegram and web APIs,
  and adding AI: sorting and extracting, summaries and replies, AI agents with tools and memory, answers from your
  own documents (RAG), MCP, human approval, guardrails, error handling, evaluations, costs and running n8n safely.
- 22 hands-on labs in your own n8n, at no cost: self-hosted in Docker or on the n8n Cloud free trial. Together they
  build one AI request desk, and they show how to keep API keys out of shared workflows. There are also 10 section
  quizzes (100 questions).
- Up to date with n8n 3.x: removed legacy nodes, autosave and Publish, Agents (Preview), the Guardrails node, human
  review for tools, MCP, evaluations and data tables.

## 23 Dec 2026 (Cloud and DevOps Interview Prep, CB6, wm-content #23)

- New course **Cloud and DevOps Interview Prep: Resume, Projects and Interviews**, live at ₹129. It has 10 sections
  and 45 video lessons on what cloud, DevOps and SRE interviewers in India and abroad look for, and how to show it:
  roles and job descriptions, a resume that gets past the first screen, LinkedIn and GitHub profiles, referrals,
  portfolio projects you build and publish yourself, technical fundamentals, troubleshooting scenarios, system
  design basics, behavioural questions, the HR round and the offer.
  - It has 10 section quizzes (100 questions) and 18 hands-on labs in your own GitHub account: a career kit, a
    profile README, a GitHub Pages portfolio site and a small app with tests, a Docker image, CI, Terraform and
    Prometheus/Grafana monitoring, all in Codespaces.

## 23 Dec 2026 (Free previews for every course; no "free" on paid courses, #290, #293)

- The first lesson and the first lab of every course are now **free previews**: anyone can open them without an
  account or a purchase once the course is published. New courses get them when they are imported or published.
  A Coming-soon course's previews stay locked until it launches (before, they could be opened by their address).
- Paid courses no longer call themselves free: AI for Beginners, Prompting for Professionals and AI Builder first,
  then every paid course (descriptions, page lists, search titles and descriptions, the "Free Course Intro" title).
  "Free" about other things (a free GitHub account, the free tiers of ChatGPT, the free readiness check) stays.
- The welcome and course-launch emails, the new-course notification, the email footer, the app description, the
  notification and "Notify me" boxes, the mock-test course cards and the LinkedIn share text no longer say every
  course is free.

## 23 Dec 2026 (GitHub Administration (GH-100) Exam Prep, CB8, wm-content #26)

- New course **GitHub Administration (GH-100) Exam Prep**, ₹149: 15 sections and 79 lessons following the five
  domains of Microsoft's GH-100 study guide.
  - It covers identities and access (SAML SSO, SCIM, Enterprise Managed Users), the enterprise environment
    (GitHub Enterprise Cloud and Server, licensing, support), secure development and compliance (rulesets,
    GitHub Advanced Security, tokens and apps, the audit log), GitHub Actions policies, runners and secrets, and
    monitoring and cost.
  - It has 15 section quizzes and 21 hands-on labs in a free GitHub organization you own. Steps that need GitHub
    Enterprise Cloud are marked optional.
- New mock tests **GitHub Administration (GH-100)**: two 60-question practice exams weighted like the real exam
  (100 minutes, 70% to pass), each answer explained with links to GitHub's documentation. They're included in
  Premium.

## 23 Dec 2026 (AWS Certified Security – Specialty Exam Prep, CB5, wm-content #29)

- New course **AWS Certified Security – Specialty (SCS-C03) Exam Prep**, live at ₹149. It has 14 sections and
  86 video lessons that follow the six SCS-C03 domains: detection, incident response, infrastructure security,
  identity and access management, data protection, and security foundations and governance. It covers IAM policy
  evaluation, IAM Identity Center, Organizations, SCPs and RCPs, CloudTrail, GuardDuty, Security Hub, incident
  response runbooks, AWS WAF and Shield, network firewalls, Amazon Inspector, Session Manager, KMS, CloudHSM, S3
  Object Lock, Secrets Manager and securing generative AI apps.
- It has 14 section quizzes and 22 short labs in the learner's own AWS account, each with a cost note and clean-up.
- It links to the SCS-C03 mock tests (two 65-question practice exams), which are included in Premium.
- It was checked against AWS as of December 2026: CloudTrail Lake and Audit Manager are closed to new customers and
  CodeGuru Security has reached end of support, and the lessons say so.

## 23 Dec 2026 (AI Coding Assistants for Engineers, CB13, wm-content #22)

- New course **AI Coding Assistants for Engineers**, live at ₹129: 9 sections and 35 video lessons on using AI
  coding assistants well in real engineering work. It covers context and project instruction files (AGENTS.md,
  CLAUDE.md, Copilot instructions), prompting with a plan, agents in the IDE and the terminal with safe permissions,
  MCP and reusable skills, and reviewing, testing, debugging and securing AI-written code. It also covers team
  adoption and a capstone. It is vendor-neutral, with GitHub Copilot, Claude Code, OpenAI Codex and Grok Build
  (formerly Cursor), and was checked against the tools as they are in December 2026. It has 9 section quizzes
  (90 questions) and 11 hands-on labs in a GitHub Codespace on one sample Python repository, using GitHub Copilot
  Free and Copilot CLI. 8 lessons are shared with the AI library courses.

## 23 Dec 2026 (Old courses off YouTube, P8-27, part 1)

- Admin scripts `claim_youtube_lessons` and `restore_youtube_lessons`: a lesson that plays a YouTube video can now
  take a Blob video from the video pipeline (the YouTube video plays until the new one is attached), and can be put
  back to its YouTube video. They print lesson ids and a fingerprint, never video links. First use: the old
  AI for Beginners, Prompting for Professionals, AI Builder, AWS Foundation and Docker lessons, re-rendered from their
  own source with WebMagic branding.

## 23 Dec 2026 (Prometheus Certified Associate (PCA) Exam Prep is live, CB7)

- **Prometheus Certified Associate (PCA) Exam Prep** is published at **₹149** (or with Premium). All 61 lessons have
  their videos. The first lesson and the first lab are free previews. People on the waitlist got the launch email
  and push. Test report: `docs/testing/cb7-prometheus-pca.md`.

## 23 Dec 2026 (Prometheus Certified Associate (PCA) Exam Prep, CB7, wm-content #31)

- New course **Prometheus Certified Associate (PCA) Exam Prep**: 12 sections and 61 lessons covering the five exam
  domains (observability concepts, Prometheus fundamentals, PromQL, instrumentation and exporters, alerting and
  dashboarding) on Prometheus 3. It also has 12 section quizzes and 10 free hands-on labs on one Docker Compose
  stack (Prometheus, node exporter, Grafana, a small instrumented app, blackbox exporter, Pushgateway, Alertmanager)
  that run in a Codespace or on your own computer. It starts as Coming soon while its videos render.
- New mock tests **Prometheus Certified Associate (PCA)**: two 60-question practice exams weighted like the real
  exam (90 minutes, 75% to pass), each answer explained with links to the official docs.

## 23 Dec 2026 (AWS Certified Security – Specialty mock tests, CB5-08)

- **Mock tests for AWS Certified Security – Specialty (SCS-C03)**: two 65-question practice exams in 170 minutes,
  split across the six exam domains by their official weights (detection, incident response, infrastructure
  security, identity and access management, data protection, and security foundations and governance). Each has
  scenario questions with one or more correct answers, explained answers and links to the AWS documentation.
  Pass mark 75%, matching AWS's 750 of 1,000. They're included in Premium.
- The pack creates the certification page "AWS Certified Security – Specialty" and links it to the course
  `aws-certified-security-specialty-exam-prep`, which arrives as Coming soon.

## 23 Dec 2026 (Real product logos in lesson videos, P10-45, renderer PR #86)

- Lesson videos now show the **real logo** of the products they teach: on the lesson's title card, beside bullets
  that name a product, on diagram boxes and on comparison headings. Every logo is an official file (AWS, Azure and
  Google Cloud icon kits, CNCF project artwork, vendor marks), never drawn (owner, 22 Dec).
- 430 products are covered, from Amazon S3, Cloud Run and Azure Key Vault to Kubernetes, Prometheus, Argo, Vault,
  Terraform, GitHub Actions, Copilot, Docker, Linux distributions, n8n and Claude. Products without an official
  file (OpenAI/ChatGPT, Entra ID, Kustomize and a few more) show no logo.
- Existing lesson scripts need no edits: videos rendered from now on pick logos up automatically (about half of
  today's lessons gain at least one).

## 22 Dec 2026 (Learning path page wording, REV-FDE-02, PR #257)

- Learning path pages with several courses now say **"N learners in these courses"** instead of "N students
  enrolled": the number has always been the learners of the path's courses, not people who started the track.
- On phones, the price tile under a path says **"course 1"** (or the first available course) instead of "price",
  so a ₹75 first course no longer reads as the price of the whole track.
- "Sign in to start this track" brings you straight back to the path after logging in.
- Review of the Forward Deployed Engineer path: `docs/reviews/2026-12-22-fde-learning-path.md`.

## 22 Dec 2026 (Buy one mock test alongside Premium, MT-01..03, PR #255)

- **Mock tests can be bought one at a time again, next to Premium.** Under **Get Premium** on a mock test page,
  **Buy just this mock test · ₹199** unlocks that certification's full exams and every explanation for good (the
  AI tutor and study plan stay Premium). The course and lesson "Practice for …" card links to it.
- Every pack costs **₹199** (owner's decision). **Admin → Mock Tests** shows the price again while Premium is on,
  with a **Sold alone** switch per pack.
- Payment safety: confirming a payment now checks that it belongs to that order (course, mock-test and Premium
  checkouts), and a repeat confirmation does nothing. Opening checkout twice for the same pack reuses the open order.

## 22 Dec 2026 (Next lesson from the video player, in full screen too, VP-01, PR #236)

- **Go to the next lesson without leaving full screen.** The lesson video player has a **Next** button (top right of
  the video on phones) and **Shift + N**. In a video's last 15 seconds and at the end, an **Up next** card names the
  next lesson, lab or quiz with a **Play next** button. Going next from full screen opens the next video in full
  screen and starts it; when the browser won't allow that, a **Continue in full screen** button appears on the new
  video. Labs with videos have it too.
- The course's last item shows no Next. A next lesson that needs enrollment shows a lock and **Enroll to unlock**,
  and opens the usual "Enrollment required" page.
- **iPhone:** Safari's full screen there is Apple's own player, where site buttons can't show. At the end of a video
  the player now leaves full screen so the Up next card is right there, and once it has ended the lock-screen /
  Control Center "next" button opens the next lesson.

## 22 Dec 2026 (AWS Certified AI Practitioner course build, CB3-03..08)

- New course content for **AWS Certified AI Practitioner (AIF-C01) Exam Prep**: 13 sections, 75 lessons, 16 labs,
  13 quizzes, imported Coming soon (wm-content #18). All 75 lessons have their English video, and none names a course.
- AIF-C01 mock tests: two practice exams of 65 questions each, linked to the course (wm-lms #235); the course and lesson
  pages show the practice card. Published on 22 Dec at ₹149 (owner's choice), with the launch announcement to the waitlist.
- Mock-test import: packs can now list `link_courses`; `import_mock_tests` links those courses to the certification
  (stage "Exam prep") when they aren't linked yet, so the course and lesson pages show the mock-test card. It never
  removes or reorders a link (docs/mock-tests.md).

## 22 Dec 2026 (Google Cloud Professional Agentic Architect mock tests, CB2-11..14)

- **Mock tests for Google Cloud Professional Agentic Architect**: two 60-question practice exams that follow the
  exam's five sections and weights, scenario questions with explained answers and links to the official docs,
  plus the free 15-question readiness check. The course page and its lessons now recommend them ("Practice for
  the exam"); they're included in Premium.
- The pack page's "About the exam" shows the exam facts from Google's certification page (2 hours, 50 to 60
  questions, USD 200, then hands-on labs).

## 22 Dec 2026 (No video names a course, P10-41, P10-43)

- **No lesson video names a course any more.** The Google Cloud Professional Agentic Architect course reused
  lessons whose videos were made for GH-200, GH-300 and DevSecOps, and showed those course names on the title card
  and in "Keep going with…". Owner decision: no video names a course; the lesson page already does. Every video
  now opens with just the lesson title and closes with "See you in the next lesson". All existing videos are being
  re-rendered, the GCP Agentic Architect course first.
- **Admin script `rerender_video_lessons`** (Actions → Run a course setup script): lets the video pipeline replace
  its own videos at any age, by lesson id, `--course <slug>` or `--all`. Dry run by default, `--apply` to save.

## 22 Dec 2026 (Course pages for search engines, SEO-01..05, PR #228)

- **robots.txt always points at the sitemap.** If the text in Website & SEO has no `Sitemap:` line, the site adds
  `Sitemap: https://webmagicinformatica.com/sitemap.xml`.
- **Descriptions no longer stop mid-sentence** ("…security and cost. 42…"). A description over 160 characters is
  cut after its last full sentence that fits, or at a whole word with "…" when that sentence would leave it
  under 80 characters.
- **Course pages describe themselves better to search engines**: the full description, image, language, price
  and whether it is free, online and self-paced, and how many hours it takes; plus the trail Home › Courses ›
  course. (Google stopped showing course rich results in 2025; Bing and AI search still read this.)
- **Azure Foundation** is described for what people search: "Azure Course with Hands-On Labs", with a 152-character description that mentions the AZ-104 exam (wm-content #15).

## 22 Dec 2026 (Google Cloud Professional Agentic Architect Exam Prep is live, CB2-10)

- **Google Cloud Professional Agentic Architect Exam Prep is published at ₹149**: 53 video lessons, 17 short labs
  in your own Google Cloud project and 10 quizzes (100 questions). Everyone on its "Notify me" list got the launch
  email.

## 22 Dec 2026 (New course content: Google Cloud Professional Agentic Architect Exam Prep, CB2)

- **The Google Cloud Professional Agentic Architect Exam Prep course page now shows its full curriculum**:
  10 sections that follow the official exam domains, 53 lessons, 17 short labs in your own Google Cloud project
  (each with clean-up steps) and 10 quizzes with explained answers. It stays **Coming soon** while its videos
  render; "Notify me" still works.

## 21 Dec 2026 (Homepage course cards, P10-28, PR #223)

- **Homepage course cards show their size as four small stats**: lessons, labs, quizzes and hours, each a number
  over a short label. The single line "43 lessons · 20 labs · 9 quizzes · 10 h" wrapped onto two lines on a card;
  the tool logos sit next to the category now.

## 20 Dec 2026 (Labs and quizzes count toward progress, P10-22, P10-25, P10-26, PR #222)

- **Labs can be marked done.** Each lab ends with a **Finished this lab?** box and a **Complete & continue**
  button (or press M), like lessons; the sidebar ticks the lab and the title shows **Done**.
- **Course progress counts lessons, labs and quizzes.** A quiz counts once passed in exam mode (not practice).
  The percentage on the learn page, My Learning, the dashboard, learning paths, certification tracks, the admin
  learner view and course analytics all use the same rule; section headers read "3/6 done" over all items.
- **Certificates need every lesson, lab and quiz** from now on. Already issued certificates stay valid. Marking
  the last lab done or passing the last quiz now issues the certificate.
- **Course sizes read "12 lessons · 5 labs · 3 quizzes"** on course cards, the course page, the homepage rail,
  the Learn menu, paths and certification tracks, dashboard suggestions and the share image.

## 20 Dec 2026 (Deploys fail loudly)

- The server's disk filled up, so deploys since about 08:40 UTC failed to restart the site while still reporting
  success. Deploys now stop with a clear error when the disk has under 1.5 GB free, and check that the site really
  runs the new version. Server diagnostics also lists the biggest folders.

## 20 Dec 2026 (Long inline code wraps on phones)

- Long inline code and link text in lessons, labs and quizzes (paths, URLs, OIDC subjects) now wraps instead of
  making the page wider than a phone screen. Code blocks still scroll sideways as before.

## 20 Dec 2026 (Tool icons)

- The "Apply course images" workflow now also sets tool icons: `ops/tool-icons/<tool-slug>.svg` is uploaded to
  Blob storage and set as that tool's icon (tools only, not certifications), with the old value printed first as a
  backup. It fixes the 21 tools on the Linux, GitHub exam-prep and DevSecOps pages that showed a plain letter (#215, #216).

## 20 Dec 2026 (Course prices and launches by script)

- New admin script `set_course_price_and_publish`: sets prices and publishes Coming-soon courses with the usual
  launch email to the "Notify me" list and the new-course push (once per course). Dry run first.

## 20 Dec 2026 (Renderer sync, P10-13)

- **Lesson video scripts now reach the video renderer by themselves.** When a course's lessons are loaded into the
  site from `wm-content`, its English and Hindi scripts become the renderer's job files in one pull request, only
  for lessons that still need a video; nothing is written by hand and unchanged scripts change nothing
  (wm-content #8, #9; renderer #42).
- The content library's lesson-id list (`/ids`) also says which lessons already have their English video, a Hindi
  track and a pipeline claim (#208).
- **Linux: Zero to Pro is queued for its videos**: 37 English and 38 Hindi videos (one lesson, shared with the
  DevSecOps course, already has its English video), rendered 30 a day by the daily run over about three days. The
  course stays Coming soon; publishing stays with the owner.

## 19 Dec 2026 (One lesson, many courses, P10-12)

- **A lesson shared by several courses is now one lesson on the site** (owner decision, 19 Dec): the Git, GitHub
  and DevOps courses link the same lesson instead of keeping their own copies, so it gets one video, one Hindi
  track and one fix. Copies made by earlier imports are merged into it when only one of them has a video
  (nothing with learner records or a video is deleted, and live courses lose nothing). 145 copies already have
  their own video, so they stay until the owner picks which video to keep (Y-35).
- A fix to a shared lesson in `wm-content` now reaches every course that uses it.
- A shared lesson has one length everywhere: the library's. 15 course-specific lengths (each one minute off) were
  removed in `wm-content`, whose checks now warn about any new one.

## 19 Dec 2026 (Linux: Zero to Pro, CB1)

- **Linux: Zero to Pro is fully written and on its course page** (still Coming soon). It has 10 sections, 38 lessons
  with notes, 26 hands-on labs (a free GitHub Codespace first, then the learner's own Ubuntu server in Multipass)
  and 10 quizzes with 100 explained questions. Every lesson has an English and a Hindi video script ready to
  render. The 25 old placeholder lessons are gone; the old structure was backed up first. Videos follow once the
  renderer sync (P10-13) is in; publishing is the owner's call (wm-content #5).
- Content imports can now remove what a Coming-soon course no longer has, on a manual run for one course, after a
  dry run (wm-content #6).

## 19 Dec 2026 (Content library import, P10-11)

- **Courses can be loaded from the new `wm-content` repository through the API**, without a website deploy: a
  dry run first that changes nothing, then the real import (new courses arrive as Coming soon). It uses its own
  token, made and revoked in **Settings → Integrations → Content import**; the video pipeline's token can't
  import content, and the content token can't change published, draft or archived courses.
- Requests to the API are capped in size (10 MB; 25 MB for course imports), so an oversized request can't slow the
  site down (P10-07).
- **The website repository no longer holds course content** (P10-11 done): outlines, lessons, the course generator
  and its workflow now live only in `wm-content`, so content changes never rebuild or redeploy the site.
- **Published courses update from `wm-content` too** (owner decision, 19 Dec): a merge there adds and edits
  lessons, labs and quizzes of live courses, Azure Foundation included, but never removes anything or touches
  learner progress. Draft and archived courses are still left alone.
- `wm-content` loads its courses itself: a pull request shows a dry run of the courses it touches, and a merge imports
  them (wm-content #2; it waits for the owner's `LMS_CONTENT_TOKEN` secret, Y-34).
- Lab steps with code under them show that code again (P10-05, wm-content #3): in the 7 Coming-soon Git, GitHub
  and DevOps courses, 92 labs and 6 lessons had code blocks that rendered as plain text with the HTML removed. The
  fix reaches the site with the first content import.
- The Docker for Beginners rebuild script now refuses, changing nothing, when learners have progress, notes or quiz
  attempts on the lessons it would delete (P10-06).
- The website now deploys only when its code changes; docs-only changes don't rebuild it (a manual deploy is
  still one click in GitHub Actions).

## 19 Dec 2026 (Safer lesson content, Phase 10a)

- **Lesson, lab and course text is cleaned every time it is saved** (P10-01): anything that could run code in a
  learner's browser (scripts, hidden event handlers, unsafe links, embeds from unknown sites) is removed; normal
  formatting, pictures, code blocks and YouTube/Vimeo embeds stay. An admin script cleans what was saved before.
- **Lessons and labs keep a stable key** (P10-02): re-importing a course matches them by key, so renaming or moving
  a lesson keeps its id, learner progress and video. Importers never delete a lesson or lab that has a video.
- The database tests now run on every pull request (P10-03), and the renderer refuses commits carrying an internal
  server name (P10-04, renderer #36).

## 15 Dec 2026 (Lab walkthrough videos)

- **Labs can have their own walkthrough video, in English and Hindi** (P9-30): the video pipeline uploads a lab's
  recording like a lesson's, and the lab page plays it in the site's player with captions, chapters and the
  EN / हि switch, above the written steps. Only learners who can open the lab see it.
- Saving a lesson in the editor no longer breaks its pipeline video (it kept playing only through a signed link,
  which the save switched off); removing a lab's video also removes its Hindi version.

## 15 Dec 2026 (Azure Foundation: short labs)

- **Azure Foundation labs are short and sit between lessons** (P9-29): the 16 long labs (25-75 minutes) are now
  42 labs of 8-20 minutes, each right after the lesson it practises, the same portal steps and checks. The old
  labs are deleted (owner, 15 Dec). Each short lab is one screen session, ready to be recorded in English and Hindi.

## 14 Dec 2026 (Short labs between lessons)

- **Labs are short and sit between lessons** (P9-28, owner feedback): instead of one 25-90 minute lab at the end
  of each section, a section now has 2 to 5 labs of 10-15 minutes, each right after the lesson it practises,
  building on each other toward the same goal. The 7 written courses go from 70 long labs to 217 short ones;
  final-project labs come in 5 parts after the project brief. The importer places labs by `after_lesson`, and
  the generator writes future courses this way.

## 14 Dec 2026 (Six more courses written; videos queued)

- Six courses written with the Claude API and live as **Coming soon** with full outlines, notes, quizzes and
  labs: Git and GitHub: Zero to Pro, GitHub Foundations (GH-900), GitHub Actions (GH-200), GitHub Copilot
  (GH-300), DevSecOps: Secure the Pipeline and GitHub Advanced Security (GH-500) (#168–#173).
- Video jobs for these and the CI/CD course (429 lessons) sent to the renderer (renderer #14).
- The API spend limit stopped the rest; `docs/curriculum-resume.md` lists the 50 pending courses and how to
  resume, with the driver `tools/curriculum/wave.py`.

## 14 Dec 2026 (Course import: clear old progress on replace)

- **`import_course_outline --replace --clear-progress`** (P9-25): when an old course is replaced by a newly
  generated one, learner lesson progress on lessons that no longer exist is saved in the backup and then
  cleared, instead of blocking the import. Notes, bookmarks, quiz attempts and other learner records still
  block it. Progress on a lesson that is also linked from another course is kept, like the lesson. Used for
  CI/CD with GitHub Actions, where 17 progress rows pointed at the old bootcamp lessons.

## 13 Dec 2026 (Coming-soon courses show their full plan)

- **Coming-soon course pages** now read like a real course before launch: a strip with the sections, lessons,
  planned length, labs and quizzes. On every course page, lessons and labs now show their length and each section says what's inside
  ("5 lessons · 1 lab"); and the "This course includes" list counts planned lessons instead of calling them
  readings. (P9-21)
- **New admin script `import_course_outline`** (P9-21): puts a course written by the new Curriculum workflow
  (the Claude API course generator, which lives in this private repository) on the site as Coming soon, with its full outline, notes, quizzes and labs. Safe to re-run; never
  changes a published course's status; `--replace` backs up first and refuses when learners have progress on what
  it would remove.
- Repository tidy-up: 150 Python wheel files committed to the root by mistake in #162 are removed.

## 13 Dec 2026 (Azure Foundation, complete course page)

- **Azure Foundation** (P9-15) now has what the other courses have: a cover image, skills with Azure service
  icons, highlights, who it's for, prerequisites and what you'll learn, a free first lesson, a **10-question quiz
  after every section**, and **guided labs in your own free Azure account** (Cloud Shell, with a cost note and a
  clean-up step in each). PR #162.

## 13 Dec 2026 (Hindi videos)

- **Lessons in Hindi** (P9-04). The video player gets a language button (**EN / हि**) on lessons that have a Hindi
  version: the same lesson with Hindi narration and captions, carrying on from the same point. Hindi videos are made
  by the daily video run once a lesson's English video is live; the first one is a sample for review. PR #160.

## 13 Dec 2026 (Premium includes every course)

- **Premium now includes every course** (P9-02). Members can open any course marked "Included in Premium" (all of
  them by default); it shows in My Learning with a Premium tag and keeps progress. When Premium ends those courses
  lock until renewal; buying the course keeps it for good, with progress kept. PR #158.
- **"Premium is better value" before buying a course** (P9-08). Buy or Add to cart on a course page first shows the
  course price next to Premium, with "Buy just this course" or "Get Premium". The course page also has an "Every
  course with Premium" card, and a "Renew Premium" box if a member's Premium has ended. PR #158.
- **Plan renamed "Premium", new prices** (P9-07): ₹499 a month and ₹2,999 a year (existing passes keep their dates).
  The Premium page no longer offers the 30-day pass when monthly auto-pay is available. PR #158.
- **Premium explained properly** (P9-09). The Premium page has a "Premium includes" list led by "Every course
  included", and the homepage Premium section leads with the courses. Prices show as ₹2,999 everywhere. PR #158.

## 13 Dec 2026 (captions)

- **Captions start off** (P9-03). The video player's CC is off until a learner turns it on, and that choice is
  remembered. Course videos no longer have captions drawn into the picture (renderer #8); the Azure Foundation videos
  are being made again without them. PR #157.

## 13 Dec 2026 (menu)

- **Simpler menu** (P9-06). "Premium" in the top menu is now a plain **Pricing** link, shown to everyone while Premium
  is on sale; Mock tests is no longer a top menu item (still under Learn → Certifications). The Learn menu's offer
  card is titled "Premium" and lists "Every course included" first. PR #156.

## 13 Dec 2026 (no YouTube promotions)

- **No more "free videos on YouTube"** (P9-01). Removed the YouTube link from the instructor card (course page and
  lesson, quiz and lab sidebars), the first-lesson and certificate prompts, the cards on the Certificates page and the
  dashboard, the "Free lessons on YouTube" button on the courses-paused home, and the YouTube link field in Admin →
  Website & SEO → Homepage. "Complete & continue" on a learner's first lesson now moves straight on. PR #155.

## 13 Dec 2026 (video player)

- **No watermark on videos** (P8-29). The faint email over the video is gone. PR #153.
- **Our own video player** (P8-25). Lesson videos stored on our servers now play in a player built for the site
  instead of the browser's plain one: a progress bar with chapters, speed, captions, picture-in-picture, keyboard
  shortcuts, double-tap to skip on phones, and it remembers where you stopped. The learner's email shows faintly over
  the video and there's no download button. The video pipeline can now upload a chapters file with each video.
  YouTube lessons are unchanged. PR #152.

## 13 Dec 2026 (video pipeline)

- **Video pipeline** (Phase 8d). **Settings → AI course studio → Video pipeline** creates a token for an outside
  pipeline (a scheduled Claude session plus a GitHub Actions renderer) that gives text-only lessons a narrated video,
  on the site from Blob storage and then on YouTube, and writes outlines for empty coming-soon courses. It doesn't use
  the Azure credit, works while the studio is off, can't publish anything and never touches a lesson that already has
  a video. The card shows progress and lets you choose which courses go first. PR #151.

## 13 Dec 2026 (later)

- **AI tools are easier to find** (P8-17). While the AI course studio is switched off, the course editor's
  Curriculum tab shows admins a card saying so, with a link to turn it on in Settings. PR #150.

- **AI in the course editor** (P8-11, P8-12).
  - The AI tools now sit in the screens you already use; the separate studio page is gone, and its settings are
    under **Settings → AI course studio**.
  - **New course → Start with AI** writes a course from a topic.
  - On any course, **Fill empty lessons with AI** and **Add section with AI** work from the Curriculum tab. On a
    published course, new lessons appear only once written.
  - Each lesson's AI panel offers **Write with AI**, **Improve** (you keep or discard the AI's version) and **Make
    video** (narration from the lesson's own text).
  - A banner and per-lesson badges show progress.
- **AI for learning paths and certification tracks** (P8-14, P8-15).
  - **Start with AI** from a goal picks your existing courses in order with stages, writes the copy and lists the
    missing courses. **Create with AI** on a missing course starts it, and it joins the path when approved.
  - **Improve with AI** compares the current and suggested text field by field.
  - **Exam domains → Map with AI** shows which lessons cover each exam domain.
- **Safer descriptions.** Path and certification descriptions are now cleaned of scripts and unsafe links
  whenever they're saved.
- PR #149.

## 13 Dec 2026

- **AI course studio** (P8-01..05). **Learning → Courses → New course with AI**: type a topic, check and edit the
  outline, approve, and the studio writes a draft course. Each lesson gets a narration script (reviewed and
  fixed), reading notes and a quiz; each lab gets a guide. Writing runs on GPT-5.5 and gpt-4.1-mini in the
  Azure OpenAI resource, paid by the monthly Azure credit: about ₹26 a lesson and ₹1,000 a 30-lesson course.
  Spending limits per billing period and day pause the work instead of failing it, so the website keeps its
  share of the credit. **Render videos** turns lessons into narrated 1080p videos with captions on free GitHub
  Actions (public repo `wm-course-renderer`, voice Kokoro am_fenrir, WebMagic Informatica branding). Lessons play
  them from the site's storage. Nothing is published by itself. Off until it's switched on in Studio settings;
  rendering needs a one-time setup (admin guide). (#148)

## 11 Dec 2026

- **Mock tests, jobs and Premium are hidden with the courses** (P6-26). The switch is now "Show courses, mock tests,
  jobs and Premium on the website". Off also removes Mock tests, Jobs and Premium from the menu, their public pages
  (404), mock-test and Premium purchases, mock-test pages from the sitemap, and the footer's course claims. Current
  Premium members keep everything they have and can renew.

- **Three new switches in Admin → Site Features** (P6-22..24).
  - **Show courses on the website**: off hides the catalog, course pages, learning paths, career and certification
    tracks, the Learn menu, homepage course sections and course URLs in the sitemap, and refuses new enrolments,
    course purchases and the cart. The homepage shows "New courses are on the way". Enrolled learners (and Premium
    members) still log in and use their courses from My Learning. Admins still see everything.
  - **Allow new sign-ups**: off hides the Sign up buttons, /signup says sign-ups are closed, and the API refuses new
    accounts (email and first-time Google). Existing users log in as usual.
  - **Send emails**: off stops every outbound email (password resets included); only an admin's own test email
    still sends.

## 6 Dec 2026

- **Pages no longer fail during traffic bursts** (P6-21). On 3 and 5 Dec, bursts of visits (crawlers) used up all
  30 database connections and pages like the homepage, course pages and mock tests failed. The homepage settings
  that every page reads are now cached for 30 seconds (like the menu, footer and SEO settings), and the app can use
  up to 50 connections. Tested: 600 requests, 120 at a time, all succeeded.
- **Lesson videos from a list** (P6-20). New `set_lesson_videos` admin script attaches YouTube videos to a course's
  lessons by title, with the length from YouTube; first used for AWS Foundation (19 videos). See
  `docs/admin-scripts.md`.

## 30 Nov 2026

- **Premium monthly auto-pay** (P7-01..P7-06). The Premium page now offers three choices: **Monthly auto-pay,
  ₹399/month, cancel anytime** (highlighted), the 30-day pass and the 1-year pass. A learner never holds two
  auto-pays: turning it on again only replaces the old one once Razorpay confirms it is cancelled, and Cancel
  auto-pay stops every mandate. Learners with a pass are told plainly they're charged today and every month, with the
  months added after the pass. Auto-pay is a Razorpay
  subscription approved once by UPI AutoPay, card or bank e-mandate; the first month starts at once (after any pass
  the learner already has) and each monthly payment adds a month, counted once per payment however often Razorpay
  reports it. A failed payment emails the learner once and keeps the paid time; **Cancel auto-pay** in My Profile
  (or Admin → Premium → Members) stops future payments and keeps Premium to the end of the paid month. New editable
  emails: auto-pay started, renewed, payment failed, cancelled; "pass ending" reminders skip members on auto-pay.
  Members shows an Auto-pay badge and next charge date; Revenue, Orders, the daily report and the funnel count
  auto-pay payments, starts, renewals and cancellations. Auto-pay appears only once Razorpay keys and the webhook
  secret are set; the owner must enable Subscriptions/UPI AutoPay and the subscription webhook events in Razorpay.
- **Premium link preview** (P6-19): sharing webmagicinformatica.com/premium on WhatsApp and other apps now shows a
  Premium Career card (job match, CV score, mock interview, mock tests, prices) instead of the general site photo.
- **293 companies in the jobs feed** (P6-18), up from 26: every board was checked to be the right company with open roles;
  130 have roles in India today. The daily fetch reads them all and the AI still reviews at most its daily cap.
- **Mock tests in the top menu** (P6-17): the header now reads Learn, Mock tests, Jobs, Blog, then Premium last;
  Mock tests is in the phone menu too.
- **Prep courses set to Coming soon** (P6-16). The AWS, Azure, Terraform and Kubernetes prep courses have written
  lessons only, so they're back to Coming soon (page with Notify me, no enrolment) until their videos are recorded,
  with course images in the house style. New courses made by scripts now always start as Coming soon. Share images
  no longer say "h of video" for courses without video, and course pages only list labs and quizzes a course has.
- **Email no longer runs out** (P6-15). Azure limits how many emails the site can send per hour, and re-sending
  the 29 Nov reminders all at once used up the limit, so for about an hour every email failed, including a password
  reset and a receipt. Come-back reminders now go out in hourly batches (40 an hour by default, from about 9:30 to
  21:30 IST) so there is always room for password resets, receipts and other account emails. The failed 29 Nov
  reminders are put back in the queue and go out in those batches.
- **Phase 6 integration** (#127). The five Phase 6 builds were merged together; the three new migrations now run
  in one line (error alerts → two-step sign-in and funnel → YouTube links). Also in this merge:
  - When an admin switches off someone's two-step sign-in, that person now gets an email (new editable email
    **Two-step sign-in reset by an admin**), so a reset nobody asked for is noticed. The `reset_two_factor` script
    sends it too.
  - Error alerts take their lock in their own namespace and don't wait on it, so a burst of the same error can't
    hold database connections.
  - A lesson or blog post saved with a YouTube link that isn't text now gets a clear error instead of a server error.
  - The four prep course scripts are in **Run course script** (see `docs/admin-scripts.md`).
- **Checks on every pull request** (P6-01). A new GitHub Actions workflow, **PR checks**, typechecks, lints and fully
  builds the website the way the deploy does (with no backend reachable), and on the backend checks the app imports,
  there is exactly one migration head, migrations run up, down and up again on a fresh Postgres 16, every mock-test
  pack is valid, and the unit tests pass. How to read a failure: `docs/HANDOFF.md` section 3b.
- **Security and runtime updates** (P6-02). The website runs on Node 22 LTS (was Node 20, end of life) and Next.js
  16.4.6 (fixes critical Next.js security advisories); the rich-text editor (Tiptap) and other packages are updated:
  `npm audit` goes from 48 issues (1 critical, 10 high) to 2 moderate build-time ones. Backend packages with known
  vulnerabilities are updated (cryptography, Pillow, urllib3, pyasn1 and others). All GitHub Actions workflows use
  action versions that run on Node 24. What remains and why: `docs/HANDOFF.md` section 3c.
- **Server error alerts and cleanup** (P6-08). When a new kind of server error appears, the notify address gets an
  email (what, where, first seen, how many times, link to the Error log), at most once a day per kind; editable as
  the email trigger **Admin: server error alert**. **Error log** shows times in India time and has
  **Clear errors before <date>** (with a count and a confirm) next to **Clear all**. New admin script
  `clear_error_logs` (`--before YYYY-MM-DD`, dry run unless `--apply`).
- **Two-step sign-in for admins and instructors** (P6-07). Security page (account menu → Security) with a QR code
  for any authenticator app and 10 one-time backup codes shown once (stored hashed; secrets encrypted). Once on,
  sign-in asks for the 6-digit code or a backup code after the password, after Google sign-in and after a password
  reset; sessions from before it was switched on stop working. Code attempts are rate limited. Admins without it
  see a banner (dismissible per session); another admin can reset it from Users with a confirm. New email trigger
  **Sign-in from a new device** (`new_device_signin`): sent when an admin or instructor signs in from a browser
  not seen before (time, browser and system, country only when Cloudflare provides it; at most one email per 10
  minutes for the same browser; old device rows are cleared after 400 days). 10 wrong codes in a row lock code entry
  for 15 minutes (kept in the database) and send the new **Two-step sign-in locked after wrong codes** email
  (`two_step_failures`). Moving to a new phone or setting it up again after a reset signs out sessions from the old
  authenticator. New admin script **reset_two_factor** (full email) for when no other admin can reset it. The public
  API no longer accepts the headers only the website's server may set (country, browser, device, anonymous id).
- **Premium funnel in Admin → Analytics** (P6-03): visitors → sign-ups → readiness checks started/finished → Get
  Premium clicks → paid passes for 7/30/90 days, with conversion per step and a per-source table (`from=` tag,
  last-click attribution, unknown tags as "Other"). Clicks come from a first-party beacon on every Get Premium /
  Upgrade link and the Premium page button (no third-party tracking). Previously untagged Premium links now carry
  `from=` tags. Counting is like for like: clicks per person per day (as visitors), readiness steps among new
  sign-ups, Paid as people who bought (new and renewal passes in the hint), percentages capped at 100%. Bars show
  each step's conversion; on phones the source table becomes cards. The privacy policy now names the `wm_aid` and
  `wm_device` cookies.
- **Practice questions by topic, "<exam> practice test" pages** (P6-05). Every published mock test pack now has a
  free public page per exam domain, `/mock-tests/<slug>/practice/<domain>`, with 5 to 8 questions, their answers
  and explanations (behind **Show answer and explanation**, but in the page for search engines), links to the other
  topics and a closing **free readiness check** button that starts (or resumes) the check right there for
  signed-in learners, or shows when the next one opens during the 7-day wait. The questions are never in the readiness check or
  among the 5 samples, a page shows a third of what is left in its domain (5 to 8), and a domain needs at least 7
  unused questions to get a page, so most questions stay inside the full exams. Pages carry a canonical URL,
  schema.org `Quiz` and `BreadcrumbList` data and are listed in the sitemap (as is `/mock-tests`). Pack pages are
  now titled **"<exam code> practice test"** (title, heading, description) and have a **Practice questions by
  topic** block.
- **YouTube videos in lessons and blog posts** (P6-06). A lesson (content editor) and a blog post (Blog editor) can
  have a **Related YouTube video**: a youtube.com/watch, youtu.be or Shorts link, checked in the form and on the
  server and saved in one standard form. It shows under the lesson text and after the article as a light player
  (thumbnail and play button); nothing loads from YouTube until the visitor presses play, and then the player comes
  from youtube-nocookie.com.
- **Polish** (P6-09). The footer now checks site links against the app's real pages, worked out when the site is
  built (no list to keep in step), and still allows outside links. The sitemap leaves out learning paths and career
  tracks with no published course. **Career home** for members without verified skills: no more 0% badges; jobs
  are sorted by fit with your target roles and pay, then by fewest skills to learn, each showing its skills to learn,
  with a **Verify your skills** box listing the skills those jobs ask for most (each linked to a course that
  teaches it) and **Finish a course** / **Your skills** buttons.
- **Two free exam-prep courses** (Phase 6). **Terraform Associate (004) Prep** (8 domain sections) and **Kubernetes
  Essentials for CKA and CKAD** (9 domain sections for the two exams, "Services and Networking" shared), each with
  written lessons (HCL, CLI and YAML examples, exam tips, common traps), a five-question quiz per domain and a closing
  "Check your readiness" lesson linking to the mock test pack and the free readiness check. Section names match the
  mock test domains so the study plan can match them. Created by `create_terraform_associate_004_prep` and
  `create_kubernetes_essentials_cka_ckad` (safe to re-run; they update in place) and linked to their certifications.

## 29 Nov 2026

- **Seven new mock test packs** (P2-42 to P2-48, #123): AWS Cloud Practitioner (CLF-C02), Azure Fundamentals (AZ-900),
  Azure Administrator (AZ-104), Azure AI Fundamentals (AI-901), Terraform Associate (004), CKA and CKAD: 684 original
  practice questions written from the current official exam guides, every one checked by a second agent.
- **Phase 2e: mock tests sell Premium** (P2-37 to P2-41, #123). Mock tests are now part of Premium Career ("Learn → Get
  certified → Get hired"): pack pages, the catalog, the Learn menu, certification pages, the homepage tile, `/premium`
  (new mock test section) and the plan's feature list say **Included in Premium**; the ₹499 buy is gone while
  Premium is on (new pack orders answer 409; past buyers keep their packs; earned referral credits can still unlock
  a pack; switching Premium off brings the old paid flow back). New **free 15-question readiness check** per pack (20 minutes, signed-in, every 7
  days, chosen across domains by weight): readiness ring, domain bars, 3 questions explained, the rest locked, and a
  results email (`mock_readiness_result`). Premium members get **Ask the AI tutor** on every reviewed question (30 a
  day) and a **study plan** after every full exam (weakest domains first with matching lessons, AI-matched once per
  pack, keyword fallback; next exam to take). "Practice for <exam>" cards on course pages and the lesson Jobs tab,
  an "Are you exam-ready?" card on course completion, a **Get certified** dashboard card, and a readiness link on
  job pages that ask for a covered certification. `/mock-tests/<slug>` is a public, indexable page with domains,
  5 sample questions with answers, FAQ, related courses and Course/FAQ structured data, listed in the sitemap.
  The importer can create a missing certification from an optional `certification` object. Sign-up now returns
  to `?next=`.
- **Richer Premium onboarding and Career home** (P4-01, P4-02). Onboarding now has one topic per step with a
  progress bar, **Skip this step** on optional steps and resume where you left off. New questions: current and
  expected CTC (lakhs per year), 1-5 self-rating for your target roles' skills plus weak areas, education and
  graduation year, how you want job alerts (instant / weekly / off, the same setting as Profile →
  Notifications), and an optional WhatsApp number (stored only; nothing is sent). Members who finished
  onboarding earlier get a one-time **Complete your profile** card; everything is editable in My Profile →
  Career profile. Jobs whose listed pay is below your expected CTC, or that ask for far more experience, move
  down your matches; mock interviews and the AI coach focus on your weak areas; education fills an empty CV.
  New **Career home** (first item under Career, and where you land after onboarding and from the welcome
  email): top 3 matches, CV score with the next fix, the next mock interview to practise, applications by stage
  with follow-ups due, and your latest mock-test result. Free learners see a locked preview.
  Review fixes: **Skip this step** now throws away what you typed on that step; pay, self-ratings and weak areas
  never go into AI cover letters or tailored CVs; new members no longer see the "Complete your profile" card;
  **Edit** on Career home opens just the situation and goal steps; up to 12 skill ratings, each clearable.
- **One source for trust claims, brand instructor, tidier public site** (P5-01..P5-05). The learner count
  (now **10K+** everywhere: the hero said 5,000+, the footer 10K+), the "4.8 from 230+ Google reviews" line,
  the alumni logos and the testimonials block all come from **Settings → Website & SEO → Homepage**; footer stats
  use `{learners}` / `{rating}`, and the contact page follows too. Every course now shows the **WebMagic
  Informatica team** as instructor (logo, short bio, YouTube link) on the course page, course cards and the lesson
  sidebar, instead of "Admin"; the API no longer exposes personal names on courses. Learning paths with no
  courses, footer topic links with no courses and the cart icon (unless a cart holds something) are hidden.
  New homepage title and description about self-paced courses, certification mock tests and Premium Career; the
  hero course mock-up and the sample certificate show a real published course. The About page now uses the same
  learner count and rating (it said 5,000+), staff replies in lesson discussions show the brand instead of a
  personal name, and footer links to pages that don't exist (Tutorials, Guides, FAQ, Our Instructors and others)
  are no longer shown.
- **Course reviews and old links: review fixes** (P5-06, P5-09). Reviewer names on course pages are always first
  name and last initial, even when the account name is an email or username ("fiona.free@gmail.com" shows as
  "Fiona"); admins see the public name next to each review. Half stars show (4.5 is four and a half stars). The
  Ratings & Reviews menu item opens the pending queue while reviews are waiting. Old LearnPress lesson and quiz
  links (`/courses/<course>/lessons/<old-slug>/`) forward to the course page, and a mistyped lesson, quiz or lab
  address is a proper "Page not found". Referral codes (`?ref=`) survive old-link redirects. GA/GTM snippets
  pasted into SEO settings no longer cause a hydration warning (their scripts now load at the start of the page
  body). The course card for rating reads "Rate this course", and course share text no longer promises labs.

- **Course reviews, WhatsApp sharing, faster public pages, old links fixed** (P5-06 to P5-10). Learners who finish
  every lesson are asked to rate the course 1–5 with a short review; once an admin approves it (**Ratings &
  Reviews → Course reviews**, pending count on the menu and dashboard) it shows on the course page with the
  course's average and a per-star breakdown. **Share on WhatsApp** on course pages, on the Notify-me success box
  and after reviewing (plain wa.me link, no tracking script). Public catalog data is cached for 5 minutes and
  cleared on any admin change: logged-out course and catalog pages go from about 280 ms to under 20 ms to first
  byte locally with production-like API delay. Old WordPress addresses (`/location/...`, `/course/...`,
  `/category/...`, `/about-us/`...) forward permanently to the closest live page. Also: the dev-only hydration
  warning is gone (AdSense was inserting a script into `<head>`), and the Enrollments page is titled "Enrollments".

- **Site menu, track images, Azure email settings** (#120). New goal-based **Learn** mega menu (courses, career tracks,
  certifications & mock tests, learning paths, Premium panel) with **Jobs** and **Premium** in the top bar; image-led track
  cards on Paths & tracks and the dashboard; job pages say **Hiring company**; **Email sending** lets admins configure
  Azure Communication Services (endpoint, sender, managed identity or encrypted access key, test); the "Designed and
  reviewed by Dabeer…" line is removed from course pages.

- **Azure email settings in admin** (P2-34). Email sending's Azure card is now a form like AI Models: endpoint,
  sender, sign in with managed identity (recommended, no key) or an access key (stored encrypted, shown only as its
  last 4 characters), **Test** with unsaved values, **Save**, and **Use server settings**. The card shows whether
  the settings are set in admin or on the server. Existing server setup keeps working unchanged.
- **Homepage sells Premium Career** (P2-21, #121). Below Popular courses, visitors and free learners see a Premium
  section: "Turn your learning into a job offer", six benefit tiles with small product visuals (matched jobs, CV
  ATS check, AI cover letters, AI mock interviews, AI tutor, every mock test — real packs only), both prices
  (one-time, no auto-renewal) and one Get Premium button. Swipeable on phones, ending at the price. Premium members
  see a "Your Premium tools" strip instead; hidden for admins and when Premium is off.
- **Premium notifications** (P2-23, #121). Welcome email with receipt on purchase or grant (renewal receipt when
  extending), a push, and a **Getting started** checklist on the dashboard; day 1/3/7 tips for steps not done;
  instant job-match alerts (push, or email), application follow-ups and "add these skills to your CV" after a
  course; expiry reminders 7/3/1 days before and on/after the end, with the 1-year saving for 30-day buyers.
  One Premium email a day at most, never 21:00-08:00 IST, every send recorded so nothing repeats; three new
  switches in My Profile → Notifications; nine editable email triggers; "Premium passes" (New / Renewal / Granted)
  in the daily report. Job alerts are for strong matches (80% or more of your skills, or one of your target roles);
  several at once arrive as one notification, at most one every 4 hours. Admin grants read as a gift (no amount),
  returning members get "Welcome back", and the second "pass ended" email has its own subject.

- **Phase 3: Admin clarity** (#117). One **Premium** area (Revenue → Premium): Members (status, dates, days left,
  paid/granted, onboarding; grant, extend +30/+365, cancel; filters, search, CSV), Plan & prices, Revenue (pass sales,
  no MRR). Old subscription pages redirect; old Trial/Standard plans show only while switched on. One rule for "is
  Premium" (active, unexpired pass, or admin) everywhere. Admin menu regrouped: Overview, Learning, Learners, Revenue,
  Careers, Settings (one hub with cards).

- **Fixes from the error log** (#116): the daily come-back reminders no longer fail in bulk (emails queue, 4 at a
  time, instead of exhausting the database); deleting a course that has discussion posts explains why instead of
  crashing. **Header**: plan shown as small text under your name. **Student menu**: Jobs for you, CV Builder,
  Applications and Mock Interviews as separate items; My Tracks and Mock Tests added; Premium link hidden for
  members; Rewards and Refer a friend in the profile menu.

- **CV Builder reworked** and **wider "Am I eligible?" page** (#115). CV Builder: editor and live A4 preview
  scroll independently on desktop (Edit / Preview toggle on phones); collapsible sections with a navigator,
  reorderable entries, bullet and skill-chip editors, autosave and a CV strength meter. Six redesigned
  ATS-friendly templates (Modern, Classic, Executive, Minimal, Two-column, Compact) with a gallery and accent
  colours. Job readiness page: two columns with an at-a-glance sidebar (verdict, scores, track application,
  ATS summary, quick actions); job detail page tightened.

- **New student dashboard** (#114): one Continue card beside a Today panel (streak, this week, points),
  Career snapshot (jobs, applications, mock interview score; blurred with one Get Premium for free learners,
  replacing the banner), your tracks, keep learning, Rewards with Refer a friend, saved lessons; a welcome
  card for new learners. Header no longer overflows at 1536 px.

- **Paths & tracks** (#113): a track is yours only after **Start this track**; Your tracks / You're already
  part-way into these / Recommended are separate. **Certificates** moved under Learn; **Rewards** and
  **Refer Friends** moved to the dashboard.

- **Phase 2: Premium awareness** (#112). While Premium is on: Free/Premium badge in the header and a plan
  row with **Upgrade to Premium** in the profile menu; **Go Premium** in the site menu for visitors;
  "Free plan" in the student sidebar; dismissible free-plan banner on the dashboard; **Ask AI** made
  prominent in lessons (card with starter questions + floating button; locked preview with a sample
  answer for free learners); lesson **Jobs** tab ("Finishing this course makes you eligible for these
  jobs", skills you'll earn, Add this course's skills to my CV); skills and jobs teaser on course pages;
  upgrade prompts after mock tests and on course completion; one shared upgrade component, at most one
  prompt per page.
- **CV upload reads every role** (#112): long CVs no longer cut off, two-column PDFs reassembled, a
  second pass when roles look missing.
- **Student area regrouped** (#110). Sidebar cut from ~19 to 10 items. Hubs with tabs: My Learning
  (Courses / Paths & tracks / Bookmarks), Career & Jobs (Jobs for you / CV Builder / Applications / Mock
  interviews), Rewards (Milestones / Achievements / Leaderboard). New Paths & tracks page with progress
  rings, course steps, Continue button and recommended tracks.
- **Premium apply tools** (#109). ATS check of the CV against each job; AI cover letter in four tones;
  application tracker (Saved → Applied → Interview → Offer / Rejected) with notes; weekly job-alert email
  on Mondays; AI mock interviews with per-answer scores and an overall verdict.
- **Job feed from company career pages** (#108). 26 starter companies read every morning; Cloud, DevOps,
  AI and Python roles in India or remote; duplicates dropped; closed roles unpublished; AI review; admin
  approval queue; Companies page with board detection; Feed settings; `fetch_jobs` script.
- `HANDOFF.md` for continuing from another account (#106); `grant_premium` script (#102); Premium Career
  became the single Premium plan (#92); Azure OpenAI connection (#90); onboarding, Mock Tests admin and
  admin regroup v1 (#89); CV builder (#88); AI job assessments and coach (#87); verified skills and job
  matching (#86); Premium Career plan (#85).

## Before 29 Nov 2026

Mock tests with Razorpay, AI course assistant, AI Models admin, referrals, LinkedIn certificate sharing,
self-paced mode, AWS SAA-C03 mock bank, certifications by vendor, AI blog posts, homepage revamp, focused
study screen, push notifications, visitor counter, daily report email, SEO and mobile fixes.
