# Lab: Add a job summary and a lint annotation

**Goal**

When something fails, nobody wants to dig through logs. You write a results table to the run page with `GITHUB_STEP_SUMMARY`, and add a lint check whose error appears as an annotation on the exact file and line.

**Where and cost**

- **Where:** the GitHub web UI (about 70%) and the workflow YAML (about 30%).
- **Time:** about 14 minutes.
- **Cost:** nothing. Your fork of the sample app is a public repository. Standard GitHub-hosted runners and artifact storage are free for public repositories. If you made your fork private, the runs use your account's included minutes and storage instead. Check the current GitHub billing documentation if that applies to you.

**Before you start**

Continue in your fork from **Lab: Cache dependencies and keep the test report as an artifact**. You need `fast-ci.yml` with the cache step (`id: npm-cache`) and the **Run tests** step that writes `test-report.txt` (`id: tests`).

## Step 1: Write a test summary table

1. Edit `fast-ci.yml`. After **Upload test report**, add this step to the `test` job:

   ```yaml
         - name: Write job summary
           if: always()
           env:
             TEST_OUTCOME: ${{ steps.tests.outcome }}
             CACHE_HIT: ${{ steps.npm-cache.outputs.cache-hit }}
           run: |
             {
               echo "## Test results"
               echo ""
               echo "| Check | Result |"
               echo "| --- | --- |"
               echo "| Node.js | $(node --version) |"
               echo "| Tests | ${TEST_OUTCOME} |"
               echo "| Exact cache hit | ${CACHE_HIT:-false} |"
               echo "| Report artifact | test-report (kept 7 days) |"
               echo ""
               echo "<details><summary>Last 20 lines of the test output</summary>"
               echo ""
               echo '```'
               tail -n 20 test-report.txt || echo "No report file was written."
               echo '```'
               echo ""
               echo "</details>"
             } >> "$GITHUB_STEP_SUMMARY"
   ```

   The `cache-hit` output is `true` only for an exact key match. It is empty on a full miss, which is why the table falls back to `false`.

2. Commit with the message `Add test summary`, directly to `main`.
3. Open the run summary page and scroll below the job graph. Under the **Test** job, you see the **Test results** table and a collapsible section with the last lines of the test output.

## Step 2: Make a lint failure appear as an annotation

1. Edit `fast-ci.yml`. Under `jobs:`, add a lint job with a 2-space indent for `lint:`. You can place it between `version:` and `test:`:

   ```yaml
     lint:
       name: Lint
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v5

         - name: No FIXME comments in JavaScript files
           run: |
             if git grep -n -I 'FIXME' -- '*.js' > fixme.txt; then
               while IFS=: read -r file line text; do
                 echo "::error file=${file},line=${line},title=No FIXME comments::Resolve or remove this FIXME before merging."
               done < fixme.txt
               exit 1
             fi
             echo "No FIXME comments found."
   ```

   `git grep -n` prints `file:line:text` for each match. The loop turns every match into an `::error` workflow command, and GitHub shows each one as an annotation on that file and line. `build` does not need `lint`, so the other jobs keep running.

2. Commit with the message `Add FIXME lint check`, directly to `main`. The **Lint** job should pass and log `No FIXME comments found.` If it flags lines you did not write, those are real `FIXME` comments in the app. The rest of the lab still works, but choose a different marker word in the step if you prefer.
3. Now break it on purpose. Select **Code > Add file > Create new file** and enter:
   - **Name:** `lint-demo.js`
   - **Content:**

   ```js
   // Small file used by the lint lab.
   function add(a, b) {
     // FIXME: handle strings as well as numbers
     return a + b;
   }

   module.exports = { add };
   ```

4. Commit with the message `Add lint demo`, directly to `main`.
5. Open the run. **Lint** fails and the run is red. Near the top of the run summary page, the **Annotations** box shows an error titled **No FIXME comments**. It names `lint-demo.js` and line 3, and the message reads "Resolve or remove this FIXME before merging." Select the file link to see the flagged line.
6. Optional: to see the annotation inline, edit `lint-demo.js` and add a second `// FIXME` line. In the commit dialog, choose **Create a new branch for this commit and start a pull request**, then create the pull request. When the checks finish, open the **Files changed** tab. The annotation appears next to the line. Close the pull request without merging when you are done.
7. Fix the fault. Edit `lint-demo.js` on `main` and change line 3 to `// Adds two numbers.`. Commit with the message `Resolve FIXME`. The next run is green.

