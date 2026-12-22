# Course writing: where it stopped and how to resume

> **Since 19 Dec (P10-11) the generator, `wave.py`, the inputs and every course file are in the private repo
> `wm-content`**; paths below such as `tools/curriculum/` and `curriculum/_inputs/` are now `tools/curriculum/` and
> `generator/inputs/` there, and courses load through wm-content's "Import to the site" workflow (no admin script).
> The owner chose to write the remaining courses both ways (P10-00): a Claude writing session, and the generator
> once the API limit allows. The pending list below is still the order.

Status on **14 Dec 2026**: the Anthropic API spend limit was reached (the API refuses requests until
**1 Jan 2027**, or until the monthly limit is raised in the Anthropic Console → Settings → Limits).
Spent so far: **about US$98** (CI/CD pilot $30.80 + six courses $67.07), plus a few dollars of a Linux run
that was cut off by the limit and saved nothing.

## Done (live as Coming soon, video jobs sent to the renderer)

| Course | PR | Cost |
|---|---|---|
| `devops-continuous-integration-and-deployment` CI/CD with GitHub Actions | #166 | $30.80 |
| `git-for-beginners` Git and GitHub: Zero to Pro | #168 | $18.19 |
| `github-foundations-gh-900-exam-prep` GH-900 | #169 | $7.52 |
| `github-actions-gh-200-exam-prep` GH-200 | #170 | $6.59 |
| `github-copilot-gh-300-exam-prep` GH-300 | #171 | $10.97 |
| `devsecops-secure-the-pipeline` DevSecOps | #172 | $17.26 |
| `github-advanced-security-gh-500-exam-prep` GH-500 | #173 | $6.54 |

