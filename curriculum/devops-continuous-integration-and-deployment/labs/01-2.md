# Lab: Break a test, fix it and add a status badge

**Goal**

You will break a test on purpose, read the failure in the run log, fix it and watch the run turn green. Then you'll show the build status on the README with a badge, so anyone can see the state of `main` at a glance.

**Where and cost**

- **Environment:** the GitHub web UI. An optional GitHub CLI check appears at the end.
- **Time:** about 13 minutes.
- **Cost:** free. Standard GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your `octo-app` fork from **Lab: Fork the sample app and add the Node.js starter workflow**. The **Node.js CI** workflow must be on `main` with one green run.

## Step 1: Break a test and read the failure

1. Open the **Code** tab and go to the folder that holds the tests, such as `test/` or `__tests__/`. Open one test file.
2. Select the pencil icon (**Edit this file**).
3. Find a line that compares a result with an expected value, and change only the expected value. For example:
   - Jest style: change `expect(res.statusCode).toBe(200);` to `expect(res.statusCode).toBe(201);`
   - Node's built-in test runner: change `assert.strictEqual(res.status, 200);` to `assert.strictEqual(res.status, 201);`

   Write down the original line, because you'll need it in Step 2.
4. Select **Commit changes...**, set **Commit message:** `Break a test on purpose`, choose **Commit directly to the `main` branch**, and select **Commit changes**.
5. Go to **Actions > Node.js CI** and open the run named **Break a test on purpose**.
6. Watch it fail. The run gets a red X. The **Summary** page shows annotations that point to the failing step.
7. Open a failed job and expand **Run npm test**. Read the output from the top down. Find:
   - the name of the failing test,
   - the expected value (201) and the received value (200),
   - the file and line number of the assertion,
   - the line `Process completed with exit code 1.` A non-zero exit code is what marks the step as failed.

Some matrix jobs may show as **cancelled** instead of failed. That is expected. By default, a failure in one matrix job cancels the others.

## Step 2: Fix it and see the run turn green

1. Go back to the test file on the **Code** tab and select **Edit this file**.
2. Put the original expected value back.
3. Commit with **Commit message:** `Fix the test` directly to `main`.
4. In **Actions > Node.js CI**, open the run named **Fix the test** and wait until every job has a green check.

## Step 3: Add the status badge to the README

1. Go to **Actions** and select **Node.js CI** in the left sidebar.
2. Select the **...** menu at the top right of the run list, then **Create status badge**.
3. In the dialog, set **Branch:** `main`. Leave **Event** at its default.
4. Select **Copy status badge Markdown**. The copied text looks like this:

   ```markdown
   [![Node.js CI](https://github.com/<your-username>/octo-app/actions/workflows/node.js.yml/badge.svg?branch=main)](https://github.com/<your-username>/octo-app/actions/workflows/node.js.yml)
   ```

5. On the **Code** tab, open `README.md` and select **Edit this file**. Paste the badge on the first line, followed by a blank line.
6. Commit with **Commit message:** `Add CI status badge` directly to `main`.
7. Open the **Code** tab. The README now shows a **Node.js CI | passing** badge.

This commit also starts a run, because the workflow runs on every push to `main`, even when only the README changes. You'll learn how to skip runs like this when we look at path filters.

## Optional: the same checks with the GitHub CLI

If you have the GitHub CLI (`gh`) installed and signed in with `gh auth login`, you can read the same run history from a terminal:

```bash
gh run list --repo <your-username>/octo-app --workflow node.js.yml --limit 5
```

You should see your runs, newest first, with `completed` and either `success` or `failure` for each one.

```bash
gh run view <run-id> --repo <your-username>/octo-app --log-failed
```

Replace `<run-id>` with the ID of the **Break a test on purpose** run from the list. The command prints only the log lines of the failed steps, including the failing assertion.

**Check your work**

You are done when both of these are true:

- The README on your fork's **Code** tab shows the **Node.js CI** badge with the status **passing**.
- The run history in **Actions > Node.js CI** shows at least one red run (**Break a test on purpose**) and one green run (**Fix the test**, and the later badge run).

**Clean up**

Nothing to clean up. The free tier covers everything you created. Keep your fork, because later labs build on this workflow.
