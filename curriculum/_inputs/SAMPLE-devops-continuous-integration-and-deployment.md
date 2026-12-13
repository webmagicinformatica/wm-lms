# Sample detailed outline: CI/CD with GitHub Actions

**Course slug:** `devops-continuous-integration-and-deployment`. The title stays the same. The content is rebuilt: today it is a 165-lesson legacy DevOps bootcamp; afterwards it covers GitHub Actions only. Docker, Kubernetes, Terraform and Ansible have their own courses.

**Level:** beginner to intermediate. **Prerequisite:** Git and GitHub: Zero to Pro (basic commits and pull requests).

**Size:** 12 sections, 62 lessons, about 5 hours of video, 12 quizzes (120 questions) and 11 labs (about 6.5 hours).

**Exam mapping:** every lesson is tagged with the official GH-200 domain it covers, using the Microsoft study guide "Skills measured as of January 2026":

| Tag | Domain | Weight |
|---|---|---|
| D1 | Author and manage workflows | 20–25% |
| D2 | Consume and troubleshoot workflows | 15–20% |
| D3 | Author and maintain actions | 15–20% |
| D4 | Manage GitHub Actions for the enterprise | 20–25% |
| D5 | Secure and optimize automation | 10–15% |

The course covers every bullet in the study guide. The GH-200 Exam Prep course then reuses these lessons and adds only exam-specific lessons (see the end of this document).

## How to read this outline

**Lessons**
- `REUSE core-cicd.02` means the lesson is shared and recorded once. Other courses that use it (AZ-400, AWS DevOps Pro, DVA) play the same video.
- `NEW gh-actions.07` means a new lesson in the shared GitHub Actions module. The GH-200 prep and AZ-400 reuse it.
- `COURSE` means the lesson belongs to this course only (intro, outro, capstone).

**Each lesson lists:**
- **After it:** what the learner can do once they have watched it.
- **Covers:** the points the video must teach.
- **Show:** what appears on screen.
- **Exam:** the GH-200 domain tag.

**Quizzes:** each quiz lists the 10 things its questions test, one question each.

**Labs:** each lab gives the environment, the share done in the GitHub web UI versus code or terminal, the steps, what proves the lab is done, and the clean-up.

Labs run in the learner's own free GitHub account plus Codespaces. About 70–80% of each lab is GitHub web UI: the Actions tab, the web editor, Settings and run logs. The rest is YAML and the `gh` CLI.

---

## Section 1. Why CI/CD, and your first workflow (5 lessons, 28 min)

1. **COURSE: Welcome: what you will automate, and how this course maps to GH-200** (3 min)
   - **After it:** the learner knows the course path, the labs setup and the exam link.
   - **Covers:** the pipeline we build by the end (test, build, image, deploy); free GitHub account limits for Actions minutes.
   - **Show:** the finished capstone pipeline running.
2. **REUSE core-cicd.01: What CI and CD really mean** (5 min)
3. **REUSE core-cicd.02: Anatomy of a pipeline: triggers, jobs, stages, runners and artifacts** (6 min)
4. **NEW gh-actions.01: How GitHub Actions works: events, workflows, jobs, steps, runners** (6 min). Exam: D1.
   - **After it:** the learner can map a YAML file to what runs where.
   - **Covers:** `.github/workflows/`; an event triggers a workflow, which has jobs, each job runs on a runner, and each job has steps; an action vs a `run:` step; minutes and billing on hosted runners (free for public repos, included minutes for private repos).
   - **Show:** an animated diagram of event, workflow, jobs on runners, and steps.
   - **Analogy:** a restaurant kitchen. The order is the event, the recipe card is the workflow, and the cooks at their stations are the runners.
5. **NEW gh-actions.02: Your first workflow from a starter template, in the browser** (8 min). Exam: D1, D2.
   - **After it:** the learner can create, run and read a workflow without leaving GitHub.
   - **Covers:** Actions tab, then "New workflow", then a starter workflow (Node.js CI); the web editor with schema help; commit; the run page with its job graph, logs and timings; the status badge.
   - **Show:** a real screen recording.