Videos: `assign-ids --no-hold` wrote 429 jobs into wm-course-renderer (renderer PR #14); the daily run renders them.

## Not touched on purpose

- Published courses (the importer refuses them): `ai-for-beginners`, `ai-builder`,
  `ai-at-work-prompting-for-professionals`, `aws-foundation`, `azure-foundation`, `docker-zero-to-pro`.
- Courses the plan merges into another (`curriculum/_inputs/catalog-plan.json`, decision `merge-into:`).

## Pending, in this order (50 courses)

Rows 1–4 are the rest of the first group of 10 (they failed only because of the limit). Then the new
courses by rank, then the existing courses in plan order. Expect roughly US$7–18 per course with the Batch API
(less when lessons are shared with a finished course): about US$450–600 for all.

| # | Slug | Title | Kind |
|---|---|---|---|
| 1 | `linux-for-beginners` | Linux: Zero to Pro | existing, content replaced |
| 2 | `lfcs-exam-prep` | Linux Foundation Certified System Administrator (LFCS) Exam Prep | new course |
| 3 | `aws-certified-security-specialty-exam-prep` | AWS Certified Security – Specialty Exam Prep | new course |
| 4 | `cloud-devops-interview-prep` | Cloud and DevOps Interview Prep: Resume, Projects and Interviews | new course |
| 5 | `prometheus-certified-associate-pca-exam-prep` | Prometheus Certified Associate (PCA) Exam Prep | new course |
| 6 | `github-administration-gh-100-exam-prep` | GitHub Administration (GH-100) Exam Prep | new course |
| 7 | `capa-argo-exam-prep` | Certified Argo Project Associate (CAPA) Exam Prep | new course |
| 8 | `hashicorp-vault-associate-exam-prep` | HashiCorp Vault Associate Exam Prep | new course |
| 9 | `google-cloud-professional-cloud-devops-engineer-exam-prep` | Google Cloud Professional Cloud DevOps Engineer Exam Prep | new course |
| 10 | `ai-automation-with-n8n` | AI Automation With n8n (No Code) | existing, content replaced |
| 11 | `ai-coding-assistants-for-engineers` | AI Coding Assistants for Engineers | existing, content replaced |
| 12 | `llmops-running-ai-in-production` | LLMOps: Running AI in Production | existing, content replaced |
| 13 | `working-with-customers-fde-playbook` | Working With Customers: The Forward Deployed Engineer's Playbook | existing, content replaced |
| 14 | `generative-ai-on-aws-bedrock` | Generative AI on AWS: Amazon Bedrock in Practice | existing, content replaced |
| 15 | `aws-certified-ai-practitioner-exam-prep` | AWS Certified AI Practitioner (AIF-C01) Exam Prep | existing, content replaced (CB3, 22 Dec: built, 75 lessons with video, AIF-C01 mock tests; waiting on price and publish, Y-41) |
| 16 | `aws-generative-ai-developer-professional-exam-prep` | AWS Certified Generative AI Developer - Professional (AIP-C01) Exam Prep | existing, content replaced |
| 17 | `azure-ai-fundamentals-ai-901-exam-prep` | Azure AI Fundamentals (AI-901) Exam Prep | existing, content replaced |
| 18 | `azure-ai-apps-and-agents-developer-ai-103-exam-prep` | Microsoft Azure AI Apps and Agents Developer (AI-103) Exam Prep | existing, content replaced |
| 19 | `google-cloud-generative-ai-leader-exam-prep` | Google Cloud Generative AI Leader Exam Prep | existing, content replaced |
| 20 | `google-cloud-professional-agentic-architect-exam-prep` | Google Cloud Professional Agentic Architect Exam Prep | existing, content replaced (CB2, 22 Dec: planned, written by the Curriculum workflow) |
| 21 | `aws-certified-cloud-practitioner` | AWS Certified Cloud Practitioner (CLF-C02) Exam Prep | existing, content replaced |
| 22 | `aws-certified-solutions-architect-associate` | AWS Certified Solutions Architect – Associate (SAA-C03) Exam Prep | existing, content replaced |
| 23 | `aws-certified-sysops-administrator` | AWS Certified CloudOps Engineer – Associate (SOA-C03) Exam Prep | existing, content replaced |
| 24 | `aws-certified-developer-associate` | AWS Certified Developer – Associate (DVA-C03) Exam Prep | existing, content replaced |
| 25 | `aws-solutions-architect-professional-exam-prep` | AWS Certified Solutions Architect – Professional (SAP-C02) Exam Prep | existing, renamed |
| 26 | `aws-devops-engineer-professional-exam-prep` | AWS Certified DevOps Engineer – Professional (DOP-C02) Exam Prep | existing, renamed |
| 27 | `microsoft-azure-fundamentals` | Azure Fundamentals (AZ-900) Exam Prep | existing, content replaced |
| 28 | `microsoft-certified-azure-administrator-associate` | Azure Administrator (AZ-104) Exam Prep | existing, content replaced |
| 29 | `microsoft-azure-architect-design` | Azure Solutions Architect Expert (AZ-305) Exam Prep | existing, content replaced |
| 30 | `microsoft-azure-security-technologies` | Cloud and AI Security Engineer (SC-500) Exam Prep | existing, content replaced |
| 31 | `microsoft-certified-azure-developer-associate` | Azure AI Cloud Developer (AI-200) Exam Prep | existing, content replaced |
| 32 | `designing-and-implementing-microsoft-devops-solutions` | DevOps Engineer Expert (AZ-400) Exam Prep | existing, content replaced |
| 33 | `google-cloud-foundation` | Google Cloud Foundation | existing, content replaced |
| 34 | `google-cloud-digital-leader` | Google Cloud Digital Leader Exam Prep | existing, content replaced |
| 35 | `google-cloud-associate-cloud-engineer` | Google Cloud Associate Cloud Engineer Exam Prep | existing, content replaced |
| 36 | `google-cloud-professional-cloud-architect` | Google Cloud Professional Cloud Architect Exam Prep | existing, content replaced |
| 37 | `kubernetes-for-beginners` | Kubernetes: Zero to Pro | existing, content replaced |
| 38 | `kcna-exam-prep` | KCNA: Kubernetes and Cloud Native Associate Exam Prep | existing, content replaced |
| 39 | `cka-exam-prep` | CKA: Certified Kubernetes Administrator Exam Prep | existing, content replaced |
| 40 | `ckad-exam-prep` | CKAD: Certified Kubernetes Application Developer Exam Prep | existing, content replaced |
| 41 | `cks-exam-prep` | CKS: Certified Kubernetes Security Specialist Exam Prep | existing, content replaced |
| 42 | `intro-to-python` | Python for Cloud, DevOps and AI | existing, content replaced |
| 43 | `networking-for-cloud-and-devops` | Networking for Cloud and DevOps | existing, content replaced |
| 44 | `cloud-computing-fundamentals` | Cloud Computing Fundamentals | existing, content replaced |
| 45 | `terraform-for-beginners` | Terraform: Zero to Pro | existing, content replaced |
| 46 | `hashicorp-certified-terraform-associate` | HashiCorp Terraform Associate (004) Exam Prep | existing, renamed |
| 47 | `ansible-for-beginners` | Ansible: Zero to Pro | existing, content replaced |
| 48 | `gitops-with-argo-cd` | GitOps with Argo CD | existing, content replaced |
| 49 | `observability-prometheus-grafana-opentelemetry` | Observability: Prometheus, Grafana and OpenTelemetry | existing, content replaced |
| 50 | `platform-engineering-and-sre` | Platform Engineering and SRE | existing, content replaced |

## How to resume

1. Raise the API limit (or wait for 1 Jan 2027). The key stays the `ANTHROPIC_API_KEY` Actions secret in wm-lms.
2. Recommended first: make the Curriculum workflow commit whatever it has finished when a run fails, so a limit
   or outage no longer throws away paid work.
3. Run the driver from a wm-lms checkout, in groups (pause after each group to check the spend):

   ```bash
   python3 tools/curriculum/wave.py linux-for-beginners lfcs-exam-prep aws-certified-security-specialty-exam-prep cloud-devops-interview-prep
   ```

   It generates each course with the Batch API, merges its PR, waits for the deploy, runs
   `import_course_outline <slug> --replace --clear-progress --dry-run`, then the real import. (This driver predates
   P10-11: it needs adapting to wm-content, where a merge imports the course, as part of P10-09.) It stops at
   ~105 minutes with exit code 3; run it again to continue. A course blocked by learner records other than
   lesson progress ends as `needs-owner`; a generation that fails twice ends as `failed`.
4. For each finished course, write its video jobs: `python -m tools.curriculum assign-ids <slug>
   --renderer <wm-course-renderer checkout> --no-hold`, add the slug to the renderer's `jobs/order.txt`,
   open a renderer PR and merge it.

## Not published yet (owner, 15 Dec)

The 7 written courses have every lesson video (429) and short labs (217) live, but stay **Coming soon** until the
labs are recorded. Lab recording starts when the owner's usage quota renews or he says go (tracker Y-33).
