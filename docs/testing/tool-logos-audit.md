# TL-01..05: tool logos for every course: audit and fix (24 Dec 2026)

Owner (24 Dec): "a lot of tools don't have proper images fixed for different courses." Official files only (P10-46).
Follow-up to UI-01..06 (#433, logos readable in both themes). Script: `set_tool_icons` (admin-scripts.md).

## Audit (TL-01)

From the live public catalog (58 courses, 213 tool and certification rows):

| Finding | Count | Detail |
|---|---:|---|
| No logo (letter fallback) | 148 tools on 43 courses | e.g. all 6 tools on AWS Security Specialty, 9 of 11 on CKA, 7 of 14 on Google Cloud Foundation |
| Generic glyph instead of the product's mark | 1 | systemd (a gear); OpenSSH (key) and Multipass (server) kept: no official file found for OpenSSH; Multipass's own mark is that server glyph |
| Wrong brand | 0 | every existing logo checked by eye (contact sheet `tool-logos-audit/existing-logos.png`) |
| Low resolution | 0 | bitmaps are 512 px or more; the rest are SVG |
| Course with no tools listed | 1 | AWS Foundation (shows no tool row at all) |
| Odd course-tool links | 0 fixed | the two retired certification badges are already owner items (Y-46, SC-500 badge similar) |

## Fix (TL-02)

`backend/app/scripts/set_tool_icons.py` with `data/tool_icons/` (manifest naming the source of every logo, README with
terms, 95 files, about 600 KB). Dry run by default, `--apply` to save, `--missing` to list tools still without a logo.
Tools that already have a logo are kept unless the entry says `replace`; tool names that match two rows are skipped,
never guessed; re-runs change nothing.

- **138 tools get their first logo**, on 42 courses; **systemd** gets its own mark; **AWS Foundation** is linked to
  9 tools it teaches (Amazon Web Services, IAM, VPC, EC2, S3, RDS, Lambda, CloudWatch, CloudFormation).
- **Sources:** the renderer's logo library (AWS Architecture Icons, Azure Public Service Icons, Google Cloud icons,
  CNCF artwork, Simple Icons), Azure Public Service Icons V25 (7 services), the projects' own repositories (kind, Envoy
  Gateway, Bicep, gVisor, systemd, Agent Development Kit, httpx, promptfoo), Simple Icons (Gemini family, Markdown,
  Mermaid, Pydantic, Ruff, SQLite, uv, WireGuard, OpenSSL, vLLM, Typer).
- **Parent or vendor marks** where the product has no mark of its own (noted per entry): kubectl, kubeadm, Kustomize,
  Gateway API → Kubernetes; PromQL, Alertmanager, Node exporter → Prometheus; Vault Agent, Vault Secrets Operator →
  Vault; Argo CD/Workflows/Rollouts/Events → Argo; AWS SAM, boto3, Strands Agents → AWS; Azure CLI, SDK, portal →
  Azure; Model Armor, VPC Service Controls, gcloud CLI → Google Cloud; certifications → their vendor.
- **No official file found (TL-05), keep the letter:** AppArmor, Calico, Google Workspace, Grok Build, LVM, LinkedIn, SELinux, SeaweedFS, nftables, tcpdump.

All new logos (contact sheet): `tool-logos-audit/new-logos.png`.

## Checks (TL-04)

| Check | Result |
|---|---|
| DB tests `tests/test_set_tool_icons_db.py` (manifest valid and unique; dry run saves and uploads nothing; `--apply` sets, keeps, replaces, skips ambiguous names, links once; re-run is a no-op) | 2 passed |
| Whole backend suite (local Postgres) | 158 passed |
| Every manifest file renders; no `<script>`, `<image>`, entities or external references in the SVGs | OK |
| Screenshots: this branch's site against the live API through a test proxy; **before** = today, **after** = the manifest applied as `--apply` would (catalog and 5 course pages, desktop 1440 and iPhone 13, light and dark; 56 shots) | see below |

Letters vs logos on the course pages (after): AWS Security Specialty 6 letters → 0, CKA 9 → 1 (Calico), Azure
Fundamentals 4 → 0, Google Cloud Foundation 7 → 0, AWS Foundation no tools → 9 logos; catalog first screens 21 → 1.
No horizontal scroll and no broken images in any shot. Black marks (Vault, GitHub) on dark cards are fixed by #433.