**Quiz (10 questions):**
1. Which folder holds workflow files.
2. Event vs workflow vs job vs step.
3. What a runner is.
4. Action vs `run:` step.
5. Billing for public vs private repos.
6. Where to find a run's logs.
7. What a starter workflow gives you.
8. A job that runs in parallel vs in sequence by default.
9. CI vs continuous delivery vs continuous deployment.
10. Reading a simple workflow and predicting what it does.

**Lab 1: Your first CI workflow from a starter template** (GitHub web UI 90%, 25 min)
1. Fork the course sample app (a small Node.js API with tests).
2. Actions tab: enable workflows on the fork.
3. New workflow: choose "Node.js", read each line, commit to `main`.
4. Open the run: expand the steps and find the test output.
5. Break a test in the web editor, commit, and watch the run fail; read the failing line.
6. Fix it and see the run turn green.
7. Add the status badge to the README.
- **Done when:** the README shows a passing badge and the run history shows one red and one green run.
- **Clean-up:** none (the free tier covers it).

---

## Section 2. Triggers and events (5 lessons, 29 min)

1. **NEW gh-actions.03: Repository events: push, pull_request and filters** (6 min). Exam: D1.
   - **After it:** the learner can trigger only on the branches and paths that matter.
   - **Covers:** `push` and `pull_request` with `branches`, `paths` and `tags` filters, including the `-ignore` forms; activity `types`; why a PR from a fork runs with a read-only token.
   - **Show:** the same commit triggering one workflow but not another.
2. **NEW gh-actions.04: Scheduled and manual runs: schedule and workflow_dispatch inputs** (6 min). Exam: D1.
   - **After it:** the learner can build a nightly job and a "Run workflow" button with typed inputs.
   - **Covers:** cron syntax in UTC; delays at busy times; scheduled workflows are disabled in a repo with no activity for 60 days; `workflow_dispatch` inputs (`string`, `boolean`, `choice`, `environment`, `number`), `required` and `default`; validating inputs.
   - **Show:** the Run workflow form in the UI.
3. **NEW gh-actions.05: Webhook and cross-workflow events: repository_dispatch, workflow_run, issues, release** (5 min). Exam: D1.
   - **After it:** the learner can chain workflows and react to events outside code.
   - **Covers:** `repository_dispatch` from an API call; `workflow_run` to run after another workflow; issue, comment and release events.
4. **NEW gh-actions.06: pull_request vs pull_request_target, and choosing the right event safely** (6 min). Exam: D1, D5.
   - **After it:** the learner can avoid the classic fork-PR secret leak.
   - **Covers:** the context and token each event gets; why `pull_request_target` plus checking out the PR's code is dangerous; safe patterns.
5. **NEW gh-actions.07: Workflow-level settings: permissions, concurrency, defaults and run-name** (6 min). Exam: D1, D5.
   - **After it:** the learner can stop duplicate runs and set least-privilege defaults.
   - **Covers:** `concurrency` groups with `cancel-in-progress`; `defaults.run.shell`; `run-name`; the top-level `permissions` block.

**Quiz (10 questions):**
1. A path filter that skips docs-only changes.
2. Cron in UTC.
3. Scheduled workflows in inactive repos.
4. Input types for `workflow_dispatch`.
5. When to use `repository_dispatch`.
6. `workflow_run` use case.
7. `pull_request` vs `pull_request_target` token rights.
8. Concurrency that cancels older runs.
9. A tag-triggered release workflow.
10. Reading the triggers of a given YAML file.

**Lab 2: Triggers that fit a real team** (UI 75%, YAML 25%, 30 min)
1. Add a `paths-ignore` filter so README edits don't run CI.
2. Prove it with two commits.
3. Add a `workflow_dispatch` "Manual smoke test" with a `choice` input (environment) and a `boolean` (verbose).
4. Add a nightly `schedule`.
5. Add `concurrency` so a new push cancels the running one.
6. Run the manual workflow from the UI with each input.
- **Done when:** the run list shows a skipped README push, a cancelled run and a manual run named from its inputs via `run-name`.

---

## Section 3. Workflow structure: jobs, steps, conditions and expressions (6 lessons, 36 min)

1. **NEW gh-actions.08: Jobs and dependencies with needs** (5 min). Exam: D1.
   - **After it:** the learner can design test, then build, then deploy job graphs, with fan-out and fan-in.
   - **Covers:** `needs`; what happens to downstream jobs when one fails.
   - **Show:** the job graph in the UI.
