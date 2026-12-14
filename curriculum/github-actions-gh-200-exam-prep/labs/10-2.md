# Lab: Narrow the matrix, shorten retention and compare minutes

**Goal**

You narrow the matrix to the versions the app supports, add job timeouts, and set artifact retention to 7 days in the workflow and in repository settings. Then you push a change, compare the new run's minutes with the baseline, and prove that a docs-only commit starts no run.

**Where and cost**

- **Environment:** the GitHub web UI. A terminal with the GitHub CLI (`gh`) is optional and is used only in the fallback blocks.
- **Time:** about 15 minutes.
- **Cost:** none. Your fork is public, and standard GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your fork from **Lab: Measure a slow pipeline, then filter, cache and cancel**, with your table at hand. For the CLI fallbacks, set `REPO=my-user/lab-repo` to your fork's owner and name, and set `RUN_ID` to the ID of the run you want to inspect (from `gh run list`).

## Part 1: Narrow the matrix and add timeouts

1. Open `package.json` in your fork and look for an `engines` field. It lists the Node versions the app supports.
2. Edit `ci.yml`. Change the matrix so it tests only the versions you support, on the operating system the app runs on. For this lab, keep Node `22` and `24` on Ubuntu only. If `engines` in your fork lists different versions, use those.
   - Keep `windows-latest` only if your project really must run on Windows.
3. Add `timeout-minutes: 10` to the job. The `test` job now starts like this:

```yaml
jobs:
  test:
    runs-on: ${{ matrix.os }}
    timeout-minutes: 10
    strategy:
      matrix:
        os: [ubuntu-latest]
        node-version: [22, 24]
```

   Without `timeout-minutes`, a stuck job can run until the default job timeout of 360 minutes. This workflow has one job. If your fork has more jobs, add `timeout-minutes` to every one of them.

4. Commit with **Commit message:** `Narrow matrix and add timeouts`.

## Part 2: Keep artifacts for 7 days

**In the workflow**

1. Edit `ci.yml` and add `retention-days: 7` to the upload step:

```yaml
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: test-report-${{ matrix.os }}-node${{ matrix.node-version }}
          path: test-report.txt
          retention-days: 7
```

2. Commit with **Commit message:** `Keep test reports for 7 days`.

**In repository settings**

3. Go to **Settings > Actions > General**.
4. Scroll to **Artifact and log retention**. Set the number of days to `7` and select **Save**.
   - This setting applies to logs as well as artifacts.
   - It is also the upper limit: a workflow's `retention-days` cannot go higher than this value.
   - New artifacts and logs use the new period.

**CLI fallback for the repository setting:**

```bash
gh api -X PUT "repos/$REPO/actions/permissions/artifact-and-log-retention" -F days=7
gh api "repos/$REPO/actions/permissions/artifact-and-log-retention"
```

The first command prints nothing when it succeeds. The second prints JSON that includes `"days": 7`. If the endpoint returns an error, use the UI steps instead, and check the REST API documentation for "artifact and log retention".

Your complete `ci.yml` should now look like this:

```yaml
name: CI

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

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

defaults:
  run:
    shell: bash

jobs:
  test:
    runs-on: ${{ matrix.os }}
    timeout-minutes: 10
    strategy:
      matrix:
        os: [ubuntu-latest]
        node-version: [22, 24]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node-version }}
          cache: npm
      - run: npm ci
      - run: npm test 2>&1 | tee test-report.txt
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: test-report-${{ matrix.os }}-node${{ matrix.node-version }}
          path: test-report.txt
          retention-days: 7
```

## Part 3: Push a change and compare

1. Open the **Actions** tab. Wait until the **Keep test reports for 7 days** run has finished successfully.
   - `setup-node` saves the npm cache at the end of a successful job when there was no cache hit. A run that is cancelled part-way may not save it.
2. Make a small code change that is not docs. For example, open `package.json`, select **Edit this file**, and change the `description` value slightly.
3. Commit with **Commit message:** `Measure optimized CI`.
4. Open that run. Expand the **Run actions/setup-node** step in one of the jobs. You should see a line saying the cache was restored.
5. Record the **Optimized** row in your table, the same way as for the baseline in the previous lab (**Run details > Usage**, or the CLI fallback).
6. Now test the path filter. Open `README.md`, select **Edit this file**, add one line of text, and commit with **Commit message:** `Docs only`.
7. Open the **Actions** tab. No new **CI** run appears for the **Docs only** commit.

**Check your work**

You are done when all of these are true:

- [ ] The optimized run's job minutes are about half of the baseline, or less. It has 2 jobs instead of 8, and the dependency install step is shorter because the cache was restored.
- [ ] The **Docs only** commit started no CI run.
- [ ] The repository setting under **Settings > Actions > General > Artifact and log retention** shows `7`.

Optional extra checks:

- List the artifacts of the optimized run. Each `expires_at` date should be about 7 days after the run.

```bash
gh api "repos/$REPO/actions/runs/$RUN_ID/artifacts" --jq '.artifacts[] | {name, expires_at}'
```

- Test the concurrency group. Make two quick code edits on `main`, a few seconds apart. The first run shows as **Cancelled** in the run list.

How each change saved minutes:

| Change | What it saves |
|---|---|
| `paths-ignore` | Whole runs for docs-only changes |
| `cache: npm` with `npm ci` | Download time in every job |
| `concurrency` with `cancel-in-progress` | Minutes spent on runs that are already out of date |
| Narrower matrix | Jobs you don't need, including the slower Windows jobs |
| `timeout-minutes` | A stuck job running up to the 360-minute default |
| 7-day retention | Artifact storage, not minutes |

**Clean up**

None is required. Everything ran in a public repository on standard GitHub-hosted runners, so the free tier covers it.

You can keep the fork for later practice. If you want a tidy repository, you can also do either of these:

- Delete the npm caches under **Actions > Management > Caches**.
- Delete the fork from **Settings > General > Danger Zone > Delete this repository**.
