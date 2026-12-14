# Generation report: CI/CD with GitHub Actions

Course `devops-continuous-integration-and-deployment` · model `claude-opus-5-5` · updated 2026-12-13

## Counts

| | Done | Total |
|---|---:|---:|
| Lessons written for this course | 61 | 61 |
| Shared lessons reused from another course | 0 | |
| Lessons already recorded elsewhere (no new video) | 1 | |
| Lessons still missing | 0 | |
| Section quizzes (10 questions each) | 12 | 12 |
| Labs | 12 | 12 |

## Failures

None.

## Token usage and cost

88 API calls · input 29,228 · cache write 81,500 · cache read 2,345,636 · output 1,490,102 (thinking included) · **$30.80**

Prices (USD per million tokens): input $4, 5-minute cache write $5, cache read $0.20, output $20; Message Batches 50% off. Per-call detail: `usage.json`.

| Kind | Calls | Output tokens | USD |
|---|---:|---:|---:|
| lab | 12 | 207,610 | 4.37 |
| lesson | 64 | 1,203,504 | 24.64 |
| quiz | 12 | 78,988 | 1.79 |

## Lessons

| # | Key | Title | Min | State |
|---:|---|---|---:|---|
| 001 | `devops-continuous-integration-and-deployment.01` | Welcome: what you will automate, and how this course maps to GH-200 | 3 | written |
| 002 | `core-cicd.01` | What CI and CD really mean | 5 | written |
| 003 | `core-cicd.02` | Anatomy of a pipeline: triggers, jobs, stages, runners and artifacts | 6 | written |
| 004 | `gh-actions.01` | How GitHub Actions works: events, workflows, jobs, steps, runners | 6 | written |
| 005 | `gh-actions.02` | Your first workflow from a starter template, in the browser | 8 | written |
| 006 | `gh-actions.03` | Repository events: push, pull_request and filters | 6 | written |
| 007 | `gh-actions.04` | Scheduled and manual runs: schedule and workflow_dispatch inputs | 6 | written |
| 008 | `gh-actions.05` | Webhook and cross-workflow events: repository_dispatch, workflow_run, issues, release | 5 | written |
| 009 | `gh-actions.06` | pull_request vs pull_request_target, and choosing the right event safely | 6 | written |
| 010 | `gh-actions.07` | Workflow-level settings: permissions, concurrency, defaults and run-name | 6 | written |
| 011 | `gh-actions.08` | Jobs and dependencies with needs | 5 | written |
| 012 | `gh-actions.09` | Contexts: github, env, vars, secrets, inputs, needs, matrix, job, steps, runner | 7 | written |
| 013 | `gh-actions.10` | Expressions and conditions: ${{ }}, if, status functions | 7 | written |
| 014 | `gh-actions.11` | Variables and environment: env, configuration variables (vars) and defaults | 5 | written |
| 015 | `gh-actions.12` | Service containers for databases and queues | 6 | written |
| 016 | `gh-actions.13` | YAML anchors and aliases, and editor tooling | 6 | written |
| 017 | `gh-actions.14` | Step and job outputs with GITHUB_OUTPUT and GITHUB_ENV | 6 | written |
| 018 | `gh-actions.15` | Artifacts: upload, download, retention | 6 | written |
| 019 | `gh-actions.16` | Caching dependencies the right way | 6 | written |
| 020 | `gh-actions.17` | Job summaries and status badges | 5 | written |
| 021 | `gh-actions.18` | Workflow commands: annotations, masking, groups | 6 | written |
| 022 | `gh-actions.19` | Matrix strategy: versions and operating systems | 6 | written |
| 023 | `gh-actions.20` | Reading and re-running matrix failures | 5 | written |
| 024 | `gh-actions.21` | GitHub-hosted runners: images, preinstalled tools and setup-* actions | 6 | written |
| 025 | `gh-actions.22` | Self-hosted runners: when, how, and the risks | 6 | written |
| 026 | `gh-actions.23` | Runner groups, networking and IP allow lists | 5 | written |
| 027 | `gh-actions.24` | Running jobs in containers | 6 | written |
| 028 | `gh-actions.25` | Using Marketplace actions safely: verified creators, versions, SHA pinning | 6 | written |
| 029 | `gh-actions.26` | Reusable workflows with workflow_call: inputs, secrets, outputs | 7 | written |
| 030 | `gh-actions.27` | Starter workflows and organization templates | 5 | written |
| 031 | `gh-actions.28` | Starter workflow vs reusable workflow vs composite action: which one, when | 5 | written |
| 032 | `gh-actions.29` | Managing workflows: disable vs delete, and run history | 5 | written |
| 033 | `gh-actions.30` | Calling the Actions REST API and gh CLI | 6 | written |
| 034 | `gh-actions.31` | Action types: JavaScript, Docker container and composite | 5 | written |
| 035 | `gh-actions.32` | action.yml metadata and folder structure | 6 | written |
| 036 | `gh-actions.33` | Build a composite action | 6 | written |
| 037 | `gh-actions.34` | Build a JavaScript action with the toolkit | 6 | written |
| 038 | `gh-actions.35` | Build a Docker container action | 5 | written |
| 039 | `gh-actions.36` | Versioning, releases and publishing to the Marketplace | 6 | written |
| 040 | `gh-actions.37` | Secrets and variables at repo, environment and org level | 6 | written |
| 041 | `gh-actions.38` | GITHUB_TOKEN vs personal access tokens, and least-privilege permissions | 6 | written |
| 042 | `core-cicd.06` | Secrets and cloud access from pipelines: OIDC instead of keys | 6 | written |
| 043 | `gh-actions.39` | OIDC to Azure and AWS in practice | 7 | written |
| 044 | `gh-actions.40` | Script injection and untrusted input | 6 | written |
| 045 | `gh-actions.41` | Environments, approvals and artifact attestations | 7 | written |
| 046 | `-` | Docker in CI with GitHub Actions: Build, Test, Scan, Push to GHCR + Caching | 8 | recorded in docker-zero-to-pro |
| 047 | `gh-actions.42` | Build and push images to GitHub Container Registry | 6 | written |
| 048 | `gh-actions.43` | Terraform plan on pull request, apply on merge | 7 | written |
| 049 | `core-cicd.05` | Deployment strategies: rolling, blue/green, canary and feature flags | 6 | written |
| 050 | `gh-actions.44` | Automated releases: tags, changelogs and GitHub Releases | 6 | written |
| 051 | `gh-actions.45` | Diagnosing failed runs: logs, debug logging and re-runs | 6 | written |
| 052 | `gh-actions.46` | Ten mistakes that make workflows slow or expensive | 6 | written |
| 053 | `gh-actions.47` | Retention and housekeeping with the REST API | 5 | written |
| 054 | `gh-actions.48` | Scaling workflows for a growing team | 6 | written |
| 055 | `gh-actions.49` | Actions policies: allow and deny lists, and required reviewers for actions | 6 | written |
| 056 | `gh-actions.50` | Governing workflows at scale: rulesets and required workflows | 6 | written |
| 057 | `gh-actions.51` | Managing runners, secrets and variables across an organization | 6 | written |
| 058 | `gh-actions.52` | Monitoring and auditing Actions | 6 | written |
| 059 | `devops-continuous-integration-and-deployment.02` | Capstone brief: from commit to production | 4 | written |
| 060 | `devops-continuous-integration-and-deployment.03` | Capstone walk-through: the reference solution | 10 | written |
| 061 | `devops-continuous-integration-and-deployment.04` | Interview questions on GitHub Actions | 5 | written |
| 062 | `devops-continuous-integration-and-deployment.05` | What next: the GH-200 exam, AZ-400, and DevSecOps | 3 | written |
