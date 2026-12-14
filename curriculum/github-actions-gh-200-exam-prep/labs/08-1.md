# Lab: A central reusable workflow called from two repositories

**Goal**

You act as the owner of a small organization. You move the test-and-build logic into one reusable workflow in a `ci-workflows` repository, and call it from two app repositories with different inputs. This sets up the repositories that the rest of this section's labs govern.

**Where and cost**

- **Environment:** GitHub web UI. A command line fallback is given for some steps, but you don't need it.
- **Time:** about 15 minutes.
- **Cost:** nothing. You use your free GitHub account and the free organization you created when you set up your practice environment.
  - All repositories in this section's labs are **public**. GitHub Actions is free on standard GitHub-hosted runners in public repositories.
  - Some features these labs use, such as organization secrets for repositories and rulesets, work on the Free plan only for public repositories. Organization-wide rulesets may need a paid plan. Check the current GitHub documentation if a menu described here is missing.
  - No step needs a paid plan. If GitHub offers you an upgrade or a trial, close the prompt.
- **Safety:** the repositories are public, so never store a real token or password in them.

**Before you start**

- You are signed in to GitHub and you are an **owner** of your free practice organization. This lab calls it `my-org`. Every time you see `my-org` in a path, a YAML file or a command, use your own organization's name instead.
- You know how to read a workflow run page (the run summary, the job graph and the job logs).
- The lab creates three public repositories in the organization:

| Repository | Purpose |
|---|---|
| `ci-workflows` | Holds the central reusable workflow |
| `app-one` | First caller; also reads the secret and gets the ruleset |
| `app-two` | Second caller; also runs the blocked action |

**How to add a file in the web UI.** Many steps below ask you to add a file. You do it the same way each time:

1. On the repository page, select **Add file > Create new file**.
2. In the name box, type the full path, for example `.github/workflows/ci.yml`. Typing `/` creates a folder.
3. Paste the content.
4. Select **Commit changes...**.
5. Leave **Commit directly to the `main` branch** selected and select **Commit changes**.

## Part 1: Create the central reusable workflow

A **reusable workflow** is a workflow file that starts with `on: workflow_call`. Other workflows can call it like a single job. Here it holds the test-and-build logic, so every repository runs the same steps.

1. Select **+** (top right) > **New repository**.
2. Fill in the form:
   - Owner: `my-org`
   - Repository name: `ci-workflows`
   - Visibility: **Public**
   - Turn on **Add README**
3. Select **Create repository**.
4. Add the file `.github/workflows/node-ci.yml` with this content:

```yaml
name: Node CI (reusable)

on:
  workflow_call:
    inputs:
      node-version:
        description: Node.js version to test with
        type: string
        required: false
        default: '22'
    outputs:
      build-result:
        description: Result of the build step
        value: ${{ jobs.test-and-build.outputs.build-result }}

permissions:
  contents: read

jobs:
  test-and-build:
    runs-on: ubuntu-latest
    outputs:
      build-result: ${{ steps.build.outputs.result }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ inputs.node-version }}
      - name: Test
        run: npm test
      - name: Build
        id: build
        run: |
          npm run build
          echo "result=ok" >> "$GITHUB_OUTPUT"
```

5. Open the **Actions** tab. You see no runs, which is expected. A workflow that only has `on: workflow_call` never starts by itself. It runs only when another workflow calls it.

Note: `actions/checkout@v5` and `actions/setup-node@v5` are real major tags. A newer major tag may exist when you take this lab. You can check each action's Marketplace page, but `v5` still works for this lab.

## Part 2: Create two caller repositories

1. Create a second public repository in `my-org`:
   - Repository name: `app-one`
   - Turn on **Add README**
2. In `app-one`, add `package.json`:

```json
{
  "name": "app-one",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "test": "node --test",
    "build": "node -e \"console.log('build ok')\""
  }
}
```

3. Add `test/sum.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert');

test('adds numbers', () => {
  assert.strictEqual(1 + 2, 3);
});
```

4. Add `.github/workflows/ci.yml`. Replace `my-org` with your organization name:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  ci:
    uses: my-org/ci-workflows/.github/workflows/node-ci.yml@main
    with:
      node-version: '22'

  report:
    needs: ci
    runs-on: ubuntu-latest
    steps:
      - run: echo "Central workflow build result: ${{ needs.ci.outputs.build-result }}"
```

5. Open **Actions** in `app-one` and select the **CI** run.
   - The job graph shows a box named `ci / test-and-build`. This is the job from the central workflow, named `<caller job> / <called job>`. A second box, `report`, follows it.
   - When both are green, open **report**. The log shows `Central workflow build result: ok`. That value is the reusable workflow's output, read through `needs.ci.outputs`.
6. Create the third public repository, `app-two`, with **Add README** turned on.
7. Add the same `package.json` and `test/sum.test.js` to `app-two`. In `package.json`, change `"name"` to `"app-two"`.
8. Add `.github/workflows/ci.yml` to `app-two`. Use the same file as in `app-one`, with one change: set `node-version: '24'`. Both repositories now share one set of steps but pass different inputs.
9. Check the **Actions** tab of `app-two`. You see a green CI run with `ci / test-and-build` in the graph.

If a run fails with an error that the workflow was not found, check these three things in the `uses:` line:

- the organization name,
- the path `.github/workflows/node-ci.yml`,
- the ref `@main`.

In real projects, you would pin the ref to a tag or a commit SHA instead of `main`. The lesson on using Marketplace actions safely explains why.

**CLI fallback (optional).** If you use the `gh` CLI on your own machine, you can create the three repositories with these commands. Each command prints the new repository's URL.

```bash
gh repo create my-org/ci-workflows --public --add-readme
gh repo create my-org/app-one --public --add-readme
gh repo create my-org/app-two --public --add-readme
```

**Check your work**

- The latest CI runs in `app-one` and `app-two` are green, and each job graph shows `ci / test-and-build`.
- The `report` job in `app-one` prints `Central workflow build result: ok`.

**Clean up**

Nothing to clean up. Keep all three repositories: the next labs add a secret, a policy and a ruleset to them.
