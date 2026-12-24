# Jobs behind each learning path (research, December 2026)

Researched 24 Dec 2026. Internal research for the owner and for path pages, marketing and the job board.

## How this was done

- For each path I read real job ads, India first, mostly posted between September and December 2026. They came from
  company boards (Ashby, Greenhouse, Workable, Lever, Built In company pages) and from aggregators that copy the
  full ad (freehire.me, fdejobsboard.com, jobpilot, getmereferred, cutshort).
- **Counts are out of the ads I read in full** (for example "9 of 12"). Where only a search snippet was available,
  the ad is marked *(snippet)* in the sources, and I counted only the skills the snippet named.
- Some ads have closed since they were posted. That is fine for skill counts, but don't link learners to them.
- **Gap rule:** a skill that about 40% or more of the ads ask for and that no course on the path teaches.
- **Verdict on NEW? courses:** "backed (X of Y ads)" means X of the Y ads asked for what the course would teach.
- Limits: LinkedIn and Naukri pages could not be fetched, so service-company ads (TCS, Infosys, Wipro and similar)
  are under-represented. Amazon job pages redirected to a page that would not load, so AWS ads come from mirrors.
  Sample sizes are small (10–13 per path), so treat the counts as direction, not statistics.

---

## 1. Forward Deployed Engineer (13 ads, all India)

| Role | What the work is | Experience asked |
|---|---|---|
| Forward Deployed Engineer | Sits with customer teams to scope, build and ship AI workflows, then hardens them in production. | 2–5 years; senior and staff posts 5–10+ |
| AI Deployment Engineer | Installs and runs AI platforms in customer clouds or data centres; Kubernetes, Linux, customer IT. | 3–8 years |
| AI Solutions Engineer | Discovery, demos and proofs of concept; tunes prompts and agents; onboards customers. | 0–3 years (entry-friendly at AI startups) |
| Associate Deployment Strategist | Day-to-day client contact for AI agent rollouts: prompts, spreadsheets, SQL, reporting. | 0–1 year (freshers welcome) |

FDE is mostly a mid-level title in India. The entry doors are "AI Solutions Engineer" and "Associate Deployment
Strategist" at voice-AI and agent startups (Bolna AI, Blue Machines AI).

**Top skills (of 13)**

| Skill | Count |
|---|---|
| Customer-facing work: discovery, communication, owning outcomes | 13 |
| LLM apps, prompts, GenAI | 11 |
| Python | 10 |
| AI agents and agent workflows | 8 |
| Cloud (AWS / Azure / GCP) | 7 |
| Travel or on-site work with customers | 7 |
| RAG | 6 |
| Evals and LLM quality metrics | 6 |
| APIs and system integrations | 5 |
| SQL | 5 |
| Demos, proofs of concept, workshops | 5 |
| Production observability and reliability | 5 |
| Docker / Kubernetes | 4 |
| TypeScript / Node.js | 3 |

**Gaps:** agents (8 of 13) are taught only lightly through "tools" in AI Builder. APIs and integrations (5) plus SQL (5)
together appear in 8 of 13 ads. The SQL lab in Working With Customers covers part of this.

**NEW? course verdicts**
- **AI Agents and MCP: backed (8 of 13 ads ask for agents).** MCP itself is **not** in any of the 13 India FDE ads.
  It does appear in several US FDE ads (custom MCP servers, FastMCP, agent SDKs). Build it as an agents course with
  MCP as one module, not as an MCP course.
- **APIs, SQL and Integrations for AI Engineers: backed (8 of 13 ask for APIs/integrations or SQL).** Telnyx asks for
  OpenAPI, REST/GraphQL, auth, rate limits and idempotency. Blue Machines asks for APIs, WebSockets and OAuth2/JWT.
  Maxima asks for billing-system integrations.

**Is the path enough to get a job?** For the junior doors (AI Solutions Engineer, Deployment Strategist), yes, with a
portfolio of two or three customer-style builds. For the FDE title, ads want 2–5 years of shipping software, so the
path gets a career-switcher ready to apply, not hired straight off. Say this honestly on the page.

---

## 2. Generative AI Engineer (10 ads, India; plus a 30-ad India tally)

| Role | What the work is | Experience asked |
|---|---|---|
| Generative AI Engineer | Builds LLM features: RAG pipelines, tool calling, vector search, served behind APIs. | 0–4 years; many 2–4 |
| AI Engineer | Ships production AI systems end to end: Python services, LLM APIs, evaluation, monitoring. | 2–7 years |
| Agentic AI Engineer | Multi-agent workflows with LangGraph or similar, tool use, memory, MCP and A2A. | 2–6 years; rarely entry |
| LLM Application Developer (Bedrock / Azure OpenAI) | Builds GenAI apps on managed cloud model services and wires them into enterprise systems. | 3–6 years |

Entry-level is real here: Evnek (0–1 year) and HCLTech (1–4 years, freshers with strong GitHub projects considered).

**Top skills (of 10)**

| Skill | Count |
|---|---|
| LLMs / GenAI | 10 |
| LangChain / LangGraph / LlamaIndex | 10 |
| Python | 9 |
| AI agents, multi-agent | 9 |
| REST APIs, FastAPI / Flask | 9 |
| RAG | 8 |
| Vector databases and embeddings | 8 |
| Cloud model services (Bedrock, Azure OpenAI) | 7 |
| Evals | 5 |
| SQL / databases | 4 |
| Docker / Kubernetes | 4 |
| Git and CI/CD | 4 |
| MCP | 3 |
| Fine-tuning | 3 |

