# Lab coverage plan (`LAB-xx`)

Owner (24 Dec): "The number of labs across the courses is less. If you're preparing for e.g. the Google Agentic
(Professional) certification, the labs you need to acquire the knowledge are fewer on our website. Revisit and see
where we can add labs. We'll record the labs later, but the guide and the lab should be sorted."

Plan: BLUEPRINT v86 "Lab coverage". Work items: TRACKER "Lab coverage". Recording list: [`labs-to-record.md`](labs-to-record.md).

## How the gap was measured (24 Dec)

- Source: the 53 course files in wm-content (`courses/<slug>.yaml`). The live catalog (58 published courses, public
  catalog API) has the same lesson and lab counts; the 5 courses not in wm-content (Docker, AI Builder, AWS
  Foundation, AI for Beginners, AI at Work) already have 1 lab per 2–3 lessons and are left out.
- Today: **931 labs** in wm-content courses.
- A lab counts for an exam domain when it sits in a section whose lessons are mostly tagged with that domain.
- **Target per course** = the largest of: today's labs; 1 lab per 3.5 lessons; at least 2 labs in every exam
  domain (today's labs plus the missing ones); 2 × the number of domains.
- **Exceptions by judgement:** the Professional Agentic Architect course already meets the ratio (17 labs, 53
  lessons) but its exam has a **hands-on part 2** (labs in Google Skills), so it is measured objective by objective
  (below), and 6 objectives have no hands-on practice.
- Courses already at or above target (17): no new labs. Git, GitHub Actions, GH-900, GH-500, LFCS, Linux,
  Kubernetes, Terraform, Python, n8n, DevSecOps, CI/CD, Interview Prep, FDE Playbook, AI Coding Assistants,
  Google Cloud Foundation, Azure Foundation.
- **Total: 264 new labs in 36 courses** (931 → 1,195).

## Rules for each new lab

- Same format as today's labs: `labs/<slug>.<NN-K>/guide.md` + `meta.json` (`title`, `env`, `where`,
  `ui_share`, `minutes`, `steps`, `done_when`, `cleanup`), listed under its section's `labs` with `after_lesson`.
  New keys take the next free `K` in their section; existing keys never change.
- Guide sections: goal, where and cost, before you start (prerequisites, the lesson to watch), numbered steps with
  exact commands or console clicks and the expected output, verification ("Check your work"), clean-up, and
  troubleshooting.
- Free tier or a few rupees: the smallest resources, one region, clean-up at the end, a budget alert from the
  course's start-here lab. No paid API keys. Product names and UI checked against the official docs on the day.
- No video: labs without a video look the same as every other unrecorded lab (the lab page simply shows the
  guide). Each new lab is added to `labs-to-record.md` for the owner's recording.
- Before writing a course's labs, its stream lists the exam objectives (or core skills) each new lab covers in
  the table below the course's row (or the PR description); a different agent reviews each batch for technical
  accuracy before merge.
- Lesson videos, renders and prices are not touched.

## Per course (highest gap first after the owner's example)

