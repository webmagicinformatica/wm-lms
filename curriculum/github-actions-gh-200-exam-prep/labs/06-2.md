# Lab: Break and annotate the composite action

**Goal**

You break the action's metadata on purpose by removing a `shell` key, read the error GitHub reports, and fix it. Then you make the action write an `::error::` annotation when tests fail, and prove it with a failing test.

**Where and cost**

- **Environment:** the same GitHub Codespace and the GitHub web UI. About 12 minutes.
- **Cost:** free within your Actions and Codespaces allowances. Stop the Codespace at the end.

**Before you start**

Continue in your sample app Codespace from **Lab: Build a composite action and call it by local path**. Open a terminal and run `git pull` first.

## Part 1: Break the metadata and read the error

1. Remove the `shell: bash` line from the **Show Node.js version** step. You can delete it in the editor, or run the command below. The setup-node step has no `shell`, so the first match is the one you want.

   ```bash
   sed -i '0,/shell: bash/{/shell: bash/d}' .github/actions/setup-and-test/action.yml
   git commit -am "Break: remove shell from a composite step"
   git push
   ```

2. Open the new run in **Actions** > **Action lab**. The job fails at **Set up and test**, before any of the action's steps run.
3. Read the error in the step log and in the **Annotations** box on the run summary. The error names the `action.yml` file with a line and column, and says that the required property `shell` is missing.
4. Restore the line by reverting your last commit, then push:

   ```bash
   git revert --no-edit HEAD
   git push
   ```

5. Confirm that the next run is green.

## Part 2: Add an error annotation when tests fail

1. Replace the **Run tests** script so that it writes an `::error::` workflow command when tests fail. This command rewrites the whole file with the final version:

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
           failed=$(grep -E '^# fail [0-9]+' "$RUNNER_TEMP/test-output.txt" | awk '{print $3}' || true)
           echo "test-count=${count:-0}" >> "$GITHUB_OUTPUT"
           if [ "$status" -ne 0 ]; then
             echo "::error title=Tests failed::${failed:-Unknown} of ${count:-0} tests failed. Open the Run tests step log for details."
           fi
           exit "$status"
   EOF
   git commit -am "Add an error annotation when tests fail"
   git push
   ```

   The step still exits with the test runner's exit code. A non-zero code is what marks the step, and the job, as failed. The annotation only explains the failure.

2. Make one test fail on purpose and push:

   ```bash
   sed -i 's/1 + 2, 3/1 + 2, 4/' lab-tests/math.test.mjs
   git commit -am "Break one test on purpose"
   git push
   ```

3. Open the run. The job fails, and the **Annotations** box on the run summary shows **Tests failed** with the message `1 of 3 tests failed`.
4. Undo the broken test:

   ```bash
   git revert --no-edit HEAD
   git push
   ```

   The next run is green, and the summary shows 3 tests again.

5. Stop this Codespace so that you use only one at a time. Go to github.com/codespaces, open the **...** menu next to the Codespace and select **Stop codespace**. You finish the rest of the work on the sample app in the web UI.

**Check your work**

- One **Action lab** run failed at **Set up and test** with an error that names `action.yml` and the missing `shell` property.
- One run failed with a **Tests failed** annotation saying `1 of 3 tests failed`.
- The latest run is green and the summary shows 3 tests.

**Clean up**

You stopped the Codespace in step 5. Keep `action.yml` and `action-lab.yml`: the next lab publishes the action and switches the workflow to the published version.