A separate tally of 30 India AI-engineer ads (buildaicareers.com, Nov 2026) agrees: Python 25, LLMs 23, cloud 19,
monitoring/MLOps 16, agents 15, RAG 15, evaluation 13, SQL 10, Docker/K8s 9, TypeScript 9, MCP 5.

**Gaps:** API building with FastAPI/Flask (9 of 10). Agent frameworks, LangGraph especially (9 of 10).

**NEW? course verdicts**
- **AI Agents and MCP: backed (9 of 10 ask for agents; 3 of 10 name MCP).** Synechron, Xponentium and Microcom
  name MCP; Xponentium also names A2A and Bedrock AgentCore.
- **APIs, SQL and Integrations: backed (9 of 10 ask for REST APIs or FastAPI).** SQL is weaker (4 of 10). Make it
  API-first.

---

## 3. AI Solutions Architect (11 ads, India)

| Role | What the work is | Experience asked |
|---|---|---|
| AI Solutions Architect | Designs enterprise GenAI on AWS, Azure or GCP: RAG, agents, security, cost, scale. | 5–15 years; rarely entry |
| GenAI Architect | Sets the reference architecture, frameworks and governance for GenAI and agents. | 8–15 years |
| Specialist Solutions Architect, GenAI (cloud vendor) | Advises customers on the vendor's AI services; demos and reference designs. | 3–7+ years |
| Associate Solutions Architect (Data and AI) | Junior architect at a consultancy or training firm. | 1–3 years (the realistic entry point) |

Be honest on the page: this is a second-job title. Most ads ask for 5+ years. The path suits people who already
work in cloud or software.

**Top skills (of 11)**

| Skill | Count |
|---|---|
| Cloud platforms (AWS / Azure / GCP) | 11 |
| Architecture design, non-functional requirements (scale, availability, latency, DR) | 11 |
| GenAI, LLMs, RAG, vector search | 10 |
| Agents and orchestration (LangGraph, AutoGen, AgentCore, Semantic Kernel) | 7 |
| Communicating trade-offs to business and technical people | 7 |
| Security, privacy, governance, responsible AI | 6 |
| Certifications preferred (Azure SA/AI Engineer, AWS Professional) | 5 |
| MLOps, CI/CD, monitoring | 4 |
| Data platforms (data lakes, Snowflake, big data) | 4 |
| Python | 3 |

**Gaps:** system design and architecture trade-offs (all 11; certification prep courses teach services, not how to
design and defend a design). Agents (7 of 11). Security and governance (6 of 11).

**NEW? course verdicts**
- **AI Agents and MCP: backed (7 of 11).** MCP is named in the HCLTech AI Solution Architect ad.
- **Cloud Architecture and System Design: backed (11 of 11).** Every ad asks for designing for scale, availability,
  security and cost.

---

## 4. AI-Powered Professional (12 ads; India plus 2 remote)

| Role | What the work is | Experience asked |
|---|---|---|
| AI Automation Specialist | Builds no-code automations in n8n, Make or Zapier, connected to ChatGPT, Claude or Gemini. | 0–3 years |
| AI Adoption / Enablement Specialist | Trains staff on ChatGPT, Copilot and Gemini; writes prompts and guides; tracks adoption. | 1–3 years |
| AI Operations Associate | Runs and monitors AI tools and workflows for a team, fixes failures, reports quality. | 0–2 years |

Pay seen: ₹5.4–12 LPA (Shivalik, Faridabad), ₹5–7 LPA (Jewelex AI Adoption Specialist, Mumbai), and ₹20–30k a month
at the low end (MidChains, Chandigarh).

**Top skills (of 12)**

| Skill | Count |
|---|---|
| Hands-on prompting with ChatGPT / Claude / Gemini | 11 |
| Communication, training others, writing SOPs | 8 |
| No-code automation (n8n, Make, Zapier, Power Automate) | 6 |
| AI APIs (OpenAI, Anthropic, Gemini) inside automations | 5 |
| APIs and webhooks basics | 4 |
| Spreadsheets / Google Sheets / Airtable | 4 |
| Microsoft 365 Copilot / Copilot Studio | 4 |
| Basic Python | 4 |
| Mapping business processes, finding use cases | 4 |
| CRM tools (HubSpot, GoHighLevel) | 2 |

**Gaps:** teaching AI to colleagues and writing guides (8 of 12) is not clearly taught. Check whether Prompting for
Professionals covers it; if not, add a lesson rather than a new course. Microsoft 365 Copilot (4 of 12) is below the
line but worth a lesson, since many Indian employers run Microsoft 365.

---

## 5. Cloud Administrator (12 ads, India)

| Role | What the work is | Experience asked |
|---|---|---|
| Cloud Support Associate / Engineer | Troubleshoots cloud issues across Linux, networking and core services, often in shifts. | 0–2 years (freshers hired) |
| Cloud Operations Engineer (L1/L2) | Day-to-day Azure and AWS operations: VMs, backup, monitoring, patching, tickets under ITIL. | 2–6 years |
| Azure / AWS Administrator | Manages identity, networks, storage and compute; scripts routine tasks. | 2–5 years |
| Cloud Engineer | Builds and runs infrastructure with Terraform, CI/CD and containers. | 0–3 entry; 5+ senior |

