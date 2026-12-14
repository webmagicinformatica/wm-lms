# Generation report: DevSecOps: Secure the Pipeline

Course `devsecops-secure-the-pipeline` · model `claude-opus-5-5` · updated 2026-12-14

## Counts

| | Done | Total |
|---|---:|---:|
| Lessons written for this course | 57 | 76 |
| Shared lessons reused from another course | 19 | |
| Lessons already recorded elsewhere (no new video) | 1 | |
| Lessons still missing | 0 | |
| Section quizzes (10 questions each) | 12 | 12 |
| Labs | 12 | 12 |

## Failures

None.

## Token usage and cost

83 API calls · input 32,920 · cache write 160,020 · cache read 2,523,244 · output 1,580,823 (thinking included) · **$17.26**

Prices (USD per million tokens): input $4, 5-minute cache write $5, cache read $0.20, output $20; Message Batches 50% off. Per-call detail: `usage.json`.

| Kind | Calls | Output tokens | USD |
|---|---:|---:|---:|
| lab | 12 | 323,448 | 3.36 |
| lesson | 58 | 1,144,799 | 12.13 |
| outline | 1 | 34,820 | 0.87 |
| quiz | 12 | 77,756 | 0.90 |

## Lessons

| # | Key | Title | Min | State |
|---:|---|---|---:|---|
| 001 | `devsecops-secure-the-pipeline.01` | Welcome: what you will secure, and how the course works | 3 | written |
| 002 | `core-security.01` | The CIA triad and thinking like an attacker | 5 | written |
| 003 | `devsecops-secure-the-pipeline.02` | What DevSecOps means: shift left, shift everywhere, shared ownership | 6 | written |
| 004 | `core-cicd.02` | Anatomy of a pipeline: triggers, jobs, stages, runners and artifacts | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 005 | `devsecops-secure-the-pipeline.03` | Threat modeling a CI/CD pipeline with the OWASP Top 10 CI/CD Security Risks | 7 | written |
| 006 | `devsecops-secure-the-pipeline.04` | Lessons from real supply-chain attacks: SolarWinds, Codecov, xz utils and tj-actions | 7 | written |
| 007 | `devsecops-secure-the-pipeline.05` | Frameworks in one picture: NIST SSDF, SLSA and OpenSSF Scorecard | 5 | written |
| 008 | `core-security.06` | Secrets: what not to hard-code, and where to keep them | 5 | written |
| 009 | `core-git.08` | Keeping secrets out of Git, and .gitignore | 5 | reused (written for git-for-beginners) |
| 010 | `gh-security.01` | Secret scanning and push protection | 6 | reused (written for git-for-beginners) |
| 011 | `gh-security.04` | Custom secret patterns, validity checks and push protection bypass control | 6 | written |
| 012 | `devsecops-secure-the-pipeline.06` | Catch secrets before the push: gitleaks and pre-commit hooks | 6 | written |
| 013 | `gh-actions.37` | Secrets and variables at repo, environment and org level | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 014 | `devsecops-secure-the-pipeline.07` | Fetching secrets at runtime: Vault, AWS Secrets Manager and Azure Key Vault from a pipeline | 6 | written |
| 015 | `devsecops-secure-the-pipeline.08` | When a secret leaks: revoke, rotate, investigate, then clean history | 6 | written |
| 016 | `core-security.03` | Least privilege and role-based access | 4 | written |
| 017 | `core-security.04` | Workload identity: roles, managed identities and OIDC federation | 6 | reused (written for github-actions-gh-200-exam-prep) |
| 018 | `gh-actions.38` | GITHUB_TOKEN vs personal access tokens, and least-privilege permissions | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 019 | `core-cicd.06` | Secrets and cloud access from pipelines: OIDC instead of keys | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 020 | `gh-actions.39` | OIDC to Azure and AWS in practice | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 021 | `devsecops-secure-the-pipeline.09` | Tight trust policies: subject claims, audiences and the any-repo mistake | 6 | written |
| 022 | `devsecops-secure-the-pipeline.10` | Auditing pipeline identities: CloudTrail, Entra sign-in logs and token permissions | 5 | written |
| 023 | `gh-actions.06` | pull_request vs pull_request_target, and choosing the right event safely | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 024 | `gh-actions.40` | Script injection and untrusted input | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 025 | `gh-actions.25` | Using Marketplace actions safely: verified creators, versions, SHA pinning | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 026 | `gh-actions.57` | Hardening the workflow files: CODEOWNERS, Dependabot for actions and code scanning | 6 | reused (written for github-actions-gh-200-exam-prep) |
| 027 | `gh-actions.22` | Self-hosted runners: when, how, and the risks | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 028 | `devsecops-secure-the-pipeline.11` | Runner hardening: ephemeral runners, egress control and what an attacker sees | 6 | written |
| 029 | `devsecops-secure-the-pipeline.12` | Auditing workflows with actionlint and zizmor | 6 | written |
| 030 | `gh-actions.49` | Actions policies: allow and deny lists, and required reviewers for actions | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 031 | `devsecops-secure-the-pipeline.13` | SAST, SCA, DAST and IaC scanning: what each finds and misses | 6 | written |
| 032 | `core-cicd.03` | Testing in the pipeline: unit, integration and quality gates | 5 | written |
| 033 | `gh-security.03` | Code scanning with CodeQL, security policies and the Security tab | 6 | reused (written for github-foundations-gh-900-exam-prep) |
| 034 | `gh-security.05` | CodeQL in depth: default vs advanced setup, query suites and triaging alerts | 7 | written |
| 035 | `devsecops-secure-the-pipeline.14` | Custom rules with Semgrep | 6 | written |
| 036 | `gh-security.06` | Bring any scanner to code scanning: SARIF upload and alert management | 6 | written |
| 037 | `gh-copilot.27` | Copilot for security and code quality | 6 | reused (written for github-copilot-gh-300-exam-prep) |
| 038 | `devsecops-secure-the-pipeline.15` | How vulnerability data works: CVE, GHSA, CVSS, EPSS and KEV | 6 | written |
| 039 | `gh-security.02` | Dependabot alerts, security updates and version updates | 6 | reused (written for git-for-beginners) |
| 040 | `gh-security.07` | Dependency review: block vulnerable and disallowed-license dependencies in pull requests | 6 | written |
| 041 | `devsecops-secure-the-pipeline.16` | Malicious packages: typosquatting, dependency confusion and install scripts | 7 | written |
| 042 | `devsecops-secure-the-pipeline.17` | License compliance basics for engineers | 5 | written |
| 043 | `devsecops-secure-the-pipeline.18` | Prioritising findings: reachability, exploitability and fix-or-accept decisions | 6 | written |
| 044 | `core-containers.03` | Images, layers, tags and digests | 8 | written |
| 045 | `core-containers.06` | Container security basics | 7 | written |
| 046 | `devsecops-secure-the-pipeline.19` | Smaller attack surface: multi-stage builds, distroless and hardened base images | 6 | written |
| 047 | `-` | Docker in CI with GitHub Actions: Build, Test, Scan, Push to GHCR + Caching | 8 | recorded in docker-zero-to-pro |
| 048 | `devsecops-secure-the-pipeline.20` | Scanning gates with Trivy: severity thresholds, ignore files, VEX and SARIF | 7 | written |
| 049 | `devsecops-secure-the-pipeline.21` | Dockerfile linting and misconfiguration checks: hadolint and Trivy config | 5 | written |
| 050 | `devsecops-secure-the-pipeline.22` | Keeping images patched: rebuild schedules, digest pinning and Dependabot for Docker | 5 | written |
| 051 | `core-security.10` | Software supply chain: dependencies, SBOMs and signing | 7 | written |
| 052 | `devsecops-secure-the-pipeline.23` | SLSA build levels and provenance, explained | 6 | written |
| 053 | `devsecops-secure-the-pipeline.24` | Generating SBOMs: SPDX vs CycloneDX, Syft and the dependency graph export | 6 | written |
| 054 | `devsecops-secure-the-pipeline.25` | Keyless signing with Sigstore cosign: Fulcio, Rekor and identities | 7 | written |
| 055 | `gh-actions.41` | Environments, approvals and artifact attestations | 7 | reused (written for devops-continuous-integration-and-deployment) |
| 056 | `devsecops-secure-the-pipeline.26` | Verify before you deploy: cosign verify, gh attestation verify and failing closed | 6 | written |
| 057 | `core-iac.06` | IaC in a pipeline: plan, review, apply and policy | 6 | written |
| 058 | `devsecops-secure-the-pipeline.27` | Scanning Terraform for misconfigurations: Checkov and Trivy config | 6 | written |
| 059 | `devsecops-secure-the-pipeline.28` | Policy as code with OPA and Rego | 7 | written |
| 060 | `devsecops-secure-the-pipeline.29` | Testing Terraform plans and manifests with Conftest in CI | 6 | written |
| 061 | `devsecops-secure-the-pipeline.30` | Exceptions without blind spots: suppressions, waivers and expiry dates | 5 | written |
| 062 | `k8s-security.01` | Pod Security Standards and Pod Security Admission | 6 | written |
| 063 | `k8s-security.02` | Admission policies with Kyverno: enforce rules and verify image signatures | 7 | written |
| 064 | `k8s-security.03` | RBAC least privilege for people, pipelines and service accounts | 6 | written |
| 065 | `k8s-security.04` | Runtime threat detection with Falco | 5 | written |
| 066 | `core-security.09` | Logging, audit trails and detection | 5 | written |
| 067 | `devsecops-secure-the-pipeline.31` | Cloud security posture in one picture: Security Hub, Defender for Cloud and Security Command Center | 6 | written |
| 068 | `devsecops-secure-the-pipeline.32` | DAST in the pipeline: OWASP ZAP baseline scans | 6 | written |
| 069 | `devsecops-secure-the-pipeline.33` | Security gates developers accept: thresholds, new-code-only and warn vs block | 6 | written |
| 070 | `gh-actions.50` | Governing workflows at scale: rulesets and required workflows | 6 | reused (written for devops-continuous-integration-and-deployment) |
| 071 | `gh-security.08` | Security overview, campaigns and coverage across an organization | 6 | written |
| 072 | `devsecops-secure-the-pipeline.34` | Responding to a compromised pipeline: contain, rotate, investigate | 6 | written |
| 073 | `devsecops-secure-the-pipeline.35` | Measuring a DevSecOps program: coverage, fix time and security champions | 5 | written |
| 074 | `devsecops-secure-the-pipeline.36` | Capstone brief: harden the pipeline end to end | 4 | written |
| 075 | `devsecops-secure-the-pipeline.37` | Capstone walk-through: the reference solution | 10 | written |
| 076 | `devsecops-secure-the-pipeline.38` | Interview questions on DevSecOps | 5 | written |
| 077 | `devsecops-secure-the-pipeline.39` | What next: GitHub Advanced Security, CKS and cloud security | 3 | written |