2. **NEW gh-actions.09: Contexts: github, env, vars, secrets, inputs, needs, matrix, job, steps, runner** (7 min). Exam: D1.
   - **After it:** the learner can find any piece of run metadata.
   - **Covers:** what each context holds and where it is available; dumping contexts with `toJSON` for debugging (and the risk of doing that with secrets).
3. **NEW gh-actions.10: Expressions and conditions: ${{ }}, if, status functions** (7 min). Exam: D1.
   - **After it:** the learner can run a step only when it should.
   - **Covers:** operators; `contains`, `startsWith`, `format`, `fromJSON` and `hashFiles`; `success()`, `failure()`, `always()` and `cancelled()`; parse-time vs runtime evaluation; why `if:` can omit `${{ }}`.
4. **NEW gh-actions.11: Variables and environment: env, configuration variables (vars) and defaults** (5 min). Exam: D1, D4.
   - **After it:** the learner can choose between `env:` at workflow, job or step level and repo or org `vars`.
5. **NEW gh-actions.12: Service containers for databases and queues** (6 min). Exam: D1.
   - **After it:** the learner can run integration tests against Postgres or Redis.
   - **Covers:** `services:` with image, ports, `options` health checks; job-in-container vs runner-host networking.
6. **NEW gh-actions.13: YAML anchors and aliases, and editor tooling** (6 min). Exam: D1, D2.
   - **After it:** the learner can reuse a block within one file and read merged mappings.
   - **Covers:** `&anchor`, `*alias` and `<<` merge; expanding them when reading a workflow; the VS Code GitHub Actions extension (schema completion, validation, run view).

**Quiz (10 questions):**
1. Job order with `needs`.
2. Which context holds a matrix value.
3. `if: failure()` vs `always()`.
4. `hashFiles` use.
5. `vars` vs `secrets`.
6. Parse-time vs runtime expressions.
7. Service container networking.
8. Health-check options.
9. Expanding a YAML anchor.
10. Fixing a wrong `if` condition.

**Lab 3: An integration-test pipeline with a database** (Codespaces 60% UI, 40% YAML, 35 min)
1. Open the sample app in a Codespace.
2. Add a `test` job with a Postgres service container and a health check.
3. Add `lint` in parallel, and `build` that `needs` both.
4. Add a step that runs only on `main` (`if:`).
5. Add a notify step that runs `if: failure()`.
6. Reuse the setup steps with a YAML anchor.
7. Push and read the graph.
- **Done when:** the graph shows lint and test in parallel, build after both, and the failure step running only on a deliberately broken commit.
- **Clean-up:** stop the Codespace.

---

## Section 4. Passing data: outputs, artifacts, caching and summaries (5 lessons, 29 min)

1. **NEW gh-actions.14: Step and job outputs with GITHUB_OUTPUT and GITHUB_ENV** (6 min). Exam: D1.
   - **After it:** the learner can pass a version number from one job to the next.
   - **Covers:** environment files (`GITHUB_OUTPUT`, `GITHUB_ENV`, `GITHUB_PATH`); job `outputs`; multi-line values.
2. **NEW gh-actions.15: Artifacts: upload, download, retention** (6 min). Exam: D1, D2.
   - **After it:** the learner can keep a build output and test reports.
   - **Covers:** `upload-artifact` and `download-artifact`; artifacts are immutable once uploaded; retention days (default 90, set per repo or org); downloading from the UI, with `gh run download` and through the REST API.
3. **NEW gh-actions.16: Caching dependencies the right way** (6 min). Exam: D1, D5.
   - **After it:** the learner can cut install time without stale caches.
   - **Covers:** `actions/cache` keys and `restore-keys`; `hashFiles` on lock files; built-in caching in `setup-node` and `setup-python`; cache scope by branch; cache vs artifact.
   - **Show:** run time before and after.
4. **NEW gh-actions.17: Job summaries and status badges** (5 min). Exam: D1.
   - **After it:** the learner can write a Markdown report to the run page.
   - **Covers:** `GITHUB_STEP_SUMMARY` (tables of test results and links); badges per workflow, branch and event.