| ID | Course | Lessons | Labs now | Target | New | Exam domains under 2 labs (or gap) | Stream |
|---|---|---:|---:|---:|---:|---|---|
| LAB-10 | `google-cloud-professional-agentic-architect-exam-prep` (Professional Agentic Architect) | 53 | 17 | 30 | 13 | 1.1 state-based flows, 1.2 multimodal, 2.1 sandbox, 2.2 Agents CLI/subagents, 3.1 model choice, 5.1 OAuth/PAB/Gateway | GCP |
| LAB-11 | `google-cloud-professional-cloud-architect` (Professional Cloud Architect) | 100 | 10 | 29 | 19 | S1, S4, S5, S6 | GCP |
| LAB-12 | `aws-solutions-architect-professional-exam-prep` | 103 | 12 | 30 | 18 | ratio only | AWS |
| LAB-13 | `designing-and-implementing-microsoft-devops-solutions` (AZ-401) | 100 | 15 | 29 | 14 | ratio only | Azure |
| LAB-14 | `kcna-exam-prep` (KCNA) | 75 | 8 | 22 | 14 | D3, D4 | CNCF and other |
| LAB-15 | `microsoft-azure-security-technologies` (SC-500) | 96 | 14 | 28 | 14 | ratio only | Azure |
| LAB-16 | `aws-devops-engineer-professional-exam-prep` (DOP-C02) | 95 | 15 | 28 | 13 | D4 | AWS |
| LAB-17 | `google-cloud-associate-cloud-engineer` (Associate Cloud Engineer) | 88 | 14 | 26 | 12 | S4 | GCP |
| LAB-18 | `microsoft-azure-architect-design` (AZ-305) | 70 | 9 | 20 | 11 | D3 | Azure |
| LAB-19 | `aws-certified-cloud-practitioner` (CLF-C02) | 79 | 13 | 23 | 10 | D1, D4 | AWS |
| LAB-20 | `aws-generative-ai-developer-professional-exam-prep` (AIP-C01) | 87 | 15 | 25 | 10 | D5 | AWS |
| LAB-21 | `aws-certified-developer-associate` (DVA-C03) | 71 | 12 | 21 | 9 | D4 | AWS |
| LAB-22 | `aws-certified-solutions-architect-associate` (SAA-C03) | 77 | 13 | 22 | 9 | ratio only | AWS |
| LAB-23 | `azure-ai-apps-and-agents-developer-ai-103-exam-prep` (AI-103) | 87 | 17 | 25 | 8 | ratio only | Azure |
| LAB-24 | `google-cloud-digital-leader` (Cloud Digital Leader) | 60 | 10 | 18 | 8 | D3, D5 | GCP |
| LAB-25 | `prometheus-certified-associate-pca-exam-prep` (PCA) | 61 | 10 | 18 | 8 | D1 | CNCF and other |
| LAB-26 | `cka-exam-prep` (CKA) | 75 | 15 | 22 | 7 | ST | CNCF and other |
| LAB-27 | `google-cloud-generative-ai-leader-exam-prep` (Generative AI Leader) | 59 | 10 | 17 | 7 | ratio only | GCP |
| LAB-28 | `aws-certified-ai-practitioner-exam-prep` (AIF-C01) | 75 | 16 | 22 | 6 | D4 | AWS |
| LAB-29 | `cloud-computing-fundamentals` | 47 | 8 | 14 | 6 | ratio only | CNCF and other |
| LAB-30 | `microsoft-azure-fundamentals` (AZ-900) | 53 | 10 | 16 | 6 | D1 | Azure |
| LAB-31 | `aws-certified-sysops-administrator` (SOA-C03) | 74 | 17 | 22 | 5 | ratio only | AWS |
| LAB-32 | `microsoft-certified-azure-administrator-associate` (AZ-104) | 71 | 16 | 21 | 5 | D1 | Azure |
| LAB-33 | `microsoft-certified-azure-developer-associate` (AI-200) | 57 | 12 | 17 | 5 | ratio only | Azure |
| LAB-34 | `azure-ai-fundamentals-ai-901-exam-prep` (AI-901) | 57 | 13 | 17 | 4 | ratio only | Azure |
| LAB-35 | `ckad-exam-prep` (CKAD) | 66 | 15 | 19 | 4 | D5 | CNCF and other |
| LAB-36 | `github-copilot-gh-300-exam-prep` (GH-300) | 59 | 20 | 24 | 4 | D1, D3 | GitHub |
| LAB-37 | `hashicorp-vault-associate-exam-prep` (Vault Associate (003)) | 60 | 20 | 24 | 4 | D4, D8, D9 | CNCF and other |
| LAB-38 | `aws-certified-security-specialty-exam-prep` (SCS-C03) | 86 | 22 | 25 | 3 | ratio only | AWS |
| LAB-39 | `github-administration-gh-100-exam-prep` (GH-100) | 79 | 21 | 23 | 2 | D5 | GitHub |
| LAB-40 | `capa-argo-exam-prep` (CAPA) | 54 | 17 | 18 | 1 | D4 | CNCF and other |
| LAB-41 | `cks-exam-prep` (CKS) | 51 | 17 | 18 | 1 | SH | CNCF and other |
| LAB-42 | `generative-ai-on-aws-bedrock` | 49 | 13 | 14 | 1 | ratio only | AWS |
| LAB-43 | `google-cloud-professional-cloud-devops-engineer-exam-prep` (Professional Cloud DevOps Engineer) | 63 | 18 | 19 | 1 | D5 | GCP |
| LAB-44 | `llmops-running-ai-in-production` | 46 | 13 | 14 | 1 | ratio only | CNCF and other |
| LAB-45 | `networking-for-cloud-and-devops` | 50 | 14 | 15 | 1 | ratio only | CNCF and other |

