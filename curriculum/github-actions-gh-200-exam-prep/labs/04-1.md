# Lab: Time a cold run and pass a version between jobs

**Goal**

You write a plain CI workflow with three jobs and time its cold run, so you have a number to beat later. A `version` job computes an app version and hands it to the `build` job as a job output.

**Where and cost**

- **Environment:** the GitHub web UI in your browser. A Codespace or local clone is optional, only for the CLI fallbacks.
- **Time:** about 12 minutes.
- **Cost:** nothing, if your fork is public. Public repositories use standard GitHub-hosted runners at no cost. If your fork is private, the runs use your free monthly Actions minutes and storage allowance. These runs are short, but check the current GitHub billing documentation for the allowance.

**Before you start**

You need:

- **Your fork of the course sample Node.js API**, with Actions enabled. If Actions is not enabled yet, open your fork's **Actions** tab and click **I understand my workflows, go ahead and enable them**.
- **A `package.json` and `package-lock.json` at the root of the repository**, and a working `npm test` script. Open `package.json` on the **Code** tab and check for a `"test"` entry under `"scripts"`.
- **A default branch called `main`.** If your default branch has another name, change `branches: [main]` in every workflow below to match.

Notes on the workflow file:

- **The file name:** you create `.github/workflows/lab-ci.yml`, with the workflow name **Lab CI**. If the file already exists from an earlier lab, open it with **Edit this file** and replace its contents. The sample app's own CI workflow may also run when you push. You only look at **Lab CI** runs.
- **The action versions:** the labs in this section use major versions of `actions/checkout`, `actions/setup-node`, `actions/cache` and `actions/upload-artifact` that are stable and documented. Newer major versions may exist; each action's README lists them.
- **The `npm ci` command:** `npm ci` needs `package-lock.json`. If your lock file is in a subfolder, add `working-directory: <folder>` to the npm steps.

Keep this table open in a text file. You fill in the first row now and the others in the next lab.

| Run | Cache | Install dependencies step | Total duration |
|---|---|---|---|
| Cold run | none | | |
| Cache miss (first run with cache) | miss, then saved | | |
| Warm run (re-run) | hit | | |

## Part 1: Write the workflow

The `version` job does three things:

- It reads the version from `package.json`. It falls back to `0.0.0` if there is none.
- It adds the first 7 characters of the commit SHA.
- It writes the result to `GITHUB_OUTPUT`.

The job then maps the step output to a job output. The `build` job reads that job output through `needs.version.outputs.version`.

1. On the **Code** tab, click **Add file > Create new file** and type `.github/workflows/lab-ci.yml` as the name. Each `/` you type creates a folder.
2. Paste this workflow:

```yaml
name: Lab CI

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  version:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.ver.outputs.version }}
    steps:
      - name: Check out the code
        uses: actions/checkout@v4

      - name: Compute the app version
        id: ver
        run: |
          base=$(node -p "require('./package.json').version || '0.0.0'")
          version="${base}-${GITHUB_SHA::7}"
          echo "Computed version: $version"
          echo "version=$version" >> "$GITHUB_OUTPUT"

  test:
    runs-on: ubuntu-latest
    steps:
      - name: Check out the code
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

  build:
    runs-on: ubuntu-latest
    needs: [version, test]
    env:
      APP_VERSION: ${{ needs.version.outputs.version }}
    steps:
      - name: Check out the code
        uses: actions/checkout@v4

      - name: Build
        run: |
          echo "Building version $APP_VERSION"
          mkdir -p dist
          echo "$APP_VERSION" > dist/version.txt
          cat dist/version.txt
```

3. Click **Commit changes...**, enter the message `Lab CI: cold run`, select **Commit directly to the `main` branch**, and click **Commit changes**.

## Part 2: Time the cold run

1. Select the **Actions** tab. In the left sidebar, click **Lab CI**, then click the newest run, **Lab CI: cold run**.
2. Wait for the green check. At the top of the run's **Summary** page, note the **Total duration**.
3. Click the **test** job. Each step shows its duration on the right. Note the time for **Install dependencies**.
4. Write both numbers in the **Cold run** row of your table.

There is no cache yet, so `npm ci` downloads every package from the npm registry.

CLI fallback (in a Codespace or a local clone with the `gh` CLI signed in):

```bash
gh run list --workflow lab-ci.yml --limit 3
gh run view --log --job <job-id>
```

The first command lists the latest Lab CI runs with their status, elapsed time and run ID. Run `gh run view <run-id>` to see the job IDs and job durations.

## Part 3: Follow the version from job to job

1. On the same run, check the job graph:
   - **version** and **test** run side by side.
   - **build** starts only after both finish, because it `needs` both.
2. Click the **version** job and expand **Compute the app version**. You see a line like `Computed version: 1.0.0-a1b2c3d`. The SHA part will differ.
3. Click the **build** job and expand **Build**. You see `Building version` followed by the same value, then the value again from `cat`.

The `build` job here stands in for a real build. It only writes the version to a file. If the build log shows an empty version, check these names; all three must match:

- the step `id` (`ver`)
- the name written to `GITHUB_OUTPUT` (`version`)
- the job `outputs` mapping

**Check your work**

- Your table has the **Cold run** row filled in.
- The **build** job's **Build** step prints the same value that the **version** job printed in **Compute the app version**.

**Clean up**

Nothing to clean up. Keep `lab-ci.yml` and your timing table: the next lab adds caching and an artifact to this workflow.