**Top skills (of 12)**

| Skill | Count |
|---|---|
| Linux administration | 9 |
| Networking (DNS, TCP/IP, VPC/VNet, load balancers) | 8 |
| Azure | 8 |
| AWS | 8 |
| Scripting (Bash, PowerShell, Python) | 8 |
| Monitoring and logging (CloudWatch, Azure Monitor, Log Analytics) | 5 |
| Terraform / IaC | 5 |
| Docker / Kubernetes | 5 |
| CI/CD | 5 |
| IAM / RBAC | 4 |
| Windows Server | 4 |
| AZ-104 / AWS associate cert named | 4 |

**Gaps:** none at the 40% line once Observability (coming soon) ships. Watch Windows Server with PowerShell (4 of 12)
and ITIL/ServiceNow incident and change work (3 of 12). Several ops roles run 24/7 shifts, which is worth saying on
the path page.

---

## 6. DevOps Engineer (12 ads, India)

| Role | What the work is | Experience asked |
|---|---|---|
| DevOps Engineer | CI/CD pipelines, containers, Kubernetes deployments, Terraform. | 0–3 entry; most 3–6 |
| Junior DevOps / L1 Support Engineer | Monitoring, L1 incidents, Bash and Python scripts, shift work. | 0–2 years |
| Build and Release Engineer | Build pipelines, versioning and releases with Jenkins or GitHub Actions. | 2–8 years |
| AWS / Azure DevOps Engineer | DevOps on one cloud: EKS or AKS, IaC, cloud pipelines. | 3–7 years |

Entry posts found: AlphaGrep (0–2), Softmason (0–3, freshers), Miratech "Junior" (2+).

**Top skills (of 12)**

| Skill | Count |
|---|---|
| Python | 11 |
| Kubernetes | 10 |
| Cloud (AWS / Azure / GCP) | 9 |
| Terraform | 9 |
| Linux | 8 |
| Docker | 8 |
| Networking basics | 8 |
| Bash / shell | 7 |
| GitHub Actions | 6 |
| Prometheus / Grafana / monitoring | 6 |
| Jenkins | 5 |
| Ansible / config management | 5 |
| AI-assisted coding tools (Cursor, Claude Code, Copilot) | 5 |
| Argo CD / GitOps | 4 |

**NEW? course verdict**
- **Jenkins: Zero to Pro: backed, moderately (5 of 12 ads = 42%).** JFrog (with Groovy), HPE (CloudBees), TCS,
  Softmason and APPIT ask for it. Three more Naukri-sourced listings (Twixor, Bahwan CyberTek, GSSTech) also require
  Jenkins, but I found them by searching for Jenkins, so they are not in the count. Product companies lean to GitHub
  Actions; IT-services firms still run Jenkins, and several release-engineer ads mention moving from Jenkins to
  GitHub Actions. Build it as a shorter course that ends with a "migrate to GitHub Actions" lab.

**Other gap:** AI-assisted coding tools for ops work (5 of 12). AI Coding Assistants is already in the catalogue;
add it to this path.

---

## 7. Cloud Solutions Architect (10 ads, India)

| Role | What the work is | Experience asked |
|---|---|---|
| Cloud Solutions Architect | Designs secure, scalable cloud systems; leads reviews and workshops. | 5–14 years; rarely entry |
| Cloud Migration Architect | Discovery, wave planning, cutover and rollback between data centres and clouds. | 8+ years |
| AWS / Azure Solutions Architect | Landing zones, multi-account design, Well-Architected reviews, cost. | 2–5 at the low end, mostly 8+ |
| Associate Cloud Architect | Junior architect at a consultancy, designing under a lead. | 1–3 years |

**Top skills (of 10)**

| Skill | Count |
|---|---|
| At least one major cloud, often two | 10 |
| Architecture and design trade-offs | 10 |
| Security, IAM, governance, compliance | 8 |
| Networking | 6 |
| Terraform / IaC | 6 |
| Landing zones and multi-account design | 5 |
| HA, DR and backup design | 5 |
| Kubernetes / containers | 5 |
| Client communication, workshops | 5 |
| Certification preferred (SA Associate or Professional, AZ-305) | 5 |
| Migration planning | 5 |
| Cost optimisation / FinOps | 4 |
| GenAI on cloud (Bedrock, AI services) | 4 |

**Gaps:** architecture and system design (10 of 10), security and governance (8 of 10), migration (5 of 10), HA/DR
(5 of 10).

**NEW? course verdicts**
- **Cloud Architecture and System Design: backed (10 of 10).** Include migration and DR modules; together they cover
  the next two gaps.
- **Cloud Security Fundamentals: backed (8 of 10 ask for security, IAM or governance).**

---

## 8. Cloud Security Engineer (12 ads, India)

| Role | What the work is | Experience asked |
|---|---|---|
| Cloud Security Engineer | Secures AWS/Azure/GCP: IAM, network controls, encryption, logging, posture, fixes. | 3–8 years |
| Cloud Security Analyst | Monitors security tools, triages alerts, writes CSPM policies. | 0–3 years (entry point) |
| DevSecOps Engineer | Security scanning and policy in pipelines, containers and IaC. | 4–8 years |
| Cloud Security Architect | Designs controls and governance across clouds. | 6–12 years |

