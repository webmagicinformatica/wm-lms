# Build a composite action

Picture four repositories. Every workflow in them starts with the same steps: set up Node.js, install the dependencies, run the tests. When the Node.js version changes, you edit four files, and sooner or later one of them is missed. A **composite action** lets you write those steps once and call them from any workflow with a single `uses:` line.

## What a composite action is

A composite action is an action whose `action.yml` file lists ordinary workflow steps. You set `runs.using` to `composite` and put the steps under `runs.steps`.

- Each step is either a `run:` command or a `uses:` line that calls another action.
- There is no extra runtime or container to manage. The action works on any operating system its steps support.
- In the calling job, the whole action appears as one step. Its inner steps appear inside that step's log.

This makes it the simplest type of action to write when your goal is to package repeated setup steps.

## How it works

Data moves through a composite action in three stages.

### Inputs

You declare inputs in the `inputs:` section of `action.yml`. Each input has a `description`, and it can have `required` and a `default`. The calling workflow passes values with `with:`. Inside the action, steps read them through the **inputs context**, for example `${{ inputs.node-version }}`. Input values are strings, so quote defaults such as `'20'`.

### Steps and the shell rule

The steps under `runs.steps` look like workflow steps, with one important difference: **every `run` step must have a `shell` key**. A workflow can set a default shell with `defaults.run.shell`, but a composite action does not inherit it. If a `run` step has no `shell`, the action is rejected as invalid and the job fails.

### Outputs

To return a result, a step with an `id` writes a `name=value` line to the file named by the `GITHUB_OUTPUT` environment variable. That only creates a step output. To make it an action output, the `outputs:` section maps it with a `value` key:

```yaml
outputs:
  node-used:
    description: Node.js version that ran
    value: ${{ steps.ver.outputs.node }}
```

The caller then reads it as `steps.<step-id>.outputs.node-used`.

## Key options and limits

| Topic | Rule |
|---|---|
| `runs.using` | `composite` |
| `runs.steps` | A list of `run` or `uses` steps |
| `shell` | Required on every `run` step; workflow defaults don't apply |
| Inputs | Read with `${{ inputs.<id> }}`; values are strings |
| Outputs | Need a `value`, usually `${{ steps.<id>.outputs.<name> }}` |
| Secrets | No `secrets` context inside the action; pass them in as inputs |
| Bundled files | `github.action_path` points at the action's folder |
| Nesting | A composite action can call other actions; nesting depth is limited, so check the current documentation |

## Worked example

This action lives in `.github/actions/node-ci/action.yml`. It sets up Node.js, installs and tests, and reports the Node.js version that ran. The example uses `actions/setup-node@v4`; check the action's page for the current major version.

```yaml
name: Node CI
description: Set up Node.js, install and test
inputs:
  node-version:
    description: Node.js version to use
    default: '20'

outputs:
  node-used:
    description: Node.js version that ran
    value: ${{ steps.ver.outputs.node }}

runs:
  using: composite
  steps:
    - uses: actions/setup-node@v4
      with:
        node-version: ${{ inputs.node-version }}
    - run: npm ci && npm test
      shell: bash
    - id: ver
      run: echo "node=$(node --version)" >> "$GITHUB_OUTPUT"
      shell: bash
```

A workflow in the same repository calls it like this:

```yaml
name: Use node-ci
on: push
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - id: ci
        uses: ./.github/actions/node-ci
        with:
          node-version: '22'

      - run: echo "Ran on ${{ steps.ci.outputs.node-used }}"
```

What to notice:

- **Checkout comes first.** A local action is only on the runner after `actions/checkout` has run.
- The path starts with `./` and points at the folder that holds `action.yml`.
- The step has `id: ci`, so the last step can read `steps.ci.outputs.node-used`.
- From another repository you would write the owner, repository name and a version tag instead, for example `uses: my-org/node-ci@v1`.

## Passing inputs safely, and bundled scripts

When a script uses an input, pass it through an environment variable instead of pasting the expression into the command. This keeps untrusted text out of your script:

```yaml
    - run: echo "Testing on Node $NODE_VERSION"
      shell: bash
      env:
        NODE_VERSION: ${{ inputs.node-version }}
```

If the action ships its own script, find it through `github.action_path`:

```yaml
    - run: bash "${{ github.action_path }}/check.sh"
      shell: bash
```

## Try it

You need a test repository with a small Node.js project: a `package.json` with a `test` script and a committed `package-lock.json`.

1. In the repository, choose **Add file > Create new file**. Name it `.github/actions/node-ci/action.yml` and paste the action above. Commit to the default branch.
2. Create `.github/workflows/use-node-ci.yml` with the caller workflow above and commit it.
3. Open the **Actions** tab and select the **Use node-ci** run.
4. Expand the `./.github/actions/node-ci` step and find the inner steps. The last step should print a version that starts with `v22`.
5. Remove `shell: bash` from one step in `action.yml`, commit, and read the error in the new run. Then put the line back.
6. Clean up: delete both files, or delete the test repository if you created it for this.

## Exam tips

- A composite action uses `runs.using: composite` with a `runs.steps` list.
- `shell` is required on every `run` step; workflow `defaults` are not inherited.
- Action outputs need a `value` that points at `steps.<id>.outputs.<name>`, so the step needs an `id`.
- Steps read inputs from the `inputs` context, and secrets must be passed in as inputs.
- A local action (`./path`) needs `actions/checkout` earlier in the job.

## Key terms

- **Composite action**: an action whose `action.yml` lists workflow steps under `using: composite`.
- **Inputs context**: `${{ inputs.<id> }}`, how steps read the values the caller passed with `with:`.
- **GITHUB_OUTPUT**: the file a step writes `name=value` lines to, creating step outputs.
- **Output value mapping**: the `value` key that turns a step output into an action output.
- **github.action_path**: the path to the folder that holds the action's files.
