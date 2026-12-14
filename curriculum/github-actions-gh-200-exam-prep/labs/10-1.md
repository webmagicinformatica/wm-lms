# Lab: Measure a slow pipeline, then filter, cache and cancel

**Goal**

You take a deliberately slow CI workflow and measure how many runner minutes one run uses. Then you apply the first fixes from "Ten mistakes that make workflows slow or expensive": path filters for docs, dependency caching, and a concurrency group that cancels outdated runs.

**Where and cost**

- **Environment:** the GitHub web UI. A terminal with the GitHub CLI (`gh`) is optional and is used only in the fallback blocks. A Codespace already has `gh` installed.
- **Time:** about 15 minutes.
- **Cost:** none. Your fork of a public repository is public. Standard GitHub-hosted runners are free for public repositories, so the free tier covers the whole lab.

> **Keep the repository public.** If you copy the lab into a private repository instead of forking it, every run uses your plan's included minutes. Windows minutes also count at a higher rate than Linux minutes. Check the current GitHub Actions billing documentation before you run anything in a private repository.

**Before you start**

- Sign in to your free GitHub account.
- Open the lab repository linked on this lab's page.
- The lab repository is a small Node.js app. Check that it has these two files in its root:
  - `package.json`, with a `test` script
  - `package-lock.json`, which the caching step needs
- Have a small table ready (a text file or paper) to record your numbers:

| Run | Jobs | Total duration (wall clock) | Job minutes (each job rounded up, then added) |
|---|---|---|---|
| Baseline | | | |
| Optimized | | | |

GitHub-hosted minutes are counted per job, and each job is rounded up to the nearest whole minute. The last column is the one to compare.

## Part 1: Fork the repo and measure a baseline run

1. On the lab repository page, select **Fork**.
2. On the **Create a new fork** page, fill in the fields:
   - **Owner:** your personal account
   - **Repository name:** leave the default
   - **Copy the `main` branch only:** leave this selected
3. Select **Create fork**.
4. In your fork, open the **Actions** tab. You see the message "Workflows aren't being run on this forked repository". Select **I understand my workflows, go ahead and enable them**.
5. Go to the **Code** tab and open `.github/workflows/ci.yml`. Select the pencil icon (**Edit this file**).
6. Replace the whole content with the baseline below. This makes sure your numbers match the rest of the steps.

```yaml
name: CI

on:
  push:
  pull_request:
  workflow_dispatch:

defaults:
  run:
    shell: bash

jobs:
  test:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest]
        node-version: [18, 20, 22, 24]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node-version }}
      - run: npm install
      - run: npm test 2>&1 | tee test-report.txt
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: test-report-${{ matrix.os }}-node${{ matrix.node-version }}
          path: test-report.txt
```

This file has four problems on purpose:

- It runs on every push, even docs-only pushes.
- It reinstalls dependencies from scratch every time.
- It tests four Node versions on two operating systems, which makes 8 jobs.
- It keeps reports for the default 90 days.

7. Select **Commit changes...**. Enter these values:
   - **Commit message:** `Baseline CI`
   - Leave **Commit directly to the `main` branch** selected.
8. Select **Commit changes**.
   - If GitHub does not let you commit because the file is identical, go to **Actions > CI > Run workflow** instead. Leave **Branch: main** and select **Run workflow**.
9. Open the **Actions** tab and select the **Baseline CI** run. Wait until all 8 jobs finish. The Windows jobs usually take noticeably longer than the Ubuntu jobs.
10. On the run's **Summary** page, note the **Total duration** shown at the top.
11. In the left sidebar, under **Run details**, select **Usage**. The page lists each job with its run time. Record these in the **Baseline** row:
    - the number of jobs
    - the job minutes, with each job rounded up to a whole minute and then added together
    - If your view looks different, use the job times shown next to each job in the left sidebar.

**CLI fallback for measuring a run.** Replace `my-user/lab-repo` with your fork's owner and name.

```bash
REPO=my-user/lab-repo
gh run list --repo "$REPO" --workflow ci.yml --limit 5
```

You see a list of recent runs with their status, title and run ID. Copy the ID of the **Baseline CI** run, then run:

```bash
RUN_ID=1234567890
gh run view "$RUN_ID" --repo "$REPO" --json jobs \
  --jq '[.jobs[] | select(.conclusion != "skipped") | (((.completedAt | fromdateiso8601) - (.startedAt | fromdateiso8601)) / 60 | ceil)] | add'
```

The output is one whole number: the job minutes for that run, with each job rounded up.

## Part 2: Skip CI for docs-only changes

1. Open `.github/workflows/ci.yml` again and select **Edit this file**.
2. Replace the `on:` block with this one. Leave `workflow_dispatch:` in place so you can still start a run by hand.

```yaml
on:
  push:
    paths-ignore:
      - '**.md'
      - 'docs/**'
  pull_request:
    paths-ignore:
      - '**.md'
      - 'docs/**'
  workflow_dispatch:
```

3. Select **Commit changes...**, enter **Commit message:** `Skip CI for docs`, and select **Commit changes**.

This commit changes `ci.yml` itself, so it still starts a run. That is expected. The filter only skips a push when every changed file matches an ignored pattern.

## Part 3: Cache dependencies and cancel outdated runs

1. Edit `ci.yml` again.
2. Directly under the `on:` block, add a `concurrency` block at the top level, at the same indentation as `on:` and `jobs:`:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

   This puts every run of this workflow on the same branch or pull request into one group. When a new run starts in that group, GitHub cancels the older run that is still in progress.

3. In the `actions/setup-node` step, add `cache: npm`. Then change `npm install` to `npm ci`. The two steps now read:

```yaml
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node-version }}
          cache: npm
      - run: npm ci
```

   - `cache: npm` uses the built-in caching in `setup-node`. The cache key is based on a hash of `package-lock.json`, so the cache only changes when your dependencies change.
   - `npm ci` installs exactly what the lock file lists.

4. Commit with **Commit message:** `Cache npm and add concurrency`.

**Check your work**

- Your table has the **Baseline** row filled in: 8 jobs and their job minutes.
- `ci.yml` on `main` has the `paths-ignore` filters, the `concurrency` block, `cache: npm` and `npm ci`, and the latest run is green.

**Clean up**

Nothing to clean up. Keep the fork and your table: the next lab finishes the optimization and compares the numbers.
