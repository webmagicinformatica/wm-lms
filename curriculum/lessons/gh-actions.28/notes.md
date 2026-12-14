# Starter workflow vs reusable workflow vs composite action: which one, when

You look after ten repositories, and every one runs the same lint and test steps. You fix a bug in one of them, and nine copies still have it. GitHub Actions gives you three ways to share workflow logic. They behave very differently when the shared version changes. This is also a classic comparison question on the GH-200 exam.

## Copy, call or encapsulate

- A **starter workflow** is a template you **copy**. GitHub's documentation now also calls these workflow templates. You pick one on the **New workflow** page, and GitHub copies the YAML file into your repository's `.github/workflows/` folder. From then on, the file is yours.
- A **reusable workflow** is a workflow you **call**. It declares the `workflow_call` trigger, and a job in another workflow runs it. Its jobs run as part of the caller's run.
- A **composite action** **encapsulates steps**. It is an `action.yml` file with `runs.using: composite` and a list of steps. Any job can use it as one step.

A short way to remember it: copy, call, encapsulate.

## Where each one plugs in

**Starter workflow.** It plugs in once, when you create the file. After that, there is no link back to the template. Organization templates live in the `workflow-templates/` folder of the organization's `.github` repository, next to a metadata file.

**Reusable workflow.** It plugs in at the **job level**. The calling job has a `uses:` key that points to the file, plus optional `with:` and `secrets:`. A calling job has no `runs-on:` or `steps:` of its own, because the reusable workflow defines its own jobs and chooses their runners.

```yaml
jobs:
  test:
    uses: my-org/ci-shared/.github/workflows/node-test.yml@v1
    with:
      node-version: '20'
    secrets: inherit
```

To call a reusable workflow in the same repository, use a local path such as `./.github/workflows/node-test.yml`.

**Composite action.** It plugs in at the **step level**, next to `actions/checkout` or any other action. Because it is only steps, it runs on the runner of the job that uses it. Every `run:` step inside a composite action must set `shell:`.

## The comparison table

| | Starter workflow | Reusable workflow | Composite action |
|---|---|---|---|
| Idea | Copy a whole file | Call whole jobs | Package steps |
| How you use it | **New workflow** page | `jobs.<job_id>.uses` | `uses:` on a step |
| Defined by | Template file in `workflow-templates/` | `on: workflow_call` | `action.yml` with `using: composite` |
| Runner | Your copy sets `runs-on` | Its own jobs set `runs-on` | The caller's job runner |
| Secrets | Your repository's secrets, as usual | Passed by name or with `secrets: inherit` | Cannot read secrets; pass values as inputs |
| Updates | None after the copy | Follow the ref you pin | Follow the ref you pin |
| In the run logs | Its own workflow | Separate jobs in the caller's run | One step in the caller's job |

## Versioning and updates

A starter workflow has no versioning for its users. When the template changes, existing copies stay as they were, and over time the copies drift apart. To roll out a fix, someone edits each copy.

Reusable workflows and composite actions are referenced with a ref after `@`. Each run uses whatever that ref points to at that moment:

- **A branch** (`@main`): every new commit on the branch reaches callers on their next run.
- **A major tag** (`@v1`): the owner moves the tag forward to each compatible release, so callers get fixes without editing anything.
- **A full commit SHA**: nothing changes until you update the pin yourself. This is slower, but it is the safest choice for code you don't control.

Nesting is allowed but limited: reusable workflows can call other reusable workflows, and composite actions can use other actions, up to limits that change over time. Check the current GitHub Actions documentation for the exact numbers.

## Worked example

One caller workflow can use both kinds of reuse:

```yaml
name: CI
on: push

jobs:
  test:
    uses: my-org/ci-shared/.github/workflows/node-test.yml@v1
    with:
      node-version: '20'

  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: my-org/setup-tools@v1
      - run: npm run lint
```

- The `test` job has no steps. It calls a reusable workflow in another repository, pinned to the `v1` tag, and passes the Node version as an input. The reusable workflow chooses the runner and runs its own jobs.
- The `lint` job is an ordinary job with its own runner. Its second step uses a composite action that might install tools and set up a cache in several steps.
- On the run page, `test` shows the reusable workflow's jobs. The composite action shows as one step inside `lint`, with its own steps grouped under it.

`my-org/ci-shared` and `my-org/setup-tools` are example names. Replace them with repositories you own.

## Which one, when

- Teams need a good **starting point** that they will change for their own needs: offer a **starter workflow**.
- You want one **pipeline** that runs the same way in every repository, with its own jobs, runners and environments: call a **reusable workflow**.
- The same few **steps** keep appearing inside many different jobs: package them as a **composite action**.
- You don't have to pick only one. A reusable workflow can use composite actions inside its jobs.

## Try it

1. In a test repository you own, create `.github/actions/hello/action.yml`:

```yaml
name: Hello steps
description: Prints a greeting in two steps
inputs:
  who:
    description: Name to greet
    required: false
    default: world
runs:
  using: composite
  steps:
    - name: Greet
      shell: bash
      env:
        WHO: ${{ inputs.who }}
      run: echo "Hello from a composite action, $WHO"
    - name: Show runner
      shell: bash
      run: echo "Running on $RUNNER_OS"
```

2. Create `.github/workflows/reusable-hello.yml`:

```yaml
name: Reusable hello
on:
  workflow_call:
    inputs:
      who:
        type: string
        required: false
        default: world
jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - env:
          WHO: ${{ inputs.who }}
        run: echo "Hello from a reusable workflow, $WHO"
```

3. Create `.github/workflows/compare-reuse.yml`:

```yaml
name: Compare reuse
on: workflow_dispatch
jobs:
  called:
    uses: ./.github/workflows/reusable-hello.yml
    with:
      who: learner
  steps-job:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: ./.github/actions/hello
        with:
          who: learner
```

4. Commit to the default branch. Open **Actions > Compare reuse > Run workflow** and run it.
5. Open the run. The graph shows the `called` job containing the reusable workflow's `greet` job, and a separate `steps-job`. Open `steps-job` and expand the step that uses `./.github/actions/hello`: both of its steps are grouped inside that one step.
6. Clean up: delete the three files, or delete the test repository.

## Exam tips

- Match the wording: "copied, no later updates" is a starter workflow; "called at the job level with `uses:`" is a reusable workflow; "steps inside a job" is a composite action.
- A job that calls a reusable workflow cannot also have `runs-on:` or `steps:`.
- If a scenario says fixes must reach every repository without editing each one, a starter workflow is the wrong answer. Pick a reusable workflow or action referenced by a moving ref such as a major tag.
- Composite actions run on the caller's runner and cannot read secrets directly; reusable workflows receive secrets by name or with `secrets: inherit`.
- In run logs, a reusable workflow appears as separate jobs and a composite action as one step.

## Key terms

- **Starter workflow (workflow template)**: a workflow file offered on the New workflow page and copied into your repository.
- **Reusable workflow**: a workflow with `on: workflow_call` that other workflows run at the job level.
- **Composite action**: an action whose `action.yml` uses `runs.using: composite` to bundle several steps.
- **Ref**: the branch, tag or commit SHA after `@` in a `uses:` value.
- **Major tag**: a tag such as `v1` that the owner moves forward to the latest compatible release.