5. **NEW gh-actions.18: Workflow commands: annotations, masking, groups** (6 min). Exam: D1, D3.
   - **After it:** the learner can surface errors on the exact file line and hide sensitive values.
   - **Covers:** `::error file=,line=::`, `::warning::`, `::notice::`, `::group::` and `::add-mask::`; the debug log via `ACTIONS_STEP_DEBUG`.

**Quiz (10 questions):**
1. Writing an output correctly.
2. Job outputs to `needs.<job>.outputs`.
3. Artifact vs cache.
4. Default artifact retention.
5. A good cache key.
6. `restore-keys` fallback.
7. What appears in a step summary.
8. Masking a value.
9. Creating an annotation.
10. Downloading artifacts with the CLI.

**Lab 4: Faster, more readable CI** (UI 70%, YAML 30%, 30 min)
1. Time a cold run.
2. Add dependency caching and time a warm run.
3. Compute an app version in one job and pass it as a job output to the build job.
4. Upload the test report as an artifact with 7-day retention.
5. Write a test summary table to `GITHUB_STEP_SUMMARY`.
6. Make a lint failure appear as an annotation on the file.
- **Done when:** the warm run is faster, the summary table shows, the artifact downloads from the UI, and the annotation points to the right line.

---

## Section 5. Matrix builds and runners (6 lessons, 34 min)

1. **NEW gh-actions.19: Matrix strategy: versions and operating systems** (6 min). Exam: D1, D2.
   - **After it:** the learner can test on 3 versions × 2 OSes in one job definition.
   - **Covers:** `strategy.matrix`; `include` and `exclude`; `fail-fast`; `max-parallel`; job names from matrix axes; the matrix limit per run; keeping the matrix small for cost.
2. **NEW gh-actions.20: Reading and re-running matrix failures** (5 min). Exam: D2.
   - **After it:** the learner can find which variant failed and re-run only that job.
   - **Covers:** correlating job names to axes; "Re-run failed jobs" vs a single job; re-running with debug logging.
3. **NEW gh-actions.21: GitHub-hosted runners: images, preinstalled tools and setup-\* actions** (6 min). Exam: D4.
   - **After it:** the learner can check what is installed and pin what matters.
   - **Covers:** `ubuntu-latest`, `windows-latest` and `macos-latest` labels and what "latest" moves to (image release notes; the Ubuntu 20.04 retirement; `windows-latest` moving to Windows Server 2025); the toolcache; `setup-*` actions; installing extra software at runtime; larger runners.
4. **NEW gh-actions.22: Self-hosted runners: when, how, and the risks** (6 min). Exam: D4.
   - **After it:** the learner can register a runner and decide if it is safe to use.
   - **Covers:** registering at repo, org or enterprise level; labels; ephemeral runners; why self-hosted runners must not run public-repo fork PRs; autoscaling with Actions Runner Controller on Kubernetes (concept only).
5. **NEW gh-actions.23: Runner groups, networking and IP allow lists** (5 min). Exam: D4.
   - **After it:** the learner can control which repos use which runners.
   - **Covers:** runner groups and repo access; IP allow lists and hosted-runner networking; troubleshooting a runner that is offline or has jobs stuck in the queue.
6. **NEW gh-actions.24: Running jobs in containers** (6 min). Exam: D1.
   - **After it:** the learner can use `container:` for a reproducible toolchain.
   - **Covers:** job containers vs service containers; Docker-only on Linux runners.

**Quiz (10 questions):**
1. How many jobs a given matrix creates.
2. `include` adding a variant.
3. `fail-fast: false` effect.
4. `max-parallel`.
5. What `-latest` means for images.
6. Where to see preinstalled tools.
7. Self-hosted runner risk with public repos.
8. Ephemeral runners.
9. Runner group purpose.
10. A job stuck in "Queued".

**Lab 5: Cross-platform matrix and your own runner** (UI 65%, CLI 35%, 40 min)
1. Convert CI into a matrix of Node 20, 22 and 24 on Ubuntu and Windows; exclude one pair.
2. Break one combination on purpose and re-run only that job from the UI.
3. Settings, then Actions, then Runners: add a self-hosted runner in a Codespace (the commands are copied from the UI page).
4. Label it `lab`, run one job on it, then remove the runner.
- **Done when:** 5 matrix jobs run, one re-run shows on its own, and a run log shows the self-hosted runner name.
- **Clean-up:** remove the runner from Settings and stop the Codespace.

---