Entry posts: Infosys Azure cloud security (0–4 years), Apexon Cloud Security Analyst (0–3, Prisma Cloud policies).

**Top skills (of 12)**

| Skill | Count |
|---|---|
| Cloud platform (AWS / Azure / GCP) | 12 |
| IAM, RBAC, least privilege | 9 |
| Encryption, key management, secrets | 6 |
| Logging, monitoring, SIEM (Sentinel, Splunk, ELK) | 6 |
| Network security (firewalls, NSGs, WAF, VPC) | 5 |
| Vulnerability management | 5 |
| DevSecOps / pipeline security | 5 |
| Compliance frameworks (NIST, ISO 27001, SOC 2, PCI) | 4 |
| CSPM tools (Wiz, Prisma, Defender for Cloud, Security Hub) | 4 |
| Kubernetes security | 4 |
| Scripting (Python, Bash, PowerShell) | 4 |

**Gaps:** the cross-cloud basics. IAM (9 of 12), secrets (6), logging/SIEM (6), network security (5) and
vulnerability management (5) are each taught only inside one vendor's exam prep, if at all.

**NEW? course verdict**
- **Cloud Security Fundamentals: backed (9 of 12 ask for IAM plus at least one of network security, secrets or
  logging).** Add CSPM and a compliance-frameworks overview.

Note: the ads still call the Azure security certificate "Azure Security Engineer Associate / AZ-500". I did not
check the SC-500 exam named in our plan.

---

## 9. Platform Engineer / SRE (11 ads, India)

| Role | What the work is | Experience asked |
|---|---|---|
| Site Reliability Engineer | Monitoring, alerts, SLOs, incident response, root cause, automation. | 2–6 years; few true entry |
| Platform Engineer | Internal platform: Kubernetes, IaC, CI/CD, observability, self-service. | 3–6 years |
| Production / Platform Reliability Engineer | Platform health in set hours; on-call and incident playbooks. | 2–5 years |

**Top skills (of 11)**

| Skill | Count |
|---|---|
| Observability (Prometheus, Grafana, Loki, Datadog) | 10 |
| Terraform / IaC | 9 |
| Cloud | 9 |
| Kubernetes | 8 |
| Python | 8 |
| Incident response, RCA, on-call | 8 |
| CI/CD | 7 |
| Linux internals | 6 |
| Networking | 5 |
| SLOs, SLIs, error budgets | 4 |
| GitOps / Argo CD | 4 |
| Helm | 3 |

**Gaps:** none at the 40% line, provided the coming-soon Observability and Platform Engineering and SRE courses
ship. Observability (10 of 11) and incident response (8 of 11) depend entirely on them, so they are the priority.

---

## 10. Technology paths (roles only)

| Path | Roles (experience) | Evidence |
|---|---|---|
| aws | AWS Cloud Engineer / Cloud Support Associate (0–3); AWS DevOps Engineer (3–7); AWS Solutions Architect (2–5 low end, mostly 8+) | AWS Cloud Support Associate, 2COMS EKS DevOps, MontyCloud, Persistent, Birlasoft, B&W AWS Cloud Security |
| azure-cloud-path | Azure Administrator / Cloud Ops Engineer (2–6); Azure DevOps Engineer (3–6); Azure Cloud Architect (8+) | Unisys, iNextLabs, Gruve L2, Lingaro, NVISH, Infosys Azure security |
| google-cloud-path | GCP DevOps / Cloud Engineer (2–6); GCP SRE (3+); Google Cloud Architect (associate 1–3, else 8+) | Candescent GCP DevOps II, Miratech, 66degrees SRE and Associate Cloud Architect, SMARTWORK |
| devops | DevOps Engineer (0–6); SRE (2–6); Build and Release Engineer (2–8) | sections 6 and 9 |
| ai | AI / GenAI Engineer (0–5); AI Automation Specialist (0–3); Forward Deployed Engineer (2–5+) | sections 1, 2 and 4 |
| docker-container-orchestration-path | Kubernetes / Platform Engineer (3–6); DevOps Engineer, containers (2–6); SRE (3–6) | weekday SRE, Falabella, Sarvam, 2COMS EKS, iNextLabs AKS |
| github | DevOps Engineer, GitHub Actions (2–6); Build and Release Engineer (2–8); DevSecOps / GitHub Security Engineer (4–8) | Everpure, JFrog, Candescent, Lingaro, HPE (self-hosted runners); Alvaria, Extreme Networks, Valtech release roles; HCLTech GitHub Security Engineer, S&P Global Sr DevSecOps, SysMind (CodeQL) |

GitHub path note: GitHub Actions appeared in 6 of 12 DevOps ads. GitHub Advanced Security and CodeQL appear in a
small but real set of India DevSecOps ads (HCLTech, S&P Global, SysMind), which backs GH-500 for security learners.

---

## 11. GitHub certification facts (official pages only)

Sources: the learn.microsoft.com certification pages and study guides. GitHub's own pages (learn.github.com,
formerly examregistration.github.com and resources.github.com) render with JavaScript and returned no text, so
nothing below comes from them.

