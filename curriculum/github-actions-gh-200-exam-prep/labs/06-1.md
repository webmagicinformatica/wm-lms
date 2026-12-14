# Lab: Build a composite action and call it by local path

**Goal**

You build a composite action called `setup-and-test`. It installs Node.js, runs a small test suite and reports how many tests ran through an output. You call it from your practice repo by its folder path and show the count in the job summary.

**Where and cost**

- **Environment:** a GitHub Codespace and the GitHub web UI. About 15 minutes.
- **Cost:** nothing on a free GitHub account if you stay inside the free allowances.
  - Actions minutes on standard GitHub-hosted runners are free for public repositories. If your fork is private, runs use your free monthly minutes.
  - Codespaces use your free monthly core hours. Choose a 2-core machine, and stop each Codespace as soon as you finish with it.
  - Check that your Codespaces spending limit is still $0 in your account's billing settings. If you are not sure how the free quota works, check the current Codespaces billing documentation.

**Before you start**

- You have a fork of the course sample Node.js API in your personal account, with Actions enabled. The "Set up your practice environment" lesson covers this.
- You know how to commit and push with `git`.
- Throughout this section's labs, replace `YOUR-USERNAME` with your GitHub username.
- These labs add one new workflow file, `action-lab.yml`, so they do not change the sample app's existing CI.

## Part 1: Create the composite action

1. Open your fork of the sample app on github.com.
2. Select the green **Code** button > **Codespaces** tab > **Create codespace on main**. Wait until the browser editor loads.
3. Open a terminal: menu (the three lines, top left) > **Terminal** > **New Terminal**.
4. Create the folders and a small test file. The action uses Node's built-in test runner, so it does not depend on which test framework the sample app already uses.

   ```bash
   mkdir -p .github/actions/setup-and-test lab-tests
   cat > lab-tests/math.test.mjs <<'EOF'
   import test from 'node:test';
   import assert from 'node:assert/strict';

   test('adds two numbers', () => {
     assert.equal(1 + 2, 3);
   });

   test('joins two strings', () => {
     assert.equal('octo' + '-app', 'octo-app');
   });

   test('reads an array length', () => {
     assert.equal([1, 2, 3].length, 3);
   });
   EOF
   ```

5. Run the tests once in the terminal:

   ```bash
   node --test --test-reporter=tap lab-tests/*.test.mjs
   ```

   You should see three `ok` lines and a summary near the end that includes `# tests 3`, `# pass 3` and `# fail 0`. The action reads the `# tests` line to find the count.

6. Create the action's metadata file:

   ```bash
   cat > .github/actions/setup-and-test/action.yml <<'EOF'
   name: 'Setup and test'
   description: 'Set up Node.js, run tests with the Node.js test runner and report how many ran'
   inputs:
     node-version:
       description: 'Node.js version to install'
       required: false
       default: '22'
     test-files:
       description: 'Test files to run, as a path or a glob'
       required: false
       default: 'lab-tests/*.test.mjs'
   outputs:
     test-count:
       description: 'Number of tests that ran'
       value: ${{ steps.run-tests.outputs.test-count }}
   runs:
     using: 'composite'
     steps:
       - name: Set up Node.js
         uses: actions/setup-node@v5
         with:
           node-version: ${{ inputs.node-version }}

       - name: Show Node.js version
         shell: bash
         run: node --version

       - name: Run tests
         id: run-tests
         shell: bash
         env:
           TEST_FILES: ${{ inputs.test-files }}
         run: |
           status=0
           node --test --test-reporter=tap $TEST_FILES > "$RUNNER_TEMP/test-output.txt" 2>&1 || status=$?
           cat "$RUNNER_TEMP/test-output.txt"
           count=$(grep -E '^# tests [0-9]+' "$RUNNER_TEMP/test-output.txt" | awk '{print $3}' || true)
           echo "test-count=${count:-0}" >> "$GITHUB_OUTPUT"
           exit "$status"
   EOF
   ```

   Note these points in the file:
   - `runs.using: 'composite'` makes this a composite action.
   - Every `run:` step sets `shell`. Composite steps do not inherit a default shell from the workflow.
   - A composite output needs a `value:` that points at a step output inside the action, here `steps.run-tests.outputs.test-count`.
   - The input is passed to the script through `env:` and not written straight into `run:`. This is the same safe pattern you use for untrusted input.
   - If a newer major version of `actions/setup-node` is listed on its Marketplace page, you can use it instead of `v5`.

## Part 2: Use the action by local path

1. Create a workflow that calls the action by its folder path:

   ```bash
   cat > .github/workflows/action-lab.yml <<'EOF'
   name: Action lab

   on:
     push:
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - name: Check out the code
           uses: actions/checkout@v5

         - name: Set up and test
           id: tests
           uses: ./.github/actions/setup-and-test
           with:
             node-version: '22'

         - name: Write the job summary
           shell: bash
           env:
             TEST_COUNT: ${{ steps.tests.outputs.test-count }}
           run: |
             echo "## Test results" >> "$GITHUB_STEP_SUMMARY"
             echo "Tests run by setup-and-test: $TEST_COUNT" >> "$GITHUB_STEP_SUMMARY"
   EOF
   ```

   The checkout step must come first. A local action is read from the workspace, so without the checkout the runner cannot find `action.yml`.

2. Commit and push:

   ```bash
   git add .github/actions/setup-and-test/action.yml .github/workflows/action-lab.yml lab-tests/math.test.mjs
   git commit -m "Add setup-and-test composite action and lab workflow"
   git push
   ```

   If the push is refused with a message about workflow scope or permission, use the web UI instead. Open your fork > **Add file** > **Create new file**, enter the name `.github/workflows/action-lab.yml`, paste the YAML and select **Commit changes**. Then run `git pull` in the Codespace.

3. In the browser tab for your fork, open the **Actions** tab. Select **Action lab** in the left list, then the newest run, then the **test** job.
4. Expand **Set up and test**. You should see the steps inside the action, the Node.js version and the TAP output with `# tests 3`.
5. Go back to the run's summary page. Under **Test results** you should see `Tests run by setup-and-test: 3`.

**Check your work**

- The **Set up and test** step of the newest **Action lab** run shows the action's inner steps and `# tests 3`.
- The run summary shows **Test results** with `Tests run by setup-and-test: 3`.

**Clean up**

Keep the Codespace, the action and `action-lab.yml`: the next lab changes the action in the same Codespace. If you are taking a break, stop the Codespace (github.com/codespaces > **...** > **Stop codespace**). It keeps your files and resumes later.