## Section 6. Reuse: Marketplace actions, reusable workflows and templates (6 lessons, 34 min)

1. **NEW gh-actions.25: Using Marketplace actions safely: verified creators, versions, SHA pinning** (6 min). Exam: D3, D5.
   - **After it:** the learner can pick an action and pin it correctly.
   - **Covers:** verified badge; reading `action.yml` and the source; `@v4` vs a full commit SHA (and why); immutable actions on hosted runners; Dependabot keeping pinned SHAs updated.
2. **NEW gh-actions.26: Reusable workflows with workflow_call: inputs, secrets, outputs** (7 min). Exam: D1, D4.
   - **After it:** the learner can call one central CI workflow from many repos.
   - **Covers:** `on: workflow_call`; typed inputs; `secrets: inherit` vs explicit mapping; outputs; calling with `uses: org/repo/.github/workflows/x.yml@ref`; nesting limits.
3. **NEW gh-actions.27: Starter workflows and organization templates** (5 min). Exam: D2, D4.
   - **After it:** the learner can publish templates in the org's `.github` repo and use non-public ones.
   - **Covers:** the `workflow-templates/` folder with its metadata file; private templates for org members.
4. **NEW gh-actions.28: Starter workflow vs reusable workflow vs composite action: which one, when** (5 min). Exam: D2.
   - **After it:** the learner can answer the classic exam comparison.
   - **Covers:** copy vs call vs encapsulated steps; versioning and update behaviour of each.
   - **Show:** one table.
5. **NEW gh-actions.29: Managing workflows: disable vs delete, and run history** (5 min). Exam: D2.
   - **After it:** the learner can pause a workflow safely.
   - **Covers:** disabling in the UI or with `gh workflow disable`; deleting the file vs deleting runs; finding workflows and runs with the API.
6. **NEW gh-actions.30: Calling the Actions REST API and gh CLI** (6 min). Exam: D2, D4.
   - **After it:** the learner can list runs, download logs and set retention by API.
   - **Covers:** `gh run list`, `gh run view --log` and `gh run rerun`; REST endpoints for artifacts, logs and retention.

**Quiz (10 questions):**
1. Why pin to a SHA.
2. Verified creator meaning.
3. `workflow_call` secrets mapping.
4. Reusable workflow outputs.
5. Where org templates live.
6. Starter vs reusable vs composite.
7. Disable vs delete.
8. `secrets: inherit`.
9. A `gh` command to re-run a failed run.
10. Reading a caller workflow.

**Lab 6: One CI for many repos** (UI 70%, YAML 30%, 35 min)
1. Create a free org (or use a second repo).
2. Move the test-and-build logic into a reusable workflow with inputs (node version) and an output (artifact name).
3. Call it from two repos.
4. Add an org workflow template and create a new workflow from it in a third repo.
5. Pin every third-party action to a SHA.
- **Done when:** both caller repos show runs that use the central workflow, and the template appears in "New workflow".

---

## Section 7. Building your own actions (6 lessons, 34 min)

1. **NEW gh-actions.31: Action types: JavaScript, Docker container and composite** (5 min). Exam: D3.
   - **After it:** the learner can choose the right type for a task.
   - **Covers:** speed, OS support and dependencies of each type.
2. **NEW gh-actions.32: action.yml metadata and folder structure** (6 min). Exam: D3.
   - **After it:** the learner can write valid metadata.
   - **Covers:** `name`, `description`, `inputs`, `outputs`, `runs` (`using: node20` / `docker` / `composite`) and `branding`; where the action lives (its own repo vs `.github/actions/` in the same repo).
3. **NEW gh-actions.33: Build a composite action** (6 min). Exam: D3.
   - **After it:** the learner can package repeated setup steps.
   - **Covers:** inputs passed into steps; `shell` is required on `run` steps; outputs.
4. **NEW gh-actions.34: Build a JavaScript action with the toolkit** (6 min). Exam: D3.
   - **After it:** the learner can read inputs, set outputs and fail cleanly.
   - **Covers:** `@actions/core` and `@actions/github`; bundling; workflow commands from code.
5. **NEW gh-actions.35: Build a Docker container action** (5 min). Exam: D3.
   - **After it:** the learner can ship an action with its own toolchain.
   - **Covers:** Dockerfile, entrypoint, args; Linux-only.
