# Jobs and dependencies with needs

You push a change, and your workflow starts lint, test and deploy all at once. The deploy job finishes first and ships code whose tests are still running. Nothing in the file told GitHub that deploy should wait. The `needs` keyword is how you say it.

## What `needs` does

By default, every job in a workflow starts at the same time, each on its own fresh runner. A runner is the machine that executes a job's steps. Parallel jobs are fast, but they are wrong when one job depends on another.

`needs` lists the IDs of jobs that must finish successfully before this job starts. A job ID is the key you write under `jobs:`, such as `test` or `build`. You can give one ID as a string or several as a list:

```yaml
jobs:
  build:
    needs: test           # one job
    runs-on: ubuntu-latest
    steps:
      - run: echo "Building"
  deploy:
    needs: [build, test]  # a list of jobs
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploying"
```

## How it works

- Before any job starts, GitHub reads the `needs` of every job and builds a dependency graph.
- A job with no `needs` starts straight away, as soon as a runner is free.
- A job with `needs` waits until every listed job has completed. If they all succeeded, it starts.
- `needs` controls **order only**. Each job still runs on its own runner, so files from one job are not there in the next. To pass data along, use job outputs or artifacts.
- The IDs must name jobs in the same workflow. A misspelt ID, or a loop such as A needs B and B needs A, makes the workflow invalid, and GitHub shows an error instead of running it.

## Fan-out and fan-in

Two shapes appear in almost every real pipeline.

| Shape | What it means | Example |
|---|---|---|
| Fan-in | Several jobs flow into one | `build` needs `lint` and `test` |
| Fan-out | One job feeds several | `deploy` and `report` both need `build` |

A typical graph reads left to right: parallel checks, one gate, then parallel follow-up work.

## What happens when a needed job fails

This is the part people get wrong.

- If a job fails or is skipped, every job that needs it is **skipped**. The dependent job does not fail; it never starts.
- The skip travels down the chain. If `test` fails, `build` (which needs `test`) is skipped, and `deploy` (which needs `build`) is skipped too.
- The workflow run as a whole is marked as failed.

You can change this with an `if:` condition that uses a status-check function:

| Condition on the dependent job | The job runs when |
|---|---|
| none (the default is `success()`) | every needed job succeeded |
| `if: ${{ always() }}` | always, whatever the needed jobs did, even after a cancel |
| `if: ${{ !cancelled() }}` | the run was not cancelled |
| `if: ${{ failure() }}` | any job earlier in the chain failed |

Inside the dependent job, the `needs` context tells you what happened. `needs.<job_id>.result` is one of `success`, `failure`, `cancelled` or `skipped`. The contexts topic covers the `needs` context in full.

## Reading the job graph

Open a run from the **Actions** tab. The run's summary page draws the jobs as a graph:

- Lines connect each job to the jobs it needs, so you can check the order at a glance.
- Each job shows an icon for passed, failed or skipped.
- Select a job to open its logs.

## Worked example

This workflow has lint and test in parallel, a build gate, a deploy, and a notify job that always runs.

```yaml
name: Needs demo

on:
  workflow_dispatch:
  push:
    branches: [main]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Linting"

  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Testing"

  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps:
      - run: echo "Building"

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploying"

  notify:
    needs: [build, deploy]
    if: ${{ always() }}
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploy result: ${{ needs.deploy.result }}"
```

When everything passes, all five jobs are green and notify prints `Deploy result: success`. If test fails, build and deploy are skipped, notify still runs because of `always()`, and it prints `Deploy result: skipped`.

## Try it

1. In a test repository you own, select **Add file > Create new file** and name it `.github/workflows/needs-demo.yml`.
2. Paste the worked example and select **Commit changes** to the `main` branch. The commit itself starts a run.
3. Open the **Actions** tab, select **Needs demo** and open the newest run. Look at the graph: lint and test side by side, then build, deploy and notify.
4. Edit the file and change the test step to `- run: exit 1`. Commit.
5. Open the new run. Test is red, build and deploy show as skipped, and notify is green. Open notify's log and find `Deploy result: skipped`.
6. Clean up: delete `.github/workflows/needs-demo.yml`, or delete the test repository if you made one just for this.

## Exam tips

- By default, jobs run in parallel. Only `needs` makes one job wait for another.
- A failed or skipped job causes every job that needs it, directly or further down the chain, to be skipped, not failed.
- To run a job after a failure upstream, combine `needs` with a status-check function such as `always()`, `failure()` or `!cancelled()`.
- `needs` orders jobs but does not share files. Data moves through job outputs or artifacts.
- `needs.<job_id>.result` can be `success`, `failure`, `cancelled` or `skipped`.

## Key terms

- **Job**: a set of steps that runs on one runner.
- **Runner**: the machine that executes a job's steps.
- **`needs`**: the job keyword that lists jobs that must succeed before this one starts.
- **Dependency graph**: the order of jobs that GitHub builds from all the `needs` lists.
- **Fan-in**: several jobs flowing into one.
- **Fan-out**: one job feeding several.
- **Status-check function**: `success()`, `failure()`, `always()` or `cancelled()`, used in `if:` to decide whether a job runs.