| | GH-900 | GH-200 | GH-300 | GH-500 |
|---|---|---|---|---|
| Official title | GitHub Foundations | GitHub Actions | GitHub Copilot | GitHub Advanced Security |
| Level | Beginner | Intermediate | Intermediate | Intermediate |
| Duration | 100 min | 100 min | 100 min | 100 min |
| Questions | not stated | not stated | not stated | not stated |
| Price | not stated: "price based on the country or region in which the exam is proctored" | same | same | same |
| Price INR | not stated | not stated | not stated | not stated |
| Passing score | 700 | 700 | 700 | 700 |
| Delivery | Proctored; scheduled through Pearson VUE via Microsoft Learn. Online vs test centre not stated. | same | same | same |
| Languages | English, Spanish, Portuguese (Brazil), Korean, Japanese | same | same | same |
| Validity / renewal | No renewal needed (fundamentals policy) | Expires; free online renewal on Microsoft Learn in the 6 months before expiry. Term shown in your profile. | same as GH-200 | same as GH-200 |
| Skills measured as of | January 2026 | January 2026 | 7 August 2026 | July 2026 |
| Study guide updated (page metadata) | 30 Nov 2026 | 30 Nov 2026 | 30 Nov 2026 | 30 Nov 2026 |
| Cert page "Last Updated" | 02/19/2026 | 08/07/2026 | 08/07/2026 | 05/04/2026 |

The study guides link a general note that "Microsoft associate, expert, and specialty certifications expire
annually". The GitHub pages do not state the term for GitHub certifications, so tell learners to check their
Microsoft Learn profile. Third-party sites quote US$99 and about 60–75 questions, but these could not be confirmed
on an official page and should not be published.

**Skills measured**

GH-900 GitHub Foundations — https://learn.microsoft.com/en-us/credentials/certifications/github-foundations/
- Understand Git and GitHub basics 25–30%
- Work with GitHub repositories 10–15%
- Collaborate using GitHub 10–15%
- Apply modern development practices 10–15% (Actions, Copilot including agent mode, Codespaces)
- Manage projects with GitHub 5–10%
- Understand privacy, security, and administration 10–15%
- Explore the GitHub community 5–10%

GH-200 GitHub Actions — https://learn.microsoft.com/en-us/credentials/certifications/github-actions/
- Author and manage workflows 20–25%
- Consume and troubleshoot workflows 15–20%
- Author and maintain actions 15–20%
- Manage GitHub Actions for the enterprise 20–25%
- Secure and optimize automation 10–15% (OIDC, SHA pinning, script injection, artifact attestations)

GH-300 GitHub Copilot — https://learn.microsoft.com/en-us/credentials/certifications/github-copilot/
- Use GitHub Copilot responsibly 15–20%
- Use GitHub Copilot features 25–30% (IDE, Copilot CLI, agent mode, MCP, code review, org policies)
- Understand GitHub Copilot data and architecture 10–15%
- Apply prompt engineering and context crafting 10–15%
- Improve developer productivity with GitHub Copilot 10–15%
- Configure privacy, content exclusions, and safeguards 10–15%
- (The official list also shows a duplicate line "GitHub Copilot features 25–30%". It looks like a page error, so
  I left it out.)

GH-500 GitHub Advanced Security — https://learn.microsoft.com/en-us/credentials/certifications/github-advanced-security/
- Describe GitHub Security suites, features, and ecosystem 15–20%
- Configure and use Secret Protection (formerly secret scanning) 15–20%
- Configure and use supply chain security (formerly Dependabot/Dependency Review) 15–20%
- Configure and use Code Security (formerly Code Scanning with CodeQL) 10–15%
- Security operations: best practices, prioritization, and remediation 15–20%
- GitHub Security suites administration 10–15%

Study guides: https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/gh-900 (and gh-200,
gh-300, gh-500 at the same path).

---

## 12. Sources (company, title, URL)

### Forward Deployed Engineer
- Cursor, Forward Deployed Engineer - India — https://jobs.accel.com/companies/cursor-2-379534b5-1a2a-49fd-86d0-ccd3e256c4f0/jobs/95006906-forward-deployed-engineer-india
- Snowflake, Forward Deployed Engineer, Frontier Engineering — https://jobs.ashbyhq.com/snowflake/a276eb40-644b-4384-9d9a-bae1c263baa6
- Databricks, AI Engineer, AI FDE — https://databricks.com/company/careers/open-positions/job?gh_jid=8878948002
- Sarvam AI, Deployment Engineer — https://jobs.ashbyhq.com/sarvam/d2d593e6-be5a-4431-b1fa-86f18d1c7edf
- Telnyx, Forward Deployed Engineer, India — https://job-boards.greenhouse.io/telnyx54/jobs/7992730003
- Turing, Forward Deployed Engineer — https://job-boards.greenhouse.io/turing/jobs/6192725004
- MongoDB, Staff Forward Deployed AI Engineer — https://www.mongodb.com/careers/job/?gh_jid=8304154
- SambaNova, Forward Deployment Engineer — https://sambanova.ai/sambanova-available-positions/?gh_jid=6115612004
- Blue Machines AI, Forward Deployed Engineer (Voice AI) — https://apply.workable.com/j/99E7C7C77A
- Blue Machines AI, Associate Deployment Strategist — https://apply.workable.com/j/94372F444C
- Bolna AI, AI Solutions Engineer — https://jobs.ashbyhq.com/bolna/131e206f-3fd9-4905-9f4c-c3fdc4c32cc9
- Harness, Senior Software Engineer (Senior FDE) — https://www.harness.io/company/jobs/apply?gh_jid=5284038007
- Maxima, Deployment Engineer — https://jobs.ashbyhq.com/Maxima/632da5a7-b2a2-4190-9463-fc4391cefcfb
- Board used to find them: https://fdejobsboard.com/city/bengaluru/
- US MCP context (not counted): https://builtin.com/job/senior-forward-deployed-engineer/7770041 ; https://www.dice.com/job-detail/0d42ee57-c5ef-4256-ae70-ad9b97fa041d

