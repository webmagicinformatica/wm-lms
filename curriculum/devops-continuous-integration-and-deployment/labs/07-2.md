# Lab: Run the composite action locally, then give it its own repository

**Goal**

You call your `setup-and-test` composite action from a workflow by its local path and see its output in the job summary. Then you move the action into its own public repository, which is where an action has to live before it can be tagged and released.

**Where and cost**

- **Where:** GitHub Codespaces for files and Git commands, and the GitHub web UI for reading runs and creating the repository.
- **Time:** about 14 minutes.
- **Cost:** a free GitHub account is enough. The repositories are public, so workflow runs on GitHub-hosted runners are free. The Codespaces use your free monthly allowance; stop them when you take a break.

**Before you start**

Continue in the sample app's Codespace from **Lab: Write the metadata for a composite action**, with `.github/actions/setup-and-test/action.yml` saved.

## Step 1: Use the action from a local path

1. In the Explorer, create the file `.github/workflows/composite-test.yml` the same way, with **New File...** and the full path.
2. Paste this workflow and save it:

   ```yaml
   name: Composite action test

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
           uses: actions/checkout@v4

         - name: Set up and test
           id: tests
           uses: ./.github/actions/setup-and-test
           with:
             node-version: '22'

         - name: Write the job summary
           env:
             TEST_COUNT: ${{ steps.tests.outputs.test-count }}
           run: |
             {
               echo "## Test results"
               echo ""
               echo "| Item | Value |"
               echo "| --- | --- |"
               echo "| Action | setup-and-test (local path) |"
               echo "| Tests run | $TEST_COUNT |"
             } >> "$GITHUB_STEP_SUMMARY"
   ```

   The checkout step must come first. A local action is read from the checked-out files, so without checkout the runner cannot find `action.yml`. The output reaches the `run:` script through `env:`. Putting it directly inside the script would be a script-injection risk.

3. Commit and push. In the terminal, run:

   ```bash
   git add .github/actions/setup-and-test/action.yml .github/workflows/composite-test.yml
   git commit -m "Add setup-and-test composite action and test workflow"
   git push
   ```

   Expected: the commit line shows `2 files changed`, and the push ends with a line like `main -> main`.

   UI alternative: open the **Source Control** view (the branching icon on the left). Type the message in the box, select **Commit** (choose **Yes** if it asks to stage all changes), then select **Sync Changes**.

4. In your browser, open the fork on github.com and select the **Actions** tab.
5. In the left list, select **Composite action test**, then open the newest run.
6. Select the **test** job. Expand **Set up and test**. You see the four steps from `action.yml` running inside it, with your test output under **Run tests**.
7. Go back to the run's **Summary** page. Under the job graph you see the **Test results** table, and **Tests run** shows a number.

If **Tests run** shows `unknown`, the action ran but did not recognise your test runner's summary line. Open the **Run tests** log, find the line with the total, and adjust the matching `grep` pattern in **Count tests**.

## Step 2: Move the action to its own public repository

The action is pinned and published by its own tags, so it needs its own repository.

1. On github.com, select the **+** menu at the top right, then **New repository**.
2. Fill in the form:
   - **Owner:** your username
   - **Repository name:** `setup-and-test`
   - **Description:** `Composite action: set up Node.js, install, run npm test and report the test count`
   - Visibility: **Public**
   - **Add a README file:** on (other options left as they are)
3. Select **Create repository**.
4. On the new repository, select **Code**, then the **Codespaces** tab, then **Create codespace on main**. A Codespace can push only to the repository it was created from, so you need a second one here.
5. In the new Codespace, create a file named `action.yml` in the repository root, so not inside a folder.
6. Copy the full content of `.github/actions/setup-and-test/action.yml` from the sample app (from the first Codespace, or from the file on github.com) and paste it in.
7. Change the first line so the name is unique. A Marketplace listing needs a name that nobody else uses:

   ```yaml
   name: 'Setup and test <you>'
   ```

   Replace `<you>` with your username, then save.
8. Commit and push:

   ```bash
   git add action.yml
   git commit -m "Add setup-and-test composite action"
   git push
   ```

   Expected: `1 file changed` and a `main -> main` line.

**Check your work**

- The **Composite action test** run of the sample app is green, and its **Summary** page shows the **Test results** table with **Action** set to `setup-and-test (local path)` and a number in **Tests run**.
- The public repository `<you>/setup-and-test` has `action.yml` in its root, with the name `Setup and test <you>`.

**Clean up**

Keep both Codespaces and both repositories: the next lab tags and releases the action, then switches the sample app to it. If you take a break, stop the Codespaces from github.com/codespaces (**...** menu, **Stop codespace**).
