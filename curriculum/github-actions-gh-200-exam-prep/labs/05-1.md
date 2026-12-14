# Lab: Run the broken pipeline and read the first failures

**Goal**

You set up a lab repository whose CI workflow has five planted faults, run it, and read the failures from the top down. This lab is only about finding evidence: you fix the faults in the next two labs.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** free. Keep the lab repository **public**. Standard GitHub-hosted runners are free for public repositories. If you make the repository private, the runs count against your free monthly Actions minutes. Each run here takes well under a minute per job.

**Before you start**

- Sign in to your free GitHub account.
- The workflow has four jobs: `version`, `test`, `build` and `report`. The five faults are a wrong `needs`, a missing token permission, a bad cache key, a misplaced `if:` condition and a wrong output name. You know the categories. Your job across the three labs is to find where each one is and prove it from a log line.

## Get the lab repository

Choose **one** of the two options.

**Option A: fork the lab repository**

1. Open the lab repository linked at the top of this lab page and select **Fork**.
2. On the **Create a new fork** page:
   - Owner: your personal account.
   - Repository name: `broken-pipeline-lab`.
   - Leave **Copy the `main` branch only** ticked.
   - Select **Create fork**.
3. In your fork, open the **Actions** tab. GitHub shows a message that workflows are not run on forked repositories until you allow them. Select **I understand my workflows, go ahead and enable them**.

**Option B: build the same repository yourself**

Use this option if the link is not available. You will paste the faults in yourself, so try not to study the workflow as you paste it.

1. Select **+** (top right) > **New repository**.
   - Repository name: `broken-pipeline-lab`
   - Visibility: **Public**
   - Tick **Add a README file**.
   - Select **Create repository**.
2. For each file below, select **Add file > Create new file**. Type the full path in the name box (typing `/` creates folders). Paste the content, select **Commit changes...**, keep **Commit directly to the `main` branch**, and select **Commit changes**.
3. Create the workflow file **last**, so the first run sees every other file.

`package.json`

```json
{
  "name": "broken-pipeline-lab",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}
```

`package-lock.json`

```json
{
  "name": "broken-pipeline-lab",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "broken-pipeline-lab",
      "version": "1.0.0"
    }
  }
}
```

`src/app.js`

```javascript
function add(a, b) {
  return a + b;
}

module.exports = { add };
```

`test/app.test.js`

```javascript
const test = require('node:test');
const assert = require('node:assert');
const { add } = require('../src/app');

test('add returns the sum of two numbers', () => {
  assert.strictEqual(add(2, 3), 5);
});
```

`TROUBLESHOOTING.md`

```markdown
# Troubleshooting checklist

| # | Fault | Job and step | Log line that revealed it | Fix |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |
```

`.github/workflows/ci.yml` (this one contains the faults)

```yaml
name: CI

on:
  push:
    branches: [main]
    paths-ignore:
      - 'README.md'
      - 'TROUBLESHOOTING.md'
  workflow_dispatch:

permissions:
  contents: read

jobs:
  version:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.ver.outputs.app_version }}
    steps:
      - name: Compute version
        id: ver
        run: echo "version=1.0.${{ github.run_number }}" >> "$GITHUB_OUTPUT"

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Cache npm downloads
        uses: actions/cache@v4
        with:
          path: ~/.npm
          key: npm-${{ runner.os }}-${{ hashFiles('package-lok.json') }}
          restore-keys: |
            npm-${{ runner.os }}-

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        if: failure()
        run: npm test

      - name: Show test help
        run: echo "::notice::Tests failed? Run npm test on your machine to see the same error."

  build:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - name: Show the needs context
        env:
          NEEDS_JSON: ${{ toJSON(needs) }}
        run: echo "$NEEDS_JSON"

      - name: Check the version
        env:
          VERSION: ${{ needs.version.outputs.version }}
        run: |
          if [ -z "$VERSION" ]; then
            echo "::error::VERSION is empty. The build cannot continue."
            exit 1
          fi
          echo "Building version $VERSION"

  report:
    runs-on: ubuntu-latest
    needs: test
    env:
      GH_TOKEN: ${{ github.token }}
    steps:
      - name: Mark the commit as tested
        run: |
          gh api "repos/${{ github.repository }}/statuses/${{ github.sha }}" \
            -f state=success \
            -f context="lab/tests" \
            -f description="Tests passed"
```

If a newer major version of `actions/checkout`, `actions/setup-node` or `actions/cache` is current when you take this lab, you can use it. The faults behave the same way.


## Run the workflow and read the first failure

1. Open the **Actions** tab and select **CI** in the left sidebar.
2. Select **Run workflow**, keep **Branch: main**, and select **Run workflow**. Option B users: your last commit already started a run, so you can use that run instead.
3. Open the new run. On the **Summary** page, study the job graph before you read any logs:
   - `test` has arrows to `build` and to `report`.
   - `version` stands alone, with nothing connected to it. Keep that in mind.
4. Expected result: `version` and `test` are green, and `build` and `report` are red. Under **Annotations**, you see:
   - an error for `build`: "VERSION is empty. The build cannot continue."
   - an error for `report`: "Process completed with exit code 1."
5. Select the **build** job. The log opens at the failed step, **Check the version**. Read from the top of the step down to the first error line:
   - `Error: VERSION is empty. The build cannot continue.`
   - then `Error: Process completed with exit code 1.`
6. Expand the step above it, **Show the needs context**. The printed JSON contains only a `test` key, with `"result": "success"`. There is no `version` key. This is your first clue: a job can only read `needs.<job>` for jobs listed in its own `needs`.
7. Select the **report** job and expand **Mark the commit as tested**. Near the end, find a line that says `Resource not accessible by integration` and ends with `(HTTP 403)`.
8. In the same job, expand **Set up job** and then the **GITHUB_TOKEN Permissions** group. It lists only `Contents: read` and `Metadata: read`. Compare this list with what the step is trying to do: create a commit status.

**Check your work**

- The first **CI** run shows `version` and `test` green, and `build` and `report` red.
- You have found the needs JSON with only a `test` key, the `(HTTP 403)` line, and the permissions list without Statuses. Note them down; the checklist needs them.

**Clean up**

Nothing to clean up. Keep the `broken-pipeline-lab` repository and the failed run: the next lab re-runs it with debug logging and starts fixing the faults.