### Generative AI Engineer
- Lynx Analytics, AI Engineer (Pune) — https://job-boards.greenhouse.io/lynxanalytics/jobs/8647303002
- Accordion, Lead AI Engineer (Hyderabad) — https://job-boards.greenhouse.io/accordionindia/jobs/7857591
- HCLTech, Generative AI Engineer (Noida) — https://jobpilot.suxrobgm.net/jobs/generative-ai-engineer-at-hcltech-b88cfa
- McLaren Strategic Ventures, GenAI Engineer LLM/RAG — https://freehire.me/jobs/generative-ai-engineer-llm-rag-mclaren-strategic-ventures-india-private-limited-266xhb75
- Synechron, AI / Generative AI Engineer — https://jobalert.world/jobs/ai-generative-ai-engineer-python-llms-rag-ai-agents-azure-openai-aws-bedrock-at-synechron-bangalore-ka-j9654
- Infosys, AWS Bedrock/Azure OpenAI Developer — https://jobpilot.suxrobgm.net/jobs/aws-bedrock-azure-open-ai-developer-at-infosys-6b6450
- Evnek Technologies, Generative AI Engineer (Junior) — https://freehire.me/jobs/generative-ai-engineer-evnek-technologies-fztizeye
- Coffeebeans, Agentic AI Engineer — https://freehire.me/jobs/coffeebeans-io-agentic-ai-engineer-langgraph-langchain-coffeebeans-consulting-grqtvlkh
- Xponentium, Agentic AI Engineer (AWS) — https://jobpilot.suxrobgm.net/jobs/agentic-ai-engineer-aws-at-xponentium-india-fdbc73
- Microcom, Generative AI Engineer (HN Who is hiring, Dec 2026) *(snippet)* — https://nchelluri.github.io/hnjobs/
- 30-ad India tally — https://buildaicareers.com/blog/ai-engineer-jobs-in-india/

### AI Solutions Architect
- Hitachi, Solution Architect - Applied AI — https://www.dreamworkhq.com/job/86a548cc-e3ff-4739-9894-f58c2d0f1f13
- Dentsu, Senior Solutions Architect (Cloud + AI) — https://freehire.me/jobs/senior-solutions-architect-cloud-ai-dentsu-qiq6kuzn
- Nous Infosystems, Generative AI Solutions Architect — https://getmereferred.com/in/job-listing/generative-ai-solutions-architect-nous-infosystems-inkabengaluru-12-to-15-years-experience-75f834a6-5607-4d1c-bfb8-42224ebb31e1
- Amazon, Senior AI Solution Architect (Mumbai) — https://simplify.jobs/p/401333e5-367f-4b83-82fb-86b3ad34ca26/Senior-AI-Solution-Architect
- Amazon, Solution Architect - AI, Cross Industries — https://jobs.anitab.org/companies/amazon-3-60ad394d-c673-4474-9694-344b0cae748f/jobs/83377294-solution-architect-ai-cross-industries
- HCLTech, AI Solution Architect I *(snippet)* — https://careers.hcltech.com/job/AI-Solution-Architect-I/1358076955/
- HCLTech, Sr Solution Architect (Bedrock, AgentCore) *(snippet)* — https://careers.hcltech.com/job/Sr-Solution-Architect/1364264655/
- BlueCloud, AI/ML Architect (Noida) *(snippet)* — https://indiacareers-sembridge.icims.com/jobs/27473/ai-ml-architect/job
- Diverse Lynx, GenAI/Agentic AI Architect *(snippet)* — https://www.ziprecruiter.in/jobs/602182175-genai-agentic-ai-architect-at-diverse-lynx
- VARITE, Azure AI Solutions Architect *(snippet)* — https://www.ziprecruiter.in/jobs/554448829-azure-ai-solutions-architect-at-varite-india-private-limited
- CloudThat, Associate Solutions Architect *(snippet)* — https://cloudthat.keka.com/careers/jobdetails/128012