Streams: GCP 60, AWS 84, Azure 67, CNCF and other 47, GitHub 6.

## LAB-10: Google Cloud Professional Agentic Architect, 13 new labs

Today's 17 labs map to the exam guide like this: 1.1 prompts (02-1), 1.2 enterprise data (02-2), 2.1 MCP and
patching (03-1, 03-2), 2.2 rules, skills, hooks (03-2), 3.1 ADK and memory (04-1, 04-2), 3.2 RAG and identity
(05-1, 05-2), 3.3 multi-agent and A2A (06-1, 06-2), 4.1 evaluation (07-1, 07-2), 4.2 Cloud Run and tracing
(08-1, 08-2), 5.x Model Armor and human approval (09-1, 09-2).

No hands-on practice today: state-based flows, multimodal ingestion, sandboxed coding agents, Agents CLI and
subagents, model choice (Model Garden, open vs proprietary), custom MCP server and Agent Registry, reranking,
Agent Runtime with Memory Bank, continuous evaluation, troubleshooting loops, OAuth tool auth, Principal Access
Boundary, Agent Gateway, Sensitive Data Protection.

| New lab (key planned) | Objective |
|---|---|
| 02-3 Build a state-based flow in CX Agent Studio: pages, routes and event handlers | 1.1 |
| 02-4 Build a no-code agent in Gemini Enterprise Workflow Builder connected to a data store (trial) | 1.1, 1.2 |
| 02-5 Bring images, audio and video into an agent's data with Gemini and Agent Search | 1.2 |
| 03-3 Run a coding agent in a Cloud Workstations sandbox to refactor and speed up a service | 2.1 |
| 04-3 Choose a model: Gemini versus an open model from Model Garden in the same ADK agent | 3.1 |
| 04-4 Use Agents CLI to scaffold, evaluate and deploy an agent, with its skills in your coding agent | 2.2, 3.1 |
| 05-3 Write a custom MCP server over Firestore and register it in Agent Registry | 3.2 |
| 05-4 Build a RAG Engine corpus and measure the effect of reranking | 3.2 |
| 06-3 Deploy to Agent Runtime with managed sessions and Memory Bank | 3.1, 3.3, 4.2 |
| 07-3 Run the evalset on every commit with Cloud Build and fail below a threshold | 4.1 |
| 08-3 Troubleshoot a looping agent and slow tool calls with logs, traces and limits | 4.2 |
| 09-3 Call a protected tool with OAuth 2.0, limit the agent with a Principal Access Boundary policy and watch it in Agent Gateway | 5.1, 5.2 |
| 09-4 Redact personal data in tool results with Sensitive Data Protection | 5.2 |

Exact names and steps are checked against the official docs when each lab is written (Agents CLI:
`uvx google-agents-cli`, `agents-cli scaffold | eval run | deploy`; CX Agent Studio builds on the flow, page,
route and state-handler model).
