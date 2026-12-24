# Keyword map: one search job per page (SEO-09)

Each page targets one search phrase, so our own pages don't compete with each other and Google can tell them apart.
Plan: BLUEPRINT "SEO strategy" (v84 and later). The leader course of a topic gets the broad phrase; every other page
gets a narrower one and links to the leader.

**Rules for every page**

- The search title starts with the phrase; about 40 characters (the site adds " | WebMagic Informatica").
- The description is 150–160 characters, a full sentence first, and says what is different about this page.
- One exam has up to three pages, and each has its own job:
  - **course** → "<code> course" / "<code> training": learning it, with labs;
  - **certification page** → "<code> exam": what the exam is, its topics, fee, length, how to prepare;
  - **mock test** → "<code> practice test" / "<code> questions".
- Two pages for the same exam are one too many: the older one redirects to the one with the mock test (AUD-06, #440).

## Azure (leader: Azure Foundation, decided 24 Dec)

| Page | Search phrase | Status 24 Dec |
|---|---|---|
| `/courses/azure-foundation` | Azure course, Azure training with hands-on labs | title done (SEO-05); description stops claiming AZ-104 with wm-content #106 |
| `/learning-paths/azure-cloud-path` | Azure learning path, Azure certification path | title "Microsoft Azure Learning Path" (SEO-22, not "courses": that is Azure Foundation's); Azure Foundation first (PATH-05) |
| `/courses/microsoft-azure-fundamentals` | AZ-900 course | title starts "Azure Fundamentals (AZ-900) Exam Prep Course": good |
| `/certifications/azure-fundamentals-az-900` | AZ-900 exam | facts filled; title lacks "exam" (SEO-23) |
| `/mock-tests/azure-fundamentals-az-900` | AZ-900 practice test | good |
| `/courses/microsoft-certified-azure-administrator-associate` | AZ-104 course | good title; Google crawled it and left it out (24 Dec): recheck after the cert page fix |
| `/certifications/azure-administrator-az-104` | AZ-104 exam | was empty; facts filled 24 Dec (SEO-20); title lacks "exam" (SEO-23) |
| `/mock-tests/azure-administrator-az-104` | AZ-104 practice test | good |
| `/courses/microsoft-certified-azure-developer-associate` | AI-200 course | good |
| `/courses/microsoft-azure-architect-design` | AZ-305 course | good |
| `/certifications/azure-solutions-architect-expert-az-305` | AZ-305 exam | the duplicate page redirects here (#440); title has no "AZ-305" (SEO-23) |
| `/courses/microsoft-azure-security-technologies` | SC-500 course (AZ-500 successor) | good |
| `/courses/designing-and-implementing-microsoft-devops-solutions` | AZ-401 course (AZ-400 successor) | good |
| `/courses/azure-ai-fundamentals-ai-901-exam-prep` | AI-901 course | good |
| `/courses/azure-ai-apps-and-agents-developer-ai-103-exam-prep` | AI-103 course | good |

## Next topics

AWS, Google Cloud, DevOps, Docker, Kubernetes, Linux, Terraform, AI and Security follow the same table, with the
leaders in BLUEPRINT (SEO-08). Search Console decides the order: the topics with the most impressions first.
