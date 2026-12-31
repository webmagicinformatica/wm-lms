# Article brief (SEO-28)

The rules every search article follows, written by Claude for the daily article writer (a cloud scheduled
task) and for anyone adding one by hand. Topics and their order: [`article-queue.md`](article-queue.md).

WebMagic Informatica is an Indian online learning site: self-paced Cloud, DevOps and AI courses with hands-on
labs, and certification mock tests. These articles must rank on Google India for the target phrase by
answering the searcher's question better than anyone, and send readers to our pages.

## Output
Append one object to `backend/app/scripts/data/seo_blog_posts.json` (a JSON list; keep the file valid):
{"title": "...", "slug": "...", "excerpt": "...", "category": "...", "tags": ["..."], "publish_on": "YYYY-MM-DD",
 "content": "<p>...</p>...", "sources": [{"fact": "...", "url": "...", "checked": "<date>"}]}
- publish_on: the day after the latest publish_on already in the file, or tomorrow if that is later (one
  article a day). The "Publish the
  day's article" workflow publishes due articles at 9:00 IST.
- category: an existing one where it fits: "DevOps", "Cloud Certifications", "Kubernetes", "Agentic AI";
  a new one only for a new topic area.
- title: starts with the target phrase, at most 60 characters.
- excerpt: 120–160 characters, plain text, includes the phrase. It is the Google description.
- content: clean HTML only: <p>, <h2>, <h3>, <ul>/<ol>/<li>, <table> (thead/tbody), <strong>, <em>, <a>, <code>,
  <pre><code>. No <h1> (the page has it), no inline styles, no scripts, no images.
- 1,500–2,500 words. Plain, friendly English for Indian beginners; short sentences; no hype, no emojis.
- End with a short FAQ section (<h2>FAQ</h2> then <h3> question + <p> answer, 4–6 questions people really
  search, e.g. "is X hard", "how long to prepare", "exam fee in India").
- Links to our pages use relative URLs (e.g. <a href="/learning-paths/devops">). Check every one returns 200 on
  https://webmagicinformatica.com before using it (pages change; don't trust the list below blindly). Link our
  main page for the topic 2–3 times naturally, the practice test once or twice. Link 2–4 official sources
  (exam pages, docs) with full URLs. No links to competitors. Link a published article only if its
  publish_on is not later than this one's.
- Check: `cd backend && python -c "from app.scripts import create_seo_blog_posts as s; s.load()"` passes, and
  `python -m pytest -q tests/test_seo_blog_posts.py`.

## Accuracy rules (critical)
- Every exam fact (fee, duration, question count, format, passing score, domains and weights, version,
  retirement dates, what changed) must be checked on the official page with web search / fetch on the day, and listed in "sources". If you can't verify something, leave it out. Don't invent statistics, salary
  figures, job counts or quotes. Salary talk only in general terms ("varies by city and experience").
- Rupee estimates only for USD prices, at 93 INR per USD, rounded to the nearest 100, written "about ₹…"; note
  that taxes may apply. Microsoft exam prices vary by country: say to check the exam page for the India price
  (you may give the India price if the official page states it).
- Don't promise jobs, placements, guaranteed passes, or "free" anything except what is listed as free below.
- Don't mention other training companies.

## What our site offers (facts you may use)
- Courses are self-paced with hands-on labs, quizzes and a certificate of completion. Some are paid
  (small one-time course fees), with free preview lessons. Don't state prices.
- Mock tests: each exam has a page at /mock-tests/<slug> with 25 free practice questions with answers and
  explanations (no login), a free 15-question readiness check (free account), and full-length timed mock exams (included in Premium).
- Certification pages: /certifications/<slug> explain the exam.