### AI-Powered Professional
- Shivalik Design, AI Automation Specialist — https://freehire.me/jobs/ai-automation-specialist-shivalik-design-pvt-ltd-krdzs2xq
- Webindia Inc, AI Automation Specialist — https://www.jobaaj.com/job/webindia-inc-ai-automation-specialist-india-1-to-3-years-2184923
- MidChains, AI Automation Specialist — https://jobs.hub71.com/companies/midchains-2/jobs/82239737-ai-automation-specialist
- Pavago, AI Automation Specialist (remote) — https://www.interviewpal.com/jobs/2073690900
- Weekday AI, AI Automation Engineer *(snippet)* — https://apply.workable.com/weekday-1/jobs/view/D1C845B57E.md
- Jewelex, AI Adoption Specialist (Mumbai) *(snippet)* — https://www.mployee.me/jobs/view/ai-adoption-specialist-in-mumbai-at-jewelex-india-100926004342/s1
- Eaton, Senior Specialist AI Enablement & Adoption (Pune) *(snippet)* — https://www.themuse.com/jobs/eaton/senior-specialist-ai-enablement-adoption
- Keyloop, Senior Co-pilot & AI Enablement Engineer *(snippet)* — https://careers.franciscopartners.com/companies/keyloop/jobs/75984008-senior-co-pilot-ai-enablement-engineer
- Zaintech, Microsoft 365 Copilot & AI Productivity Lead *(snippet)* — https://apply.workable.com/zaintech/jobs/view/AEECA081AC.md
- Jobgether, AI Enablement Specialist (India) *(snippet)* — https://jobs.lever.co/jobgether/f70676e2-4930-4b4b-8f9e-b77edbc2b709
- Bolna AI and Blue Machines AI entry roles — listed under FDE

### Cloud Administrator
- MongoDB, Associate Technical Services Engineer, Cloud — https://builtin.com/job/associate-technical-services-engineer-cloud/13887055
- Unisys, Senior Multi-Cloud Engineer - Azure — https://builtin.com/job/senior-multi-cloud-engineer-azure/13681690
- Alcon, Cloud Engineer, Platform Engineering & DevOps — https://builtin.com/job/cloud-engineer-platform-engineering-devops/13846870
- iNextLabs, Cloud Operations Engineer (Azure & DevOps) — https://freehire.me/jobs/cloud-operations-engineer-azure-devops-chennai-inextlabs-vwetm6u7
- Gruve via Jobgether, L2 Cloud Operations Engineer — https://freehire.me/jobs/l2-cloud-operations-engineer-azure-aws-jobgether-srbr4cgf
- Cyient, Cloud Engineer Fresher (hiring alert, not an ad) — https://cloudsoftsol.com/blog/cyient-cloud-engineer-fresher-hyderabad-2026/
- Aspire Systems, Cloud Engineer Fresher (hiring alert) — https://cloudsoftsol.com/blog/aspire-systems-cloud-engineer-fresher-chennai-2026/
- AWS, Cloud Support Associate *(snippet)* — https://amazon.jobs/en/jobs/2831892/cloud-support-associate
- AWS, Cloud Support Engineer (Deployment) *(snippet)* — https://amazon.jobs/en/jobs/2668559/cloud-support-engineer-deployment
- NICE, Cloud Operations Engineer (Pune) *(snippet)* — https://job-boards.eu.greenhouse.io/nice/jobs/4861487101
- Candescent, Cloud Operations Engineer *(snippet)* — https://www.dreamworkhq.com/job/3970ae59-4010-4680-b361-67cba40c38e2
- Pune Cloud Support Engineer L1 *(snippet, via search)* — https://in.indeed.com/hire/job-description/cloud-engineer

### DevOps Engineer
- Miratech, Junior DevOps Engineer — https://builtin.com/job/junior-devops-engineer/13743584
- AlphaGrep, DevOps Engineer — https://builtin.com/job/devops-engineer/12933520
- Softmason, DevOps Engineer (entry) — https://builtin.com/job/devops-engineer/12628637
- Everpure, DevOps Engineer — https://builtin.com/job/devops-engineer/13716920
- JFrog, DevOps Engineer — https://builtin.com/job/devops-engineer/12936762
- Optum, DevOps Engineer — https://builtin.com/job/devops-engineer/13133383
- 2COMS, AWS EKS DevOps Engineer — https://builtin.com/job/hiring-aws-eks-devops-engineer/13092662
- Candescent, GCP DevOps Engineer II — https://builtin.com/job/gcp-devops-engineer-ii/13059992
- Lingaro, Cloud DevOps Engineer — https://builtin.com/job/senior-devops-engineer/13096125
- HPE, Senior DevOps Engineer — https://builtin.com/job/senior-devops-engineer/12834093
- TCS, AWS DevOps Engineer with Terraform and Kubernetes — https://getmereferred.com/in/job-listing/aws-devops-engineer-with-terraform-and-kubernetes-tata-consultancy-services-inkabengaluru-2-to-5-years-experience-d18d1621-fc70-44d5-9f31-94d0c758d90e
- APPIT, DevOps (Hyderabad) *(snippet)* — https://cloudsoftsol.com/jobs/role/devops-engineer/
- Jenkins extra (not counted): Twixor https://www.mployee.me/jobs/view/devops-engineer-in-chennai-at-twixor-17092692397034081/s1 ; GSSTech https://apply.workable.com/gsstech-group/jobs/view/09C6276D66.md

