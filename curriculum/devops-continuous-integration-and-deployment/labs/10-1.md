# Lab: Set up the broken pipeline and fix the run that never started

**Goal**

You set up a CI workflow that contains five planted faults, plus a checklist in the repository. Then you find and fix the first fault from what the run page tells you, the way you would on a real team, and record the evidence in the checklist.

**Where and cost**

- Environment: the GitHub web UI.
- Time: about 13 minutes.
- Cost: none, as long as the repository is **public**. Standard GitHub-hosted runners are free for public repositories.
- Warning: if you use a **private** copy instead, every run uses your account's included Actions minutes. The broken workflow starts Windows and macOS jobs, and those use minutes at a higher rate. Keep the repository public. If it must be private, check the current Actions billing page before your first run.

**Before you start**

- You need a free GitHub account.
- You need your fork of the course sample app (the small Node.js API with tests) from the first CI lab. If you don't have one, open the sample app from the course page and select **Fork** > **Create fork**. Forks of public repositories are public.
- Check that the root of the repository has a `package.json` with a `test` script and a `package-lock.json` file. The workflow relies on both.
- If Actions has never been enabled on the fork, open the **Actions** tab and select **I understand my workflows, go ahead and enable them**.
- Work in one browser tab for the code and one for the **Actions** tab.

## Step 1: Set up the broken repository

The workflow file is printed below so that you can create it. Paste it without studying it. The skill you are practising is finding faults from what a run tells you, not from reading YAML.

1. Open your fork and go to the **Actions** tab.
2. In the left sidebar, select **Node.js CI**, the workflow from the first lab. On the right, open the **...** menu and choose **Disable workflow**. Do the same for any other workflow in the sidebar. This keeps the run list clear, so you only see runs of the broken pipeline.
3. Go to the **Code** tab and select **Add file** > **Create new file**.
4. In **Name your file**, type `LAB-CHECKLIST.md` and paste this content:

    ```markdown
    # Fix the broken pipeline: checklist

    Tick a box by changing `[ ]` to `[x]`, and paste the link to the run that proves it.

    - [ ] The workflow is valid and every job appears in the run graph. Evidence:
    - [ ] The test matrix creates at most 4 jobs, and none of them run on macOS. Evidence:
    - [ ] The `report` job publishes its commit status with no HTTP 403 error. Evidence:
    - [ ] A run on a new commit logs "Cache restored from key". Evidence:
    - [ ] A commit message containing `$(whoami)` is printed as plain text and not executed. Evidence:
    - [ ] The whole pipeline is green and the run's total duration is under 4 minutes. Evidence:
    ```

5. Select **Commit changes...**. Keep **Commit directly to the `main` branch** selected, use the commit message `Add lab checklist`, and select **Commit changes**.
6. Select **Add file** > **Create new file** again. In **Name your file**, type `.github/workflows/fix-me.yml`. Typing the slashes creates the folders.
7. Paste this workflow:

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
            os: [ubuntu-latest, windows-latest, macos-latest]
            node: [20, 22, 24]
        steps:
          - uses: actions/checkout@v5
          - uses: actions/setup-node@v5
            with:
              node-version: ${{ matrix.node }}
          - uses: actions/cache@v4
            with:
              path: ~/.npm
              key: ${{ runner.os }}-npm-${{ github.sha }}
          - run: npm ci
          - run: npm test

      build:
        needs: tests
        runs-on: ubuntu-latest
        steps:
          - uses: actions/checkout@v5
          - name: Show what is being built
            run: echo "Building commit: ${{ github.event.head_commit.message }}"
          - uses: actions/setup-node@v5
            with:
              node-version: 22
          - run: npm ci
          - run: npm run build --if-present

      report:
        needs: build
        runs-on: ubuntu-latest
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

    Newer major versions of these actions may exist. The versions shown work, and you can check each action's README for its current version.

8. The editor may underline part of the file. Ignore that for now. Select **Commit changes...**, use the message `Add CI pipeline`, and select **Commit changes**. This push starts the first run.

## Step 2: Investigate the run that never started

1. Go to the **Actions** tab. The newest run, **Add CI pipeline**, has a red X. Open it.
2. Notice what is missing: the run page has no job graph. It shows an error annotation instead. This means GitHub rejected the workflow file before any runner was assigned.
3. Read the annotation. It gives the file, a line and column, and a message saying that the job `build` depends on an unknown job.
4. Select **View workflow file** (or open the file from the **Code** tab). Compare the value after `needs:` in `build` with the job ids under `jobs:`.

**What you should find:** `build` has `needs: tests`, but the job id is `test`. A `needs` value must match a job id exactly.

5. Fix it. Open `.github/workflows/fix-me.yml` on the **Code** tab and select the pencil icon (**Edit this file**). Change the line to:

    ```yaml
        needs: test
    ```

6. Select **Commit changes...**, use the message `Fix needs in build job`, and select **Commit changes**.
7. Open the new run. Check that the job graph now shows `lint`, then the `test` matrix, then `build`, then `report`. Copy the run's URL from the address bar.
8. On the **Code** tab, edit `LAB-CHECKLIST.md`. Tick the first item and paste the run URL after "Evidence:". Commit with the message `Checklist: workflow valid`.

**Check your work**

- The newest run of **Fix the broken pipeline** shows a job graph with `lint`, the `test` matrix, `build` and `report`. Some jobs may still be red: the next labs fix them.
- `LAB-CHECKLIST.md` has the first item ticked with a run link.

**Clean up**

Nothing to clean up. Keep `fix-me.yml` and `LAB-CHECKLIST.md` as they are, and keep the other workflows disabled: the next lab continues with the same run list.
