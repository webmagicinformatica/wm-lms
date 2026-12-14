# Scaling workflows for a growing team

Picture a team that has grown from three developers to thirty. Pull requests wait for runners. The main branch breaks even though every pull request was green. Each repository has its own slightly different copy of the same pipeline. Adding more YAML does not fix any of this. Each problem has a specific lever, and the skill is matching the lever to the symptom.

## Why it matters

Slow or unreliable CI costs developer time and Actions minutes. A good scaling plan names three things:

- the symptom you see
- the lever you will use
- how you will know it worked, such as shorter queue time, shorter run time or fewer red builds on `main`

Start by finding where the time goes. On a run page, a job that sits in **Queued** for a long time needs more runners. A job that runs for a long time needs a bigger runner or less work.

## Match the lever to the symptom

| Symptom | Lever | What it changes |
|---|---|---|
| The same workflow is copied into many repositories and drifts apart | Reusable workflows | One central pipeline that every repository calls |
| Heavy builds or test suites are slow on standard runners | Larger runners | More CPU and memory per job |
| Jobs wait in the queue at busy times, or need a private network | Autoscaled self-hosted runners (ARC) | More runners when jobs arrive, fewer when idle |
| `main` breaks after two green pull requests merge | Merge queue | Tests each change on top of the latest `main` before it merges |
| In a monorepo, every change runs every test | One workflow per project with `paths` filters | Only affected projects run |

## Reusable workflows

A reusable workflow is a workflow file with the `workflow_call` trigger. You write it once, usually in a central repository, and declare typed inputs for anything that differs between callers. Other repositories call it from a job with `uses:`, pointing at the file and a version (a tag, a branch or a commit SHA). The calling job runs no steps of its own. It only passes inputs and secrets.

When the central team fixes a bug or speeds up a step, every caller on that version picks up the change, and the copies stop drifting. There are limits on how deeply reusable workflows can be nested and how many one run can call. Check the current documentation for the numbers.

## Larger runners

Larger runners are GitHub-hosted runners with more CPU and memory than the standard ones. Some types add a GPU, and some can have a static IP address range that your firewall can allow. They suit heavy builds and big test suites.

- They need a paid plan (GitHub Team or GitHub Enterprise Cloud), and an admin sets them up, usually in a runner group.
- They are billed per minute, even where standard runners would be free. Check the current pricing page before you switch.
- A bigger machine shortens run time. It does not help when jobs mostly wait in the queue.

## Autoscaled self-hosted runners

When jobs queue at busy times, or must reach a private network, you can run your own runners and let them scale. **Actions Runner Controller (ARC)** is a Kubernetes operator supported by GitHub. It adds runners as jobs arrive and removes them when the queue is empty. Jobs target these runners by name in `runs-on`.

Make the runners **ephemeral**: each runner takes a single job and is then removed. A fresh runner for every job is cleaner and safer than a long-lived machine, because nothing one job leaves behind can affect the next. You own the cluster, its cost, patching and security. Never let self-hosted runners run fork pull requests from public repositories.

## Merge queues

Two pull requests can each pass their checks alone and still conflict once both merge. A merge queue prevents this. You turn it on with a ruleset or branch protection rule on the target branch. When a pull request is approved and ready, it joins the queue instead of merging straight away. The queue builds a temporary branch with the change on top of `main` and any pull requests ahead of it, then fires the `merge_group` event. Your required checks run on that branch, and the change merges only if they pass. So `main` is tested exactly as it will look.

One catch: every workflow that provides a required check must list `merge_group` as a trigger. If it does not, the checks never report and the queue stalls.

```yaml
on:
  pull_request:
  merge_group:
```

Which plans and repositories include merge queues can change, so check the current documentation.

## Splitting monorepo workflows by path

A monorepo is a single repository that holds many projects. If one workflow tests everything, a one-line change to the docs runs every test for every service. Give each project its own workflow with a `paths` filter, and add shared folders, such as a common library, to every filter that depends on them.

One caution. If a path-filtered workflow is a required check, a pull request that skips it leaves that check **Pending**, and the pull request cannot merge. A common pattern is to keep the workflow running and skip the expensive jobs inside it instead, or to review which checks your rules require.

## Worked example

The central reusable workflow, in `my-org/ci-templates` at `.github/workflows/node-ci.yml`:

```yaml
name: node-ci
on:
  workflow_call:
    inputs:
      working-directory:
        required: true
        type: string
jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ${{ inputs.working-directory }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
          cache: npm
          cache-dependency-path: ${{ inputs.working-directory }}/package-lock.json
      - run: npm ci
      - run: npm test
```

The caller in the monorepo, at `.github/workflows/api-ci.yml`:

```yaml
name: api-ci
on:
  pull_request:
    paths:
      - "services/api/**"
  merge_group:

jobs:
  test:
    uses: my-org/ci-templates/.github/workflows/node-ci.yml@v1
    with:
      working-directory: services/api
```

The caller runs for pull requests that touch `services/api/` and for the merge queue. Its one job calls the shared workflow and passes the folder as an input. If `my-org/ci-templates` is private, allow access to its workflows in that repository's Actions settings. One small file per project, one pipeline for all.

## Try it

1. Create a new public repository named `scaling-demo`, with **Add a README file** ticked.
2. Choose **Add file > Create new file**, name it `services/api/README.md`, type `api` and commit. Do the same for `services/web/README.md` with the text `web`.
3. Create `.github/workflows/reusable-check.yml`:

```yaml
name: reusable-check
on:
  workflow_call:
    inputs:
      working-directory:
        required: true
        type: string
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: List the project folder
        env:
          DIR: ${{ inputs.working-directory }}
        run: ls -la "$DIR"
```

4. Create `.github/workflows/api-ci.yml` and commit. Nothing runs yet, because this commit did not touch `services/api/`.

```yaml
name: api-ci
on:
  push:
    paths:
      - "services/api/**"
jobs:
  test:
    uses: ./.github/workflows/reusable-check.yml
    with:
      working-directory: services/api
```

5. Edit `services/web/README.md` and commit. On the **Actions** tab, no new `api-ci` run appears.
6. Edit `services/api/README.md` and commit. An `api-ci` run starts. Open it: the job is named `test / check`, and its log lists the files in `services/api`.
7. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- Separate queue time from run time: long **Queued** time calls for more runners (for example ARC), long run time calls for larger runners or less work.
- A merge queue needs `merge_group` in the triggers of every required workflow, or the queue stalls.
- A required workflow skipped by a `paths` filter leaves its check **Pending** and blocks the merge.
- Larger runners are billed per minute even where standard runners are free. ARC autoscales ephemeral self-hosted runners on Kubernetes.
- A reusable workflow is called at job level with `uses:`, and the calling job has no steps.

## Key terms

- **Reusable workflow**: a workflow with the `workflow_call` trigger that other workflows call from a job.
- **Larger runner**: a GitHub-hosted runner with more CPU and memory, on paid plans.
- **Actions Runner Controller (ARC)**: a Kubernetes operator that scales self-hosted runners with demand.
- **Ephemeral runner**: a runner that takes one job and is then removed.
- **Merge queue**: a queue that tests each pull request on top of the latest target branch before merging.
- **`merge_group`**: the event a merge queue fires to run required checks.
- **Monorepo**: one repository that holds many projects.
- **Path filter**: `paths` or `paths-ignore` under a trigger, so a workflow runs only when matching files change.