6. **NEW gh-actions.36: Versioning, releases and publishing to the Marketplace** (6 min). Exam: D3.
   - **After it:** the learner can release v1.0.0 and keep a moving `v1` tag.
   - **Covers:** semantic versions; major tags; release notes; Marketplace listing requirements; public vs private vs internal distribution; troubleshooting a failing action with debug logs.

**Quiz (10 questions):**
1. Which action type runs on all OSes.
2. A required `action.yml` field.
3. `shell` in composite actions.
4. Setting an output from JS.
5. Docker action OS limit.
6. Major version tags.
7. Marketplace publishing requirements.
8. Private action sharing.
9. Debugging an action.
10. Choosing a type for a scenario.

**Lab 7: Write and publish a composite action** (Codespaces 50% UI, 50% code, 40 min)
1. Create a `setup-and-test` composite action with an input for the Node version and an output for the test count.
2. Use it from the sample app via a local path.
3. Move it to its own public repo, tag `v1.0.0` and `v1`, and create a release (draft Marketplace listing; publishing is optional).
4. Switch the sample app to `uses: <you>/setup-and-test@v1`.
- **Done when:** a run shows the action's output in the summary.

---

## Section 8. Secrets, tokens and security (6 lessons, 38 min)

1. **NEW gh-actions.37: Secrets and variables at repo, environment and org level** (6 min). Exam: D4.
   - **After it:** the learner can store and scope a secret correctly.
   - **Covers:** precedence; org secrets with selected-repo access; environment secrets; secrets are masked in logs but not in files you print; managing them with `gh secret set` and the REST API.
2. **NEW gh-actions.38: GITHUB_TOKEN vs personal access tokens, and least-privilege permissions** (6 min). Exam: D5.
   - **After it:** the learner can grant only the scopes a job needs.
   - **Covers:** the token is created per job and expires when the job ends; default read-only setting; the `permissions:` block per job; a fine-grained PAT or a GitHub App when you must cross repos.
3. **REUSE core-cicd.06: Secrets and cloud access from pipelines: OIDC instead of keys** (6 min)
4. **NEW gh-actions.39: OIDC to Azure and AWS in practice** (7 min). Exam: D5.
   - **After it:** the learner can deploy with no stored cloud keys.
   - **Covers:** `id-token: write`; the federated credential in Entra ID; the AWS IAM role trust policy; subject claims tied to a branch or environment.
   - **Show:** portal screens for Azure and console screens for AWS.
5. **NEW gh-actions.40: Script injection and untrusted input** (6 min). Exam: D5.
   - **After it:** the learner can spot and fix an injectable workflow.
   - **Covers:** why `${{ github.event.issue.title }}` inside `run:` is dangerous; passing it through `env:` instead; quoting; preferring vetted actions.
   - **Show:** a live demo of the attack on a test repo.
6. **NEW gh-actions.41: Environments, approvals and artifact attestations** (7 min). Exam: D1, D5.
   - **After it:** the learner can gate production and prove where a build came from.
   - **Covers:** required reviewers, wait timers and deployment branch rules; environment secrets; `actions/attest-build-provenance` and `gh attestation verify`; the SLSA idea in one minute.

**Quiz (10 questions):**
1. Secret precedence.
2. Masking limits.
3. `GITHUB_TOKEN` lifetime.
4. A `permissions` block for a release job.
5. PAT vs GitHub App.
6. `id-token: write`.
7. OIDC subject claim.
8. Fixing a script-injection line.
9. Environment required reviewers.
10. Verifying an attestation.

**Lab 8: Deploy to Azure with OIDC and an approval gate** (Azure portal plus GitHub UI 80%, CLI 20%, 45 min)
1. In the Azure portal create an App Service (free F1 tier).
2. In Entra ID, add an app registration with a federated credential for the `production` environment.
3. In GitHub, create the `production` environment with yourself as required reviewer, and add the three IDs (client, tenant, subscription) as variables, with no secret.
4. Write the deploy job with `azure/login` using OIDC.
5. Approve the deployment from the run page.
6. Add an attestation and verify it with `gh attestation verify`.
- **Done when:** the app URL serves the new version, the run shows the approval, and verification passes.
- **Clean-up:** delete the resource group and the app registration.
- An AWS variant uses an IAM role and S3 static site; it is an optional follow-up lab.

