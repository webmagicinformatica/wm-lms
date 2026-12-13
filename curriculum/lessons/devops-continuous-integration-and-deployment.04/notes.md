# Interview questions on GitHub Actions

An interviewer asks: "How would you pass a build number from one job to the next?" You have done it before, but under pressure the words don't come. This lesson gives you ten questions that come up often in DevOps interviews, each with a short model answer. Adapt the answers to your own experience, such as the sample app pipeline you built.

## A shape for every answer

Interviewers check two things: that you understand the idea, and that you have used it. Give each answer three parts:

1. **Definition**: one sentence that names the idea correctly.
2. **Example**: something you built or fixed.
3. **Trade-off or risk**: when you would not use it, or what can go wrong.

Keep each answer to about 30 to 60 seconds. If the interviewer wants more, they will ask.

## The ten questions

### 1. How is a workflow structured?

A workflow is a YAML file in `.github/workflows/`. An **event**, such as a push or a pull request, triggers it. The workflow has one or more **jobs**. Each job runs on a **runner**, the machine that executes it, and each job is a list of **steps**. A step either runs a shell command with `run:` or uses a ready-made action with `uses:`.

### 2. What is the difference between CI, continuous delivery and continuous deployment?

Continuous integration builds and tests every change automatically. Continuous delivery keeps every passing change ready to release, but a person decides when. Continuous deployment goes one step further: passing changes reach production with no manual step.

### 3. Do jobs run in order?

No. Jobs run in parallel by default. `needs` creates the order. If a job fails, the jobs that need it are skipped, unless they use a condition such as `if: always()`.

### 4. How do you pass data between jobs?

Small values go through `GITHUB_OUTPUT` and job `outputs`, read later as `needs.<job>.outputs.<name>`. Files go into an **artifact** that a later job downloads. Know the difference from a **cache**: an artifact keeps a result of the run (a report or a build) and is kept for 90 days by default; a cache speeds up later runs by reusing dependencies, with a key built from `hashFiles` on a lock file.

### 5. How do you test across versions and operating systems?

Use `strategy.matrix`. Each combination becomes its own job. `include` adds a combination and `exclude` removes one. `fail-fast: false` lets the other combinations finish when one fails. Keep the matrix small, because every job costs minutes.

### 6. How do you reuse pipeline logic?

| | Starter workflow | Reusable workflow | Composite action |
|---|---|---|---|
| How you use it | Copied into your repo | Called as a whole job | Used as one step |
| Defined by | A template | `on: workflow_call` | `runs: using: composite` |
| Later updates | Don't reach the copy | Follow the `@ref` you call | Follow the `@ref` you use |

A reusable workflow is called with `uses: my-org/repo/.github/workflows/file.yml@ref` and has its own jobs and runners. A composite action runs inside the caller's job, and each `run` step in it needs a `shell`.

### 7. GitHub-hosted or self-hosted runners?

Hosted runners are fresh machines that GitHub manages, with tools preinstalled; `-latest` labels move to newer images over time. Self-hosted runners are yours: you choose the hardware and network, and you maintain and secure them. They should not run pull requests from forks of a public repository, because untrusted code would run on your machine. Ephemeral runners take one job and are then removed.

### 8. How do you handle secrets and cloud access?

Secrets live at repository, environment or organization level. Environment secrets reach only jobs that use that environment, which can require reviewers. Secrets are masked in logs, but not in files you write or upload. For the cloud, prefer **OIDC**: a job with `id-token: write` asks for a short-lived token, and the cloud trusts it through a federated credential in Microsoft Entra ID or an IAM role trust policy in AWS, tied to a branch or environment by the subject claim. No long-lived key is stored.

### 9. How do you harden a workflow?

- Give the `GITHUB_TOKEN` only the `permissions:` the job needs. The token is created per job and expires when the job ends.
- Pin third-party actions to a full commit SHA.
- Never put untrusted input such as `${{ github.event.issue.title }}` straight into a `run:` script; pass it through an environment variable.
- Never check out and run a pull request's code in a `pull_request_target` workflow, which has secrets and a write token.

### 10. A pipeline is failing or slow. What do you do?

Failing: read the log from the top to the first error. Check the common causes: a missing permission, a missing secret, bad YAML indentation or a wrong `needs`. Then re-run with debug logging, or set `ACTIONS_STEP_DEBUG` to `true` as a secret or variable. Slow: add caching, path filters and `concurrency` with `cancel-in-progress`, trim the matrix, and set `timeout-minutes`.

## Worked example: answering with code

For question four, a short sketch makes the answer concrete:

```yaml
name: Version demo
on:
  push:
  workflow_dispatch:
jobs:
  version:
    runs-on: ubuntu-latest
    outputs:
      app_version: ${{ steps.v.outputs.app_version }}
    steps:
      - id: v
        run: echo "app_version=1.4.${{ github.run_number }}" >> "$GITHUB_OUTPUT"

  build:
    needs: version
    runs-on: ubuntu-latest
    steps:
      - run: echo "Building ${{ needs.version.outputs.app_version }}"
```

The `version` job writes a value to `GITHUB_OUTPUT` and exposes it as the job output `app_version`. The `build` job lists `version` under `needs`, then reads `needs.version.outputs.app_version`. Finish with the trade-off: outputs suit small strings, while files belong in artifacts.

## Try it

1. Write your own answer to each of the ten questions, using the definition, example and trade-off shape.
2. Say each answer aloud and time it. Cut anything over about a minute.
3. On GitHub, select **New repository**. Name: `interview-practice`. Tick **Add a README file**, then **Create repository**.
4. Select **Add file > Create new file**. Name: `.github/workflows/version-demo.yml`. Paste the YAML above and select **Commit changes**.
5. Open the **Actions** tab, open the run, open the `build` job and expand its step. You should see a line such as `Building 1.4.1`.
6. Clean up: in the repository, open **Settings > General**, scroll to **Danger Zone** and select **Delete this repository**.

## Common mistakes

- Reciting a definition with no example. Interviewers want to hear what you built.
- Saying secrets are always hidden. They are masked in logs, not in files you write or upload.
- Mixing up artifacts and caches: artifacts keep results, caches speed up later runs.
- Recommending a moving tag like `@v4` for third-party actions without mentioning SHA pinning.
- Quoting exact limits from memory. Say the limit exists and that you check the current documentation.

## Key terms

- **Runner**: the machine that runs a job, hosted by GitHub or self-hosted.
- **Job output**: a value a job exposes for later jobs through `needs`.
- **Artifact**: a file kept from a run, 90 days by default.
- **OIDC**: OpenID Connect; lets a job get a short-lived cloud token instead of using a stored key.
- **SHA pinning**: referring to an action by its full commit hash so it can't change underneath you.
