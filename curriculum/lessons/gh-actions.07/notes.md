# Workflow-level settings: permissions, concurrency, defaults and run-name

You push a fix, spot a typo, and push again thirty seconds later. Now two runs of the same workflow are testing the same branch, and the first one is already out of date. Both runs carry a token that may be able to write to your repository, even though all they do is run tests.

Four top-level keys fix these problems before any job starts: `permissions`, `concurrency`, `defaults` and `run-name`. They sit at the top level of the file, next to `name` and `on`. They apply to every job, unless a job sets its own value.

## What each setting does

| Key | What it controls | Why it matters |
|---|---|---|
| `permissions` | What the `GITHUB_TOKEN` may do | Least privilege: a job gets only the access it needs |
| `concurrency` | How many runs of a group can run or wait | No duplicate runs wasting runner minutes or racing each other |
| `defaults` | Shell and working directory for `run` steps | The same shell behaviour on every runner |
| `run-name` | The title of each run in the Actions run list | A run list you can actually read |

## permissions: least privilege for GITHUB_TOKEN

Every job gets a `GITHUB_TOKEN` automatically. Its default access comes from a repository or organization setting, which is either permissive or read-only. A top-level `permissions` block replaces that default for every job.

The rules to remember:

- Each scope takes `read`, `write` or `none`. `write` includes `read`.
- Once you list any scope, every scope you don't list is set to `none`.
- `permissions: {}` removes all access. `read-all` and `write-all` cover every scope.
- A `permissions` block inside a job **replaces** the top-level one for that job. The two are not merged.
- The block can only narrow what GitHub issues. Runs for pull requests from forks still get a read-only token.

Common scopes include `contents`, `pull-requests`, `issues`, `packages`, `actions` and `id-token`. For the full list, check the current GitHub Actions documentation on `permissions`.

The usual pattern is `contents: read` at the top, and extra write access only on the one job that needs it:

```yaml
permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "This job can only read the repository"

  comment:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - run: echo "This job can also write to pull requests"
```

Notice that the `comment` job repeats `contents: read`. Because a job block replaces the top-level one, leaving it out would set `contents` to `none` for that job.

## concurrency: one run at a time per group

`concurrency` puts runs into a named group. Runs that share a group wait in one queue.

- A group holds at most one running run and one pending run.
- When another run arrives, the older pending run in that group is cancelled.
- With `cancel-in-progress: true`, the run that is already going is cancelled as well. The newest commit wins.
- You can set `concurrency` at the workflow level or on a single job.

A common group name joins the workflow name with `github.ref`. For a push to `main`, `github.ref` is `refs/heads/main`. For a pull request it is `refs/pull/<number>/merge`. So each branch, and each pull request, gets its own queue.

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

### Cancel, or let it finish

- **Tests and linting:** cancelling the old run saves minutes, because only the newest commit matters.
- **Deployments:** stopping a deploy halfway can leave an environment broken. Set `cancel-in-progress: false` and let deploys queue.

`cancel-in-progress` also accepts an expression, so one workflow can cancel pull request runs but let runs on `main` finish:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}
```

## defaults.run: shell and working directory

`defaults.run` sets the `shell` and the `working-directory` for every `run` step. Steps that use an action (`uses:`) are not affected. A job-level `defaults` overrides the workflow-level one, and a step's own `shell` overrides both. You can't use contexts or expressions in `defaults`.

Why name a shell? With no shell named, Linux and macOS runners use `bash`, and Windows runners use PowerShell (`pwsh`). Naming `bash` gives every runner the same shell; on Windows runners that is the Bash included with Git for Windows. Naming `bash` also runs it with `-eo pipefail`, so a failure inside a pipe fails the step.

```yaml
defaults:
  run:
    shell: bash
    working-directory: ./app
```

## run-name: a readable title per run

`run-name` sets the title of each run in the Actions run list. It can use the `github` and `inputs` contexts, so a manual deploy can say where it went and who started it:

```yaml
run-name: Deploy to ${{ inputs.environment }} by @${{ github.actor }}
```

If you leave it out, GitHub uses details from the event, such as the commit message or the pull request title.

## Worked example

This workflow uses all four settings. The `sleep` step keeps the run going long enough for you to see cancellation.

```yaml
name: Settings demo
run-name: Settings demo on ${{ github.ref_name }} by @${{ github.actor }}

on:
  push:
  pull_request:

permissions:
  contents: read

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

defaults:
  run:
    shell: bash

jobs:
  slow-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Pretend to test
        run: |
          echo "Testing ${GITHUB_SHA} on ${RUNNER_OS}"
          sleep 60
```

- The run name shows the branch and the person who started the run.
- The token can read repository contents and nothing else.
- A second push to the same branch within a minute cancels the first run.
- Every `run` step uses `bash`, on any runner. If a later job had to publish a release, you would give that one job `contents: write`.

## Try it

1. In a test repository you own (a public one keeps Actions minutes free), create `.github/workflows/settings-demo.yml` with the worked example and commit it to your default branch.
2. Open the **Actions** tab. The run is titled "Settings demo on main by @your-username" (with your branch and user name).
3. Within a minute, edit any file and commit again. The first run shows as cancelled, and the new run continues.
4. Open the new run, select the `slow-test` job and expand **Set up job**. The **GITHUB_TOKEN Permissions** section lists `Contents: read` and `Metadata: read`.
5. Clean up: delete `.github/workflows/settings-demo.yml`, or delete the test repository.

## Exam tips

- Listing any scope in `permissions` sets every unlisted scope to `none`. Expect questions where a step fails because a scope was left out.
- A job-level `permissions` block replaces the workflow-level block; it does not merge.
- `cancel-in-progress: true` cancels the running run in the same group; without it, only the older pending run is replaced.
- `${{ github.workflow }}-${{ github.ref }}` gives one concurrency group per workflow and branch or pull request.
- `defaults.run` applies only to `run` steps, and `run-name` can use the `github` and `inputs` contexts.

## Key terms

- **GITHUB_TOKEN**: the token GitHub creates for each job to call the GitHub API.
- **Least privilege**: giving a job only the access it needs.
- **Scope**: one area of access in `permissions`, such as `contents` or `pull-requests`.
- **Concurrency group**: a name that puts runs into one queue.
- **cancel-in-progress**: cancels the running run in a group when a newer run arrives.
- **pipefail**: a shell option that makes a pipe fail when any command in it fails.
- **run-name**: the title shown for each run in the run list.
