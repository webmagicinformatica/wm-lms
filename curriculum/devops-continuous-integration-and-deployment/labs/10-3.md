# Lab: Fix the cache key and a script injection, then hit the target time

**Goal**

You find the last two planted faults: a cache key that can never match the next run, and a `run:` step that executes text from a commit message. Then you confirm the pipeline finishes under the target time and complete the checklist with evidence.

**Where and cost**

- Environment: the GitHub web UI. An optional `gh` CLI fallback is shown at the end.
- Time: about 15 minutes.
- Cost: none, as long as the repository is **public**. Standard GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your fork from **Lab: Narrow an over-wide matrix and fix a missing permission**. The latest run should have `lint`, 3 `test` jobs, `build` and `report`, all green.

## Step 1: Check whether the cache ever helps

1. Open the latest run and select one `test` job. Expand the `actions/cache` step (shown as **Run actions/cache@v4**).
2. Read the result. The log says `Cache not found for input keys:` followed by a key that ends in a long commit SHA.
3. Open the previous run and look at the same step. The key ends in a different SHA, and again no cache is found.
4. Near the end of the job, expand **Post Run actions/cache@v4**. A cache is saved under the SHA key every time. One `test` job may log a warning that another job is already creating this cache. That warning is harmless.

**What you should find:** the key changes on every commit, so a cache saved by one run can never match the next. Every run downloads all its dependencies again.

Don't use a re-run to judge a cache. A re-run uses the same commit SHA, so it finds the cache that the first attempt saved. That would hide this fault.

5. Edit `fix-me.yml` and replace the cache step with a key that changes only when the lock file changes, plus a fallback prefix:

    ```yaml
          - uses: actions/cache@v4
            with:
              path: ~/.npm
              key: ${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}
              restore-keys: |
                ${{ runner.os }}-npm-
    ```

    `actions/setup-node` also has built-in caching (`cache: npm`). That is an equally good fix if you prefer it.

6. Commit with the message `Cache on the lock file hash`. On this run, the cache is still missed once, and then saved under the new key.
7. Don't tick the cache item yet. The next step makes another commit, and that run should restore the cache.

## Step 2: Test what the build step runs

The `build` job prints the commit message. Commit messages are written by whoever pushes, so treat them as untrusted input.

1. Edit `LAB-CHECKLIST.md` and tick the matrix and permission items if you haven't already. Select **Commit changes...** and use exactly this commit message:

    ```text
    Update checklist $(whoami)
    ```

2. Open the new run, select the `build` job, and expand **Show what is being built**.
3. Look at the first line of the step, which starts with `Run echo`. It shows the script after GitHub replaced the expression: your commit message has become part of the shell command.
4. Look at the output. It reads `Building commit: Update checklist` followed by the runner's user name (for example `runner`), not the literal text `$(whoami)`. The shell executed part of your commit message.

**What you should find:** `${{ github.event.head_commit.message }}` is placed inside `run:`, so anyone who can push can run commands on the runner.

5. While you are on this run, open a `test` job and expand the cache step. It now logs `Cache restored from key:` with the lock-file key. Tick the cache item with this run's URL in the next commit.
6. Edit `fix-me.yml` and pass the value through an environment variable instead:

    ```yaml
          - name: Show what is being built
            env:
              COMMIT_MSG: ${{ github.event.head_commit.message }}
            run: echo "Building commit: $COMMIT_MSG"
    ```

7. Commit with this exact message, so that the same test runs again:

    ```text
    Pass commit message through env $(whoami)
    ```

8. Open the new run and expand **Show what is being built** in the `build` job. The `Run echo` line now shows `$COMMIT_MSG`, and the output prints `$(whoami)` as plain text. Note this run's URL.

## Step 3: Confirm the target time and finish the checklist

1. Open the latest run. On the **Summary** page, read **Total duration**. The target is under 4 minutes with a warm cache.
2. If the run is slower, compare each job's duration in the left sidebar. A long gap before a job starts usually means it was waiting in the queue at a busy time, not that your workflow is slow. If that happened, select **Run workflow** for **Fix the broken pipeline** on the **Actions** tab and check the new run.
3. Edit `LAB-CHECKLIST.md`. Tick the remaining items (cache, injection and the final green run), paste each run URL, and commit with the message `Complete lab checklist`.

**CLI fallback** (optional, from any terminal or Codespace where `gh` is signed in to your account, inside a clone of the fork):

```bash
gh run list --workflow fix-me.yml --limit 5
gh run view <run-id> --log-failed
gh run rerun <run-id> --failed --debug
```

The first command lists the latest runs with their status and IDs. The second prints only the logs of failed steps. The third re-runs the failed jobs with debug logging. Replace `<run-id>` with an ID from the list.

**Check your work**

You are done when all of these are true:

- The latest run of **Fix the broken pipeline** is green: `lint`, 3 `test` jobs, `build` and `report`.
- Its **Total duration** on the run summary is under the 4-minute target.
- `LAB-CHECKLIST.md` on `main` has every box ticked, each with a run link as evidence.

If something is still red, compare your file with this reference:

```yaml
name: Fix the broken pipeline

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npm run lint --if-present

  test:
    needs: lint
    runs-on: ${{ matrix.os }}
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest]
        node: [20, 22, 24]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node }}
      - uses: actions/cache@v4
        with:
          path: ~/.npm
          key: ${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}
          restore-keys: |
            ${{ runner.os }}-npm-
      - run: npm ci
      - run: npm test

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Show what is being built
        env:
          COMMIT_MSG: ${{ github.event.head_commit.message }}
        run: echo "Building commit: $COMMIT_MSG"
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npm run build --if-present

  report:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      statuses: write
    steps:
      - name: Publish a commit status
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          gh api "repos/$GITHUB_REPOSITORY/statuses/$GITHUB_SHA" \
            -f state=success \
            -f context=ci/pipeline \
            -f description="All checks passed"
```

**Clean up**

Nothing to clean up. Every run used free GitHub-hosted runners in a public repository, and debug logging was switched on for one re-run only.

- If you set an `ACTIONS_STEP_DEBUG` variable or secret yourself, delete it under **Settings** > **Secrets and variables** > **Actions**, so that later runs don't produce debug logs.
- If later labs use the **Node.js CI** workflow, re-enable it: on the **Actions** tab, select it in the sidebar, open the **...** menu and choose **Enable workflow**.