| View | Before | After |
|---|---|---|
| AWS Security Specialty, desktop | ![](tool-logos-audit/before-course-aws-security-desktop-light.jpg) | ![](tool-logos-audit/after-course-aws-security-desktop-light.jpg) |
| AWS Security Specialty, phone | ![](tool-logos-audit/before-course-aws-security-phone-light.jpg) | ![](tool-logos-audit/after-course-aws-security-phone-light.jpg) |
| CKA, desktop | ![](tool-logos-audit/before-course-cka-desktop-light.jpg) | ![](tool-logos-audit/after-course-cka-desktop-light.jpg) |
| Azure Fundamentals, desktop | ![](tool-logos-audit/before-course-az900-desktop-light.jpg) | ![](tool-logos-audit/after-course-az900-desktop-light.jpg) |
| AWS Foundation, desktop | ![](tool-logos-audit/before-course-aws-foundation-desktop-light.jpg) | ![](tool-logos-audit/after-course-aws-foundation-desktop-light.jpg) |
| Google Cloud Foundation, phone | ![](tool-logos-audit/before-course-gcp-foundation-phone-light.jpg) | ![](tool-logos-audit/after-course-gcp-foundation-phone-light.jpg) |
| Catalog cards, desktop | ![](tool-logos-audit/before-catalog-desktop-light-2.jpg) | ![](tool-logos-audit/after-catalog-desktop-light-2.jpg) |
| Catalog cards, phone, dark | ![](tool-logos-audit/before-catalog-phone-dark-2.jpg) | ![](tool-logos-audit/after-catalog-phone-dark-2.jpg) |

## Independent review

A separate agent checked every mapping against the live catalog and rendered all logos: no wrong brand. Applied: the
report itself (was missing); names matching two tools are skipped instead of taking the first; Agent Development Kit,
httpx and promptfoo now use their projects' own logos (were a parent mark / none); re-running no longer re-uploads
systemd; one wrong note. Kept: Gemini mark for Google AI Studio and Gemini Notebook (no official file of their own in
these sources); gVisor's wordmark and kind's padded logo (official files, small in a circle); Gmail and Sheets as the
library's one-colour marks.

## After merge (TL-03)

Actions → Run a course setup script → `set_tool_icons` with no args (dry run, check the list), then `--apply`, then
`--missing` (expect the 10 tools above).

