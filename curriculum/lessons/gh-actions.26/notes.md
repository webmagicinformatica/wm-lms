# Reusable workflows with workflow_call: inputs, secrets, outputs

Picture twelve repositories, each with its own copy of the same CI file. Someone fixes a bug in one copy, and the other eleven stay broken. Reusable workflows solve this. You keep the logic in one central workflow file, and every repository calls it with a single job.

## What a reusable workflow is

A reusable workflow is an ordinary workflow file in `.github/workflows/` with one special trigger: `on: workflow_call`. Another workflow, called the *caller*, runs it from a job, much as a step runs an action. The difference is that a whole workflow, with its own jobs, is called.

The reusable workflow declares an interface under `workflow_call`:

- **inputs**: typed values the caller passes in. The types are `string`, `number` and `boolean`. Each input can have a `default` or be marked `required: true`. Inside the workflow you read them as `inputs.<name>`.
- **secrets**: the named secrets the caller must or may pass. Inside the workflow you read them as `secrets.<name>`.
- **outputs**: values the caller can read after the call. Each output's `value` points at a job output, so the caller never needs to know which job produced it.

You fix the logic once, and every caller picks up the change from the version (the *ref*) it points to.

## How a call works

1. An event starts the caller workflow, as usual.
2. One of its jobs has `uses:` instead of `runs-on:` and `steps:`. It passes inputs with `with:` and secrets with `secrets:`.
3. The reusable workflow's jobs run inside the caller's run. They appear in the same job graph, and the `github` context refers to the caller's run.
4. When they finish, the outputs come back to the calling job. Later jobs read them through the `needs` context: `needs.<calling-job-id>.outputs.<name>`.

A job that calls a reusable workflow **cannot have its own steps**. It can set keys such as `name`, `with`, `secrets`, `needs`, `if`, `permissions`, `concurrency` and `strategy`, so you can call the same workflow once per matrix value.

## The `uses` value

A call to a workflow in another repository has four parts: owner, repository, path to the file, and a ref after the `@` sign.

```yaml
uses: my-org/shared-workflows/.github/workflows/node-ci.yml@v1
```

The ref can be a tag, a branch or a full commit SHA. A full commit SHA is the safest choice because it cannot be moved, for the same reasons as pinning actions.

For a workflow in the same repository, use a local path that starts with `./` and no ref. It runs from the same commit as the caller:

```yaml
uses: ./.github/workflows/node-ci.yml
```

## Passing secrets: inherit or explicit

| | `secrets: inherit` | Explicit mapping |
|---|---|---|
| What is passed | Every secret the caller can see | Only the secrets you list |
| Where it works | Same organization or enterprise only | Any caller that is allowed to call the workflow |
| Trade-off | Short to write | More typing, but least privilege and clear |

With `inherit`, the called workflow uses the caller's secret names directly. With explicit mapping, you map a caller secret to the name the reusable workflow declared.

## Limits to know

- Environment variables set in the caller's workflow-level `env:` are **not** passed to the called workflow. Pass the values as inputs instead.
- `GITHUB_TOKEN` permissions can stay the same or be reduced inside the called workflow, but never raised above what the caller grants.
- Reusable workflows can call other reusable workflows, but only to a limited nesting depth, and there is a cap on how many reusable workflows one run can use. These numbers change over time, so check the current GitHub documentation.
- A reusable workflow in a private or internal repository can only be called by other repositories once that repository's Actions settings allow access (**Settings > Actions > General > Access**).

## Worked example

A central repository, `my-org/shared-workflows`, holds `.github/workflows/node-ci.yml`:

```yaml
name: Shared Node CI
on:
  workflow_call:
    inputs:
      node-version:
        description: Node.js version to test with
        type: string
        default: "20"
    secrets:
      npm-token:
        required: true
    outputs:
      version:
        description: Version read from package.json
        value: ${{ jobs.build.outputs.version }}

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.meta.outputs.version }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ inputs.node-version }}
          registry-url: "https://registry.npmjs.org"
          cache: npm
      - run: npm ci
        env:
          NODE_AUTH_TOKEN: ${{ secrets.npm-token }}
      - run: npm test
      - id: meta
        run: echo "version=$(node -p "require('./package.json').version")" >> "$GITHUB_OUTPUT"
```

Any repository in the organization can call it:

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]

jobs:
  ci:
    uses: my-org/shared-workflows/.github/workflows/node-ci.yml@v1
    with:
      node-version: "22"
    secrets:
      npm-token: ${{ secrets.NPM_TOKEN }}

  report:
    needs: ci
    runs-on: ubuntu-latest
    steps:
      - run: echo "Tested version ${{ needs.ci.outputs.version }}"
```

The `ci` job has no steps; it only calls. The `report` job needs `ci` and reads the output through the `needs` context. In the run graph you see the called job nested under the caller job.

## Try it

1. Create a new public repository named `reusable-demo` with a README (free account is fine).
2. Choose **Add file > Create new file**, name it `.github/workflows/reusable-hello.yml`, paste this and commit to `main`:

```yaml
name: Reusable hello
on:
  workflow_call:
    inputs:
      who:
        type: string
        default: world
    outputs:
      message:
        value: ${{ jobs.greet.outputs.message }}

jobs:
  greet:
    runs-on: ubuntu-latest
    outputs:
      message: ${{ steps.say.outputs.message }}
    steps:
      - id: say
        env:
          WHO: ${{ inputs.who }}
        run: echo "message=Hello, $WHO" >> "$GITHUB_OUTPUT"
```

3. Create `.github/workflows/call-hello.yml` and commit it to `main`:

```yaml
name: Call hello
on:
  workflow_dispatch:

jobs:
  hello:
    uses: ./.github/workflows/reusable-hello.yml
    with:
      who: learner

  show:
    needs: hello
    runs-on: ubuntu-latest
    steps:
      - run: echo "${{ needs.hello.outputs.message }}"
```

4. Open the **Actions** tab, select **Call hello**, then **Run workflow**.
5. Open the run. The graph shows the called job nested under `hello`, then `show`. The `show` log prints `Hello, learner`.
6. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- A reusable workflow is triggered by `on: workflow_call`; its inputs use the types `string`, `number` and `boolean`.
- `uses:` for a reusable workflow sits at **job** level, and that job cannot have `steps`.
- `secrets: inherit` works only within the same organization or enterprise; explicit mapping passes only named secrets.
- A workflow output must map to a job output; the caller reads it as `needs.<job-id>.outputs.<name>`.
- Caller workflow-level `env` is not passed, permissions can only be kept or reduced, and nesting is limited: check the docs for current numbers.

## Key terms

- **Reusable workflow**: a workflow with `on: workflow_call` that other workflows can call.
- **Caller workflow**: the workflow whose job calls the reusable workflow with `uses:`.
- **Ref**: the tag, branch or commit SHA after `@` that selects the version to run.
- **`secrets: inherit`**: passes all of the caller's secrets to the called workflow.
- **Nesting**: a reusable workflow calling another reusable workflow.