### Cloud Solutions Architect
- Expectin, Cloud Architect AWS/Azure/GCP — https://freehire.me/jobs/cloud-architect-aws-azure-gcp-expectin-nyzeebo7
- NVISH, Cloud Architect - AWS/Azure Migration — https://freehire.me/jobs/cloud-architect-aws-azure-migration-nvish-solutions-wx3d7yds
- Wipro, Multi Cloud Architect with AI — https://freehire.me/jobs/multi-cloud-aws-azure-gcp-architect-with-ai-capabilities-wipro-c2a3hjrh
- SMARTWORK IT, Cloud Architect - Cloud Migration (GCP) — https://freehire.me/jobs/cloud-architect-cloud-migration-smartwork-it-services-3irveikf
- MontyCloud, Staff Cloud Solutions Architect - AWS — https://jobs.madrona.com/companies/montycloud/jobs/76453192-staff-cloud-solutions-engineer-aws
- Birlasoft, Cloud Architect (2–5 years) — https://getmereferred.com/job-listing/cloud-architect-birlasoft-bengaluru-2-to-5-years-experience-8d150b5f-4265-457d-8f19-9fc505b293cd
- Persistent Systems, AWS Solutions Architect — https://getmereferred.com/job-listing/aws-solutions-architect-persistent-systems-pune-2-to-5-years-experience-04f0a516-e27a-4330-b5e6-600a60ff1ba9
- Unisys and Dentsu (above); CloudThat Associate SA (above)

### Cloud Security Engineer
- Siera IT, Cloud Security Engineer — https://freehire.me/jobs/cloud-security-engineer-siera-it-services-private-limited-difbuclq
- Alignity, Cloud Security Engineers — https://freehire.me/jobs/cloud-security-engineers-alignity-solutions-246bfzji
- Moolya, Cloud Security Engineer — https://freehire.me/jobs/cloud-security-engineer-moolya-software-testing-kfc5oep7
- Sathva Cloud Tech, Cloud Security Architect/Engineer — https://freehire.me/jobs/cloud-security-architect-sathva-cloud-tech-gaewvyvy
- Wipro, Cloud Security — https://freehire.me/jobs/job-opportunity-cloud-security-wipro-tayhtpqw
- E Solutions, Cloud and Platform Security Engineer — https://freehire.me/jobs/cloud-and-platform-security-engineer-e-solutions-zj2ry5o6
- Black and White, AWS Cloud Security Engineer — https://freehire.me/jobs/aws-cloud-security-engineer-black-and-white-business-solutions-23djrnon
- Point72, Cloud Security Engineer — https://freehire.me/jobs/cloud-security-engineer-point72-nych6twg
- Photon, Cloud Security Engineer - BLR — https://freehire.me/jobs/cloud-security-engineer-blr-photon-gcys2nnz
- Infosys, Azure Cloud Security (0–4 years) *(snippet)* — https://www.jobaaj.com/job/infosys-azure-could-security-all-india-0-to-4-years-2170043
- Apexon, Cloud Security Analyst (0–3) *(snippet)* — https://getmereferred.com/job-listing/could-security-analyst-apexon-bengaluru-to-3-years-experience-8ce856a7-f4f1-42b6-a3c7-1e2a736a60e3
- EY, Azure Cloud Security Staff *(snippet)* — https://jobs.anitab.org/companies/ey-2/jobs/90453859-tc-cs-cyber-architecture-ot-and-engineering-azure-cloud-security-staff

### Platform Engineer / SRE
- New Era Technology, SRE / DevOps Engineer — https://builtin.com/job/site-reliability-engineer-sre-devops-engineer/13877007
- First Tek (client: refinery), Site Reliability Engineer — https://cutshort.io/job/Site-Reliability-Engineer-Bengaluru-Bangalore-First-Tek-Inc--XBJKKE3I
- AngelONE, Platform Engineer — https://freehire.me/jobs/platform-engineer-angelone-e5p3bm2t
- Weekday (client), Site Reliability Engineer — https://freehire.me/jobs/site-reliability-engineer-weekday-1-kqbn2pi4
- SPAN, Platform Infrastructure / SRE — https://freehire.me/jobs/platform-infrastructure-site-reliability-engineer-span-j2uds3qq
- Falabella India, Senior SRE — https://freehire.me/jobs/senior-site-reliability-engineer-falabella-india-dkpyn5c2
- Ascendion, SRE/DevOps — https://freehire.me/jobs/site-reliability-engineer-devops-bengaluru-ascendion-pfogrokf
- Agentic Universe, SRE (2–5 years) — https://freehire.me/jobs/site-reliability-engineer-platform-reliability-uptime-agentic-universe-sp6z2hzi
- Alcon (above)
- 66degrees, SRE (GCP DevOps) *(snippet)* — https://job-boards.greenhouse.io/66degrees/jobs/6129437004
- Applied Systems India, SRE *(snippet, via cutshort)* — https://cutshort.io/jobs/reliability-engineering-jobs

### GitHub path (roles)
- Alvaria CX, Release Engineer *(snippet)* — https://www.foundit.in/job/release-engineer-alvaria-cx-india-66333816
- Extreme Networks, Build and Release Engineer *(snippet)* — https://jobs.lever.co/extremenetworks/fadc75d9-d1d7-450d-9950-ab8d58f7091e
- Valtech, Release Engineer *(snippet)* — https://job-boards.eu.greenhouse.io/valtech/jobs/4892709101
- HCLTech, GitHub Security Engineer (GHAS) *(snippet)* — https://careers.hcltech.com/job/Information-&-Cybersec-Associate/1366541155/
- S&P Global, Sr DevSecOps Engineer (GHAS) *(snippet)* — https://www.efinancialcareers.com/jobs-India-Hyderabad-Sr_DevSecOps_Engineer.id25063091
- SysMind, DevSecOps Application Security (CodeQL) *(snippet)* — https://www.hirist.tech/j/devsecops-application-security-engineer-1661732