**Run on 25 Dec** (after #444 deployed, `f1502bc`):

| Run | Actions run | Result |
|---|---|---|
| Dry run | 51699715076 | set 138, replaced 1 (systemd), not found 0, ambiguous 0, linked 1, already linked 8 |
| `--apply` | 51699815447 | APPLIED, same counts |
| Dry run again | 51699939972 | kept 139, already linked 9: nothing left to change |
| `--missing` | 51699893667 | 19: the 10 above plus 9 tools that courses gained after the audit |

The other 8 AWS Foundation links already existed (added with the course rebuild, OC4), so only Amazon CloudWatch was
linked. The API serves every new logo straight away; public pages follow within their five-minute cache.

### The 9 new tools (TL-06)

| Tool | Course | Logo | Source |
|---|---|---|---|
| Terraform Associate (cert) | hashicorp-certified-terraform-associate | Terraform mark | library `terraform` (the product the cert covers) |
| Amazon ECS | aws-foundation | `aws-ecs.svg` | library `aws-ecs` (AWS Architecture Icons) |
| FastAPI | apis-and-integrations-for-ai-engineers | Simple Icons `fastapi` | Simple Icons |
| HCL | terraform-associate-004-prep | HashiCorp mark | library `hashicorp`; HCL has no mark of its own, and Simple Icons' `hcl` is HCLTech |
| LangGraph | ai-agents-in-practice | Simple Icons `langgraph` | Simple Icons |
| Maven | jenkins-zero-to-pro | Simple Icons `apachemaven` | Simple Icons |
| Model Context Protocol | ai-agents-in-practice | Simple Icons `modelcontextprotocol` | Simple Icons |
| Postman | apis-and-integrations-for-ai-engineers | Simple Icons `postman` | Simple Icons |
| SonarQube | jenkins-zero-to-pro | Simple Icons `sonarqubeserver` | Simple Icons |

**Run after #479 (25 Dec):** dry run, then `--apply`: set 9, linked 1. The AWS Foundation rebuild (OC4) had
replaced its tool list and dropped Amazon CloudWatch, which the course still teaches, so it was linked again.
`--missing` then listed 12: the 10 above plus 2 tools from courses published that hour. Google Colab now has its
Simple Icons logo (TL-07). Microsoft Copilot has no official file in our sources: Simple Icons carries no Microsoft
marks, and GitHub Copilot is a different product. It keeps the neutral letter with the other 10 (owner, 25 Dec).

### Live site after the run

Four course pages on webmagicinformatica.com, light and dark, desktop (1440) and iPhone 13. No horizontal scroll and
no broken images in any of the 16 shots. The only letters left are Calico (CKA) and Grok Build (AI Coding
Assistants), both without an official logo. Dark logos (Helm, containerd, GitHub Copilot) turn light in the dark
theme (#433).

| Page | Logos | Letters |
|---|---|---|
| CKA Exam Prep | 10 | 1 (Calico) |
| AWS Foundation | 10 (was 10 letters) | 0 |
| AI Coding Assistants | 5 | 1 (Grok Build) |
| Linux: Zero to Pro | no tools section | n/a |

Files: `tool-logos-audit/live-<page>-<desktop|phone>-<light|dark>.jpg`.

## Every change

| Tool | Change | Source | Note | Courses |
|---|---|---|---|---:|
| Agent Development Kit | added | google/adk-python assets/agent-development-kit.png |  | 1 |
| Agent Platform | added | library `gcp-vertex-ai` | uses the Vertex AI mark (parent product or project) | 3 |
| Alertmanager | added | library `prometheus` |  | 1 |
| Amazon API Gateway | added | library `aws-api-gateway` |  | 1 |
| Amazon Bedrock | added | library `aws-bedrock` |  | 4 |
| Amazon Bedrock AgentCore | added | library `aws-bedrock-agentcore` |  | 2 |
| Amazon CloudWatch | added | library `aws-cloudwatch` |  | 2 |
| Amazon Comprehend | added | library `aws-comprehend` |  | 1 |
| Amazon DynamoDB | added | library `aws-dynamodb` |  | 2 |
| Amazon EC2 | added | library `aws-ec2` |  | 3 |
| Amazon EKS | added | library `aws-eks` |  | 1 |
| Amazon GuardDuty | added | library `aws-guardduty` |  | 1 |
| Amazon Nova | added | library `aws-nova` |  | 1 |
| Amazon OpenSearch Service | added | library `aws-opensearch` |  | 1 |
| Amazon RDS | added | library `aws-rds` |  | 1 |
| Amazon Rekognition | added | library `aws-rekognition` |  | 1 |
| Amazon Route 53 | added | library `aws-route-53` |  | 1 |
| Amazon S3 | added | library `aws-s3` |  | 4 |
| Amazon SageMaker AI | added | library `aws-sagemaker` |  | 2 |
| Amazon SQS | added | library `aws-sqs` |  | 1 |
| Amazon Textract | added | library `aws-textract` |  | 1 |
| Amazon VPC | added | library `aws-vpc` |  | 5 |
| Amazon Web Services | added | library `aws` |  | 1 |
| Argo CD | added | library `argo` |  | 2 |
| Argo Events | added | library `argo` |  | 1 |
| Argo Rollouts | added | library `argo` |  | 1 |
| Argo Workflows | added | library `argo` |  | 1 |
| Artifact Registry | added | library `gcp-artifact-registry` |  | 2 |
| AWS Backup | added | library `aws-backup` |  | 1 |
| AWS Budgets | added | library `aws-budgets` |  | 1 |
| AWS Certified AI Practitioner (cert) | added | library `aws` | uses the AWS mark (the certification's vendor) | 1 |
| AWS Certified Cloud Practitioner (cert) | added | library `aws` | uses the AWS mark (the certification's vendor) | 1 |
| AWS Certified Generative AI Developer - Professional (cert) | added | library `aws` | uses the AWS mark (the certification's vendor) | 1 |
| AWS CloudFormation | added | library `aws-cloudformation` |  | 2 |
| AWS CloudShell | added | library `aws-cloudshell` |  | 1 |
| AWS CloudTrail | added | library `aws-cloudtrail` |  | 1 |
| AWS CodeDeploy | added | library `aws-codedeploy` |  | 1 |
| AWS CodePipeline | added | library `aws-codepipeline` |  | 2 |
| AWS IAM | added | library `aws-iam` |  | 4 |
| AWS KMS | added | library `aws-kms` |  | 1 |
| AWS Lambda | added | library `aws-lambda` |  | 5 |
| AWS Organizations | added | library `aws-organizations` |  | 1 |
| AWS SAM | added | library `aws` | uses the AWS mark (parent product or project) | 1 |
| AWS Security Hub | added | library `aws-security-hub` |  | 2 |
| AWS Step Functions | added | library `aws-step-functions` |  | 1 |
| AWS Systems Manager | added | library `aws-systems-manager` |  | 2 |
| AWS Transit Gateway | added | library `aws-transit-gateway` |  | 1 |
| AWS WAF | added | library `aws-waf` |  | 1 |
| Azure AI Search | added | Azure Public Service Icons V25 |  | 1 |
| Azure Backup | added | library `azure-backup` |  | 1 |
| Azure Blob Storage | added | Azure Public Service Icons V25 |  | 1 |
| Azure Boards | added | library `azure-devops` |  | 1 |
| Azure CLI | added | library `azure` | uses the Microsoft Azure mark (parent product or project) | 1 |
| Azure Cloud Shell | added | library `azure-cloud-shell` |  | 1 |
| Azure Container Apps | added | Azure Public Service Icons V25 |  | 1 |
| Azure Content Understanding | added | library `azure-ai-foundry` | uses the Azure AI Foundry mark (parent product or project) | 2 |
| Azure Database for PostgreSQL | added | Azure Public Service Icons V25 |  | 1 |
| Azure Firewall | added | Azure Public Service Icons V25 |  | 1 |
| Azure Language | added | Azure Public Service Icons V25 |  | 1 |
| Azure OpenAI | added | library `azure-openai` |  | 2 |
| Azure Pipelines | added | library `azure-devops` |  | 1 |
| Azure portal | added | library `azure` | uses the Microsoft Azure mark (parent product or project) | 1 |
| Azure SDK | added | library `azure` | uses the Microsoft Azure mark (parent product or project) | 1 |
| Azure Speech | added | Azure Public Service Icons V25 |  | 2 |
| Bicep | added | Azure/bicep docs/images/BicepLogoImage.png |  | 2 |
| boto3 | added | library `aws` | uses the AWS mark (parent product or project) | 1 |
| Cilium | added | library `cilium` |  | 1 |
| Claude Code | added | library `claude` |  | 1 |
| Cloud Armor | added | library `gcp-cloud-armor` |  | 1 |
| Cloud Build | added | library `gcp-cloud-build` |  | 2 |
| Cloud Deploy | added | library `gcp-cloud-deploy` |  | 1 |
| Cloud KMS | added | library `gcp-cloud-kms` |  | 1 |
| Cloud Load Balancing | added | library `gcp-cloud-load-balancing` |  | 1 |
| Cloud Logging | added | library `gcp-cloud-logging` |  | 2 |
| Cloud Monitoring | added | library `gcp-cloud-monitoring` |  | 4 |
| Cloud Shell | added | library `gcp-cloud-shell` | uses the Cloud Shell (Google Cloud) mark (parent product or project) | 1 |
| containerd | added | library `containerd` |  | 2 |
| CoreDNS | added | library `coredns` |  | 2 |
| Envoy Gateway | added | envoyproxy/gateway site/assets/icons/logo.svg |  | 1 |
| etcd | added | library `etcd` |  | 1 |
| Falco | added | library `falco` |  | 1 |
| Gateway API | added | library `kubernetes` | uses the Kubernetes mark (parent product or project) | 2 |
| gcloud CLI | added | library `gcp` | uses the Google Cloud mark (parent product or project) | 2 |
| Gemini Cloud Assist | added | Simple Icons |  | 1 |
| Gemini Enterprise | added | Simple Icons |  | 1 |
| Gemini Enterprise Agent Platform | added | library `gcp-vertex-ai` | uses the Vertex AI mark (parent product or project) | 1 |
| Gemini Notebook | added | Simple Icons |  | 1 |
| GitHub Enterprise Cloud | added | library `github` |  | 1 |
| GitHub Enterprise Server | added | library `github` |  | 1 |
| Gmail | added | library `gmail` |  | 1 |
| Google AI Studio | added | Simple Icons |  | 2 |
| Google Cloud Certified Generative AI Leader (cert) | added | library `gcp` | uses the Google Cloud mark (the certification's vendor) | 1 |
| Google Cloud Digital Leader (cert) | added | library `gcp` | uses the Google Cloud mark (the certification's vendor) | 1 |
| Google Cloud VPC | added | library `gcp-vpc` |  | 1 |
| Google Gemini | added | Simple Icons |  | 1 |
| Google Kubernetes Engine | added | library `gcp-gke` |  | 3 |
| Google Sheets | added | library `google-sheets` |  | 1 |
| gVisor | added | google/gvisor g3doc/logo.png |  | 1 |
| HashiCorp Vault | added | library `vault` |  | 2 |
| HCP Terraform | added | library `terraform` |  | 1 |
| Helm | added | library `helm` |  | 5 |
| httpx | added | encode/httpx docs/img/butterfly.png |  | 1 |
| Istio | added | library `istio` |  | 1 |
| kind | added | kubernetes-sigs/kind logo/logo.svg |  | 5 |
| kubeadm | added | library `kubernetes` | uses the Kubernetes mark (parent product or project) | 1 |
| kubectl | added | library `kubernetes` | uses the Kubernetes mark (parent product or project) | 4 |
| Kustomize | added | library `kubernetes` | uses the Kubernetes mark (parent product or project) | 5 |
| Markdown | added | Simple Icons |  | 1 |
| Mermaid | added | Simple Icons |  | 1 |
| Microsoft Certified Azure Developer Associate (cert) | added | library `azure` | uses the Microsoft Azure mark (the certification's vendor) | 1 |
| Microsoft Certified: Azure AI Apps and Agents Developer Associate (cert) | added | library `azure` | uses the Microsoft Azure mark (the certification's vendor) | 1 |
| Microsoft Defender for Cloud | added | library `azure-defender-for-cloud` |  | 1 |
| Microsoft Foundry | added | library `azure-ai-foundry` | uses the Azure AI Foundry mark (parent product or project) | 3 |
| Model Armor | added | library `gcp` | uses the Google Cloud mark (parent product or project) | 1 |
| n8n | added | library `n8n` |  | 1 |
| Node exporter | added | library `prometheus` | uses the Prometheus mark (parent product or project) | 1 |
| Ollama | added | library `ollama` |  | 1 |
| OpenAI Codex | added | OpenAI organisation avatar on GitHub |  | 1 |
| OpenSSL | added | Simple Icons |  | 1 |
| OpenTelemetry | added | library `opentelemetry` |  | 1 |
| OpenTofu | added | library `opentofu` |  | 1 |
| Podman | added | library `podman` |  | 1 |
| promptfoo | added | promptfoo/promptfoo site/static/img/logo-panda.svg |  | 1 |
| PromQL | added | library `prometheus` |  | 1 |
| Pydantic | added | Simple Icons |  | 1 |
| Rocky Linux | added | library `rocky-linux` |  | 1 |
| Ruff | added | Simple Icons |  | 1 |
| Slack | added | library `slack` |  | 1 |
| SQLite | added | Simple Icons |  | 1 |
| Strands Agents | added | library `aws` | uses the AWS mark (parent product or project) | 1 |
| systemd | replaced | systemd brand site, systemd-logomark.svg | replaces a generic gear glyph with systemd's own mark | 2 |
| Typer | added | Simple Icons |  | 1 |
| uv | added | Simple Icons |  | 1 |
| Vault Agent | added | library `vault` | uses the Vault mark (parent product or project) | 1 |
| Vault Secrets Operator | added | library `vault` | uses the Vault mark (parent product or project) | 1 |
| vLLM | added | Simple Icons |  | 1 |
| VPC Service Controls | added | library `gcp` | uses the Google Cloud mark (parent product or project) | 1 |
| WireGuard | added | Simple Icons |  | 1 |
| Wireshark | added | library `wireshark` |  | 1 |