## Our pages
DevOps path (main page for "devops course"/"devops roadmap"): /learning-paths/devops. Its courses in order:
CI/CD with GitHub Actions (/courses/devops-continuous-integration-and-deployment), Linux: Zero to Pro
(/courses/linux-for-beginners), Git and GitHub: Zero to Pro (/courses/git-for-beginners), Docker: Zero to Pro
(/courses/docker-zero-to-pro), Kubernetes: Zero to Pro (/courses/kubernetes-for-beginners), Terraform: Zero to
Pro (/courses/terraform-for-beginners), Ansible: Zero to Pro (coming soon), Jenkins: Zero to Pro (coming soon),
GitOps with Argo CD (/courses/gitops-with-argo-cd), Observability: Prometheus, Grafana and OpenTelemetry
(/courses/observability-prometheus-grafana-opentelemetry), DevSecOps: Secure the Pipeline
(/courses/devsecops-secure-the-pipeline), Platform Engineering and SRE (/courses/platform-engineering-and-sre),
AI for DevOps and Cloud Engineers (AIOps) (coming soon). Also: Networking for Cloud and DevOps
(/courses/networking-for-cloud-and-devops), Python for Cloud, DevOps and AI (/courses/intro-to-python),
Cloud Computing Fundamentals (/courses/cloud-computing-fundamentals).
Note: a sensible learning ORDER for a beginner is Linux → networking → Git → a scripting language → Docker →
CI/CD → Kubernetes → Terraform → (Ansible) → GitOps → observability → DevSecOps → platform/SRE. You may recommend
that order and link each course; you don't have to follow the path page's listing order.

AWS path: /learning-paths/aws (titled "AWS Certification Path"). Main course: AWS Foundation
(/courses/aws-foundation). Exam prep courses: Cloud Practitioner CLF-C02 (/courses/aws-certified-cloud-practitioner),
AI Practitioner AIF-C01 (/courses/aws-certified-ai-practitioner-exam-prep), Solutions Architect Associate SAA-C03
(/courses/aws-certified-solutions-architect-associate), Developer Associate DVA-C03
(/courses/aws-certified-developer-associate), CloudOps Engineer Associate SOA-C03
(/courses/aws-certified-sysops-administrator), Solutions Architect Professional SAP-C03
(/courses/aws-solutions-architect-professional-exam-prep), DevOps Engineer Professional DOP-C02
(/courses/aws-devops-engineer-professional-exam-prep), Generative AI Developer Professional AIP-C01
(/courses/aws-generative-ai-developer-professional-exam-prep), Security Specialty SCS-C03
(/courses/aws-certified-security-specialty-exam-prep). Also Generative AI on AWS: Amazon Bedrock in Practice
(/courses/generative-ai-on-aws-bedrock). Mock tests: /mock-tests/aws-certified-cloud-practitioner,
/mock-tests/aws-solutions-architect-associate, /mock-tests/aws-certified-ai-practitioner,
/mock-tests/aws-certified-developer-associate, /mock-tests/aws-cloudops-engineer-associate, and others.
NOTE: these exam codes are what our site lists; verify each against aws.amazon.com (some, e.g. DVA-C03,
SOA-C03 "CloudOps Engineer", SCS-C03, SAP-C03, AIP-C01, are recent changes — check the official names and dates).

Azure: AZ-104 course /courses/microsoft-certified-azure-administrator-associate; Azure Foundation
/courses/azure-foundation (start here for Azure); path /learning-paths/azure-cloud-path; practice test
/mock-tests/azure-administrator-az-104; certification page /certifications/azure-administrator-az-104;
Networking for Cloud and DevOps /courses/networking-for-cloud-and-devops. Our listed AZ-104 domains (verify
against Microsoft's current study guide): Manage Azure identities and governance 20–25%, Implement and manage
storage 15–20%, Deploy and manage Azure compute resources 20–25%, Implement and manage virtual networking
15–20%, Monitor and maintain Azure resources 10–15%. 100 minutes; passing score 700.

CKA: course /courses/cka-exam-prep; Kubernetes: Zero to Pro /courses/kubernetes-for-beginners; practice test
/mock-tests/kubernetes-cka; cert page /certifications/kubernetes-cka. Our listed facts (verify): 2 hours,
15–20 performance-based tasks on live clusters, USD 445 with one retake and two simulator sessions, online
proctored (PSI). Domains: Troubleshooting 30%, Cluster Architecture, Installation and Configuration 25%, Services
and Networking 20%, Workloads and Scheduling 15%, Storage 10%. Our practice test uses multiple-choice questions
about the same tasks; be honest that the real exam is hands-on, so readers must also practise in a terminal
(our course has labs).

Terraform Associate 004: course /courses/hashicorp-certified-terraform-associate; Terraform: Zero to Pro
/courses/terraform-for-beginners; practice test /mock-tests/hashicorp-terraform-associate; cert page
/certifications/hashicorp-terraform-associate. Our listed facts (verify): 1 hour, online proctored, USD 70.50
plus taxes; 003 → 004 change. Check HashiCorp's official 004 objectives and what changed vs 003, and when
003 retired.

## Main pages by topic (which page an article points to)
See [`keyword-map.md`](keyword-map.md): each topic's main (hero) page. Every article links its topic's main page.