---

## Section 9. Real pipelines: containers, IaC and releases (5 lessons, 32 min)

1. **REUSE docker-zero-to-pro: Docker in CI with GitHub Actions** (already recorded)
2. **NEW gh-actions.42: Build and push images to GitHub Container Registry** (6 min). Exam: D1.
   - **After it:** the learner can tag images by SHA and semver and push with `GITHUB_TOKEN`.
   - **Covers:** `docker/build-push-action`; build cache; `packages: write`.
3. **NEW gh-actions.43: Terraform plan on pull request, apply on merge** (7 min)
   - **After it:** the learner can review infrastructure changes in a PR comment.
   - **Covers:** plan output as a PR comment; apply gated by an environment; remote state (reuses the Terraform course's state lessons).
4. **REUSE core-cicd.05: Deployment strategies: rolling, blue/green, canary and feature flags** (6 min)
5. **NEW gh-actions.44: Automated releases: tags, changelogs and GitHub Releases** (6 min). Exam: D1.
   - **After it:** the learner can cut a release from a tag with notes and assets.
   - **Covers:** generated release notes; uploading assets; `gh release create`.

**Quiz (10 questions):**
1. Image tag strategy.
2. `packages: write`.
3. GHCR auth with `GITHUB_TOKEN`.
4. Plan-in-PR flow.
5. Why gate apply.
6. Blue/green vs canary.
7. Rollback plan.
8. Release from tag trigger.
9. Generated release notes.
10. Ordering a full pipeline's jobs.

**Lab 9: Container pipeline to GHCR with a release** (UI 70%, YAML 30%, 35 min)
1. Build the sample app image on PR (no push).
2. On merge, push it to GHCR tagged with the SHA.
3. On a `v*` tag, push the semver tag and create a GitHub Release with generated notes.
4. Make the package public, pull it in a Codespace and run it.
- **Done when:** the package page shows both tags and the release lists its notes.

---

## Section 10. Troubleshooting, performance and cost (4 lessons, 23 min)

1. **NEW gh-actions.45: Diagnosing failed runs: logs, debug logging and re-runs** (6 min). Exam: D2.
   - **After it:** the learner can go from a red X to the cause in minutes.
   - **Covers:** reading logs top-down; runner diagnostic logs; `ACTIONS_STEP_DEBUG` and `ACTIONS_RUNNER_DEBUG`; re-run with debug; common errors (permissions, missing secrets, YAML indentation, wrong `needs`).
2. **NEW gh-actions.46: Ten mistakes that make workflows slow or expensive** (6 min). Exam: D5.
   - **After it:** the learner can halve minutes on a real repo.
   - **Covers:** missing caches; over-wide matrices; no path filters; no concurrency cancel; long artifact retention; macOS and Windows minute multipliers; timeouts (`timeout-minutes`).
3. **NEW gh-actions.47: Retention and housekeeping with the REST API** (5 min). Exam: D2, D5.
   - **After it:** the learner can set retention for logs, artifacts and runs at org and repo level and clean up old runs.
4. **NEW gh-actions.48: Scaling workflows for a growing team** (6 min). Exam: D5.
   - **After it:** the learner can recommend a scaling plan.
   - **Covers:** reusable workflows, larger runners, self-hosted autoscaling, merge queues, splitting monorepo workflows by path.

**Quiz (10 questions):**
1. Enabling step debug logs.
2. A permissions error message.
3. YAML indentation failure.
4. Minute multipliers.
5. `timeout-minutes`.
6. Retention via API.
7. Cheapest fix for slow installs.
8. Concurrency cancel saving minutes.
9. Merge queue purpose.
10. Diagnosing a given failed log excerpt.

**Lab 10: Fix the broken pipeline** (UI 85%, 50 min)
- The learner gets a repo with five planted faults: a wrong `needs`, a missing permission, a bad cache key, an injectable `run:` and a matrix that is too wide.
- Using logs and debug re-runs only, they find and fix each one.
- **Done when:** the pipeline is green, it runs under a target time, and a checklist in the repo is ticked.

---

## Section 11. GitHub Actions for the organization and enterprise (4 lessons, 24 min)

1. **NEW gh-actions.49: Actions policies: allow and deny lists, and required reviewers for actions** (6 min). Exam: D4, D5.
   - **After it:** the learner can restrict which actions and reusable workflows run.
   - **Covers:** enterprise, org and repo policy levels; allowing GitHub-created and verified actions, or listed patterns; requiring SHA pinning; fork PR approval settings.
2. **NEW gh-actions.50: Governing workflows at scale: rulesets and required workflows** (6 min). Exam: D4.
   - **After it:** the learner can enforce a security scan on every repo.
   - **Covers:** repository rulesets requiring workflows to pass; org-wide templates; internal repos sharing actions.
3. **NEW gh-actions.51: Managing runners, secrets and variables across an organization** (6 min). Exam: D4.
   - **After it:** the learner can run Actions for 50 repos.
   - **Covers:** runner groups by team; org secrets with selected repos; the REST API for secrets and variables; monitoring usage and billing.
4. **NEW gh-actions.52: Monitoring and auditing Actions** (6 min). Exam: D4.
   - **After it:** the learner can answer "who changed this workflow and what ran".
   - **Covers:** the audit log events for Actions; usage reports; the Actions performance metrics view.

**Quiz (10 questions):**
1. Policy levels.
2. Allowing only verified actions.
3. Requiring SHA pinning.
4. Ruleset required workflow.
5. Sharing actions from an internal repo.
6. Runner group per team.
7. Org secret repo access.
8. Managing secrets via API.
9. Audit log for workflow changes.
10. Fork PR approval setting.

**Lab 11: Govern a small organization** (GitHub UI 90%, 30 min)
1. In your free org, set the Actions policy to allow only GitHub-created actions and listed ones.
2. Watch a workflow that uses an unlisted action fail.
3. Add it to the list.
4. Create an org secret shared with two repos.
5. Add a ruleset that requires the CI workflow before merge.
6. Find the policy change in the audit log.
- **Done when:** the blocked run shows a policy error and the PR shows the required check.

---

## Section 12. Capstone and next steps (4 lessons, 22 min)

1. **COURSE: Capstone brief: from commit to production** (4 min). The full pipeline: PR checks (lint, test with DB, matrix), image to GHCR, Terraform plan in PR, OIDC deploy with approval, attestation, release on tag.
2. **COURSE: Capstone walk-through: the reference solution** (10 min)
3. **COURSE: Interview questions on GitHub Actions** (5 min). Ten questions asked in DevOps interviews, with short answers.
4. **COURSE: What next: the GH-200 exam, AZ-400, and DevSecOps** (3 min)

**Quiz (10 questions):** mixed questions across the course, scenario style.

**Capstone lab: Ship the sample app end to end** (UI 70%, YAML and CLI 30%, about 90 min)
- Pass/fail checklist of 12 items that the learner ticks with evidence: run links and screenshots.

---

## What the GH-200 Exam Prep then adds (it reuses all 52 gh-actions lessons above)

| Section | Lessons |
|---|---|
| Exam start | REUSE core-exam.01 How certification exams work; core-exam.02 Reading an exam guide; COURSE "The GH-200 exam: format, five domains, what changed in January 2026" |
| Domain reviews | 5 COURSE lessons, one per domain: a 6-minute fast review that maps each study-guide bullet to the lesson that teaches it |
| Scenario drills | 4 COURSE lessons: reading YAML and predicting the result; spot the security bug; choose starter vs reusable vs composite; enterprise policy scenarios |
| Exam finish | REUSE core-exam.04, .06, .07, .08 |
| Practice | full-length mock test (on the site's mock-test system) plus 5 domain quizzes |

**New recordings for GH-200: about 10 short lessons.** Everything else is already recorded for this course or the core library.

## Notes and doubts

- **Exam domains:** taken from Microsoft's official GH-200 study guide (page updated 30 Nov 2026, "skills measured as of January 2026", pass mark 700). Re-check before recording, because GitHub updates this guide often.
- **Fast-changing limits:** the matrix job limit, reusable-workflow nesting limits and cache size limits change over time. The videos should point to the docs rather than state exact numbers, except the stable defaults (artifact retention 90 days).
- **Who pays for labs:**
  - All labs fit a free GitHub account.
  - Lab 8 needs a free Azure account, the same one as in Azure Foundation.
  - Codespaces' free monthly hours cover the course.