## Reference: the finished workflow

If a run fails with a YAML error, compare your file with this one:

```yaml
name: Fast CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  version:
    name: Compute version
    runs-on: ubuntu-latest
    outputs:
      app-version: ${{ steps.compute.outputs.app-version }}
    steps:
      - uses: actions/checkout@v5

      - name: Compute app version
        id: compute
        run: |
          base=$(node -p "require('./package.json').version || '0.0.0'")
          version="${base}+${GITHUB_RUN_NUMBER}.${GITHUB_SHA::7}"
          echo "app-version=${version}" >> "$GITHUB_OUTPUT"
          echo "Computed version: ${version}"

  lint:
    name: Lint
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: No FIXME comments in JavaScript files
        run: |
          if git grep -n -I 'FIXME' -- '*.js' > fixme.txt; then
            while IFS=: read -r file line text; do
              echo "::error file=${file},line=${line},title=No FIXME comments::Resolve or remove this FIXME before merging."
            done < fixme.txt
            exit 1
          fi
          echo "No FIXME comments found."

  test:
    name: Test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: actions/setup-node@v5
        with:
          node-version: 22
          package-manager-cache: false

      - name: Cache npm downloads
        id: npm-cache
        uses: actions/cache@v4
        with:
          path: ~/.npm
          key: lab-npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
          restore-keys: |
            lab-npm-${{ runner.os }}-

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        id: tests
        run: |
          set -o pipefail
          npm test 2>&1 | tee test-report.txt

      - name: Upload test report
        if: always()
        uses: actions/upload-artifact@v5
        with:
          name: test-report
          path: test-report.txt
          retention-days: 7

      - name: Write job summary
        if: always()
        env:
          TEST_OUTCOME: ${{ steps.tests.outcome }}
          CACHE_HIT: ${{ steps.npm-cache.outputs.cache-hit }}
        run: |
          {
            echo "## Test results"
            echo ""
            echo "| Check | Result |"
            echo "| --- | --- |"
            echo "| Node.js | $(node --version) |"
            echo "| Tests | ${TEST_OUTCOME} |"
            echo "| Exact cache hit | ${CACHE_HIT:-false} |"
            echo "| Report artifact | test-report (kept 7 days) |"
            echo ""
            echo "<details><summary>Last 20 lines of the test output</summary>"
            echo ""
            echo '```'
            tail -n 20 test-report.txt || echo "No report file was written."
            echo '```'
            echo ""
            echo "</details>"
          } >> "$GITHUB_STEP_SUMMARY"

  build:
    name: Build
    needs: [version, test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Stamp the version into package.json
        env:
          APP_VERSION: ${{ needs.version.outputs.app-version }}
        run: |
          echo "Building version ${APP_VERSION}"
          npm pkg set version="${APP_VERSION}"
          npm pkg get version
```

**Check your work**

You are done when all of these are true for this section:

- **The warm run is faster** (from the previous lab), and its **Cache npm downloads** step logs `Cache restored from key: lab-npm-Linux-...`.
- **The summary table shows.** A run summary page shows the **Test results** table under the **Test** job.
- **The artifact downloads from the UI.** **test-report** appears under **Artifacts** on the run page.
- **The annotation points to the right line.** The red **Add lint demo** run shows a **No FIXME comments** annotation for `lint-demo.js`, line 3.

The **Build** log also shows the version that the **Compute version** job produced.

**Clean up**

Nothing to clean up. Everything in this section runs free on your public fork:

- The `test-report` artifacts expire on their own after 7 days.
- GitHub evicts unused caches automatically.
- Keep `fast-ci.yml` and `lint-demo.js` in your fork, because later labs build on this workflow.
