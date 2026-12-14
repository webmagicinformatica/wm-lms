# Lab: Skip CI for documentation-only changes

**Goal**

A real team does not want CI to run on every README typo. In this lab you add a `paths-ignore` filter to the `push` and `pull_request` triggers of your CI workflow, then prove with two commits that a Markdown-only change starts no run while a code change still does.

**Where and cost**

- **Where:** the GitHub web UI, editing YAML in GitHub's built-in editor.
- **Time:** about 10 minutes.
- **Cost:** free. Your fork of the sample app is a public repository, and Actions minutes on standard GitHub-hosted runners are free for public repositories. If you made your copy private, the runs use the included minutes of your free account. This lab uses only a few minutes, but you can check your usage under your profile picture > **Settings** > **Billing and licensing**.

**Before you start**

- Finish the section 1 labs ("Lab: Fork the sample app and add the Node.js starter workflow" and "Lab: Break a test, fix it and add a status badge"). You need your fork of the sample app with Actions enabled and the Node.js CI workflow committed to `main`. That workflow file is usually `.github/workflows/node.js.yml`, and its `name:` is usually `Node.js CI`. If yours has a different file name or name, use yours wherever this lab says `node.js.yml` or "Node.js CI".
- Sign in to GitHub in your browser and open your fork.

A **path filter** tells a trigger to look at which files a push changed before it starts a workflow.

## Step 1: Skip CI for documentation-only changes

1. In your fork, open the **Code** tab and go to `.github/workflows/node.js.yml`.
2. Select the pencil icon (**Edit this file**) at the top right of the file view.
3. Find the `on:` block near the top. It looks similar to this:

   ```yaml
   on:
     push:
       branches: [ "main" ]
     pull_request:
       branches: [ "main" ]
   ```

4. Replace it with the block below. Keep the same indentation, and leave everything from `jobs:` down unchanged.

   ```yaml
   on:
     push:
       branches: [ "main" ]
       paths-ignore:
         - '**.md'
         - 'docs/**'
     pull_request:
       branches: [ "main" ]
       paths-ignore:
         - '**.md'
         - 'docs/**'
   ```

   `'**.md'` matches any Markdown file in any folder, including `README.md`. `'docs/**'` matches everything under a `docs` folder, if your repository has one.

5. Select **Commit changes...**. In the dialog:
   - Commit message: `Skip CI for docs-only changes`
   - Choose **Commit directly to the `main` branch**.
   - Select **Commit changes**.
6. Open the **Actions** tab. A new Node.js CI run starts for this commit, because you changed a workflow file and that is not ignored. Wait for it to finish (green).

## Step 2: Prove the filter works with two commits

**Commit A: README only (should not run CI)**

1. Open the **Code** tab, select `README.md`, then the pencil icon.
2. Add a line at the end, for example: `Docs-only change for the triggers lab.`
3. Select **Commit changes...**, set the message to `Docs: README only`, commit directly to `main`, and select **Commit changes**.
4. Open the **Actions** tab. No new run appears for `Docs: README only`. A path filter does not create a "skipped" run. It creates no run at all, so the evidence is that the commit is missing from the run list.

**Commit B: a non-documentation file (should run CI)**

5. Open the **Code** tab and select **Add file** > **Create new file**.
6. In "Name your file...", type: `lab-notes.txt`
7. In the editor, type: `Trigger test 1`
8. Select **Commit changes...**, set the message to `Add lab notes`, commit directly to `main`, and select **Commit changes**.
9. Open the **Actions** tab. A new Node.js CI run titled `Add lab notes` appears.

To compare, open **Code** > the commit count link (for example "12 Commits") to see the commit history. Both commits are listed there, but only `Add lab notes` has a CI run.

> If a single push changes both an ignored file and a non-ignored file, the workflow still runs. `paths-ignore` skips a run only when *every* changed file matches the ignore list.

**Check your work**

- **Skipped README push:** the commit `Docs: README only` is in the commit history, but no Node.js CI run exists for it.
- **Code change runs CI:** the commit `Add lab notes` has a Node.js CI run.
- The `on:` block in `node.js.yml` has `paths-ignore` under both `push` and `pull_request`.

**Clean up**

None. Keep the workflow and `lab-notes.txt`: the next labs in this section use them.
