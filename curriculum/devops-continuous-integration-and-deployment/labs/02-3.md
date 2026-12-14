# Lab: Cancel a running CI when a new push arrives

**Goal**

When two pushes arrive close together, the first CI run is wasted work. You add a `concurrency` group with `cancel-in-progress` to the CI workflow, then use a temporary slow step to watch GitHub cancel the older run when a newer one starts.

**Where and cost**

- **Where:** the GitHub web UI, editing YAML in GitHub's built-in editor.
- **Time:** about 10 minutes.
- **Cost:** free on a public fork. A private copy uses a few of your account's included minutes.

**Before you start**

Continue in your `octo-app` fork from **Lab: A manual smoke test with typed inputs and a nightly schedule**. You need `node.js.yml` with the path filter and the file `lab-notes.txt` from **Lab: Skip CI for documentation-only changes**.

A **concurrency group** is a name GitHub uses to make sure only one run with that name is active at a time.

## Step 1: Cancel a running CI when a new push arrives

To see a cancellation, you need a run that is still going when the next push arrives. The sample app's tests finish quickly, so you add a temporary slow step first.

1. Open `.github/workflows/node.js.yml` and select the pencil icon.
2. Directly **after** the whole `on:` block and **before** `jobs:`, add these lines with no indentation:

   ```yaml
   concurrency:
     group: ${{ github.workflow }}-${{ github.ref }}
     cancel-in-progress: true
   ```

   The group name combines the workflow name and the branch, so on `main` it is `Node.js CI-refs/heads/main`. When a new run starts in the same group, `cancel-in-progress: true` cancels the older run.

3. In the same file, find the `steps:` list of the job. Directly under `steps:`, add this step as the first item. Line up the `-` with the other steps in your file:

   ```yaml
       - name: Slow step (lab only, remove later)
         run: sleep 90
   ```

4. Commit with the message `Add concurrency and a temporary slow step`, directly to `main`.
5. Open the **Actions** tab and wait until the new run is in progress (yellow) and inside the slow step.
6. Within 90 seconds, open `lab-notes.txt` in the **Code** tab, select the pencil icon, change the text to `Trigger test 2`, and commit it with the message `Second push to cancel the first`. Don't edit the README for this step, because the path filter ignores README changes.
7. Return to the **Actions** tab. The run `Add concurrency and a temporary slow step` now shows a grey cancelled icon. Open it. The summary shows an annotation that says the run was cancelled because a newer run in the same concurrency group started. The run `Second push to cancel the first` keeps going.
8. Remove the slow step. Open `node.js.yml`, delete the two `Slow step` lines, and commit with the message `Remove lab slow step`. Keep the `concurrency` block.

If the first run finished before your second commit, repeat steps 5 to 7 more quickly, or change `sleep 90` to `sleep 180` while you test.

**Check your work**

Open the **Actions** tab with **All workflows** selected and confirm all three items from this section's labs:

1. **Skipped README push:** the commit `Docs: README only` is in the commit history, but no Node.js CI run exists for it. The commit `Add lab notes` does have a run.
2. **Cancelled run:** Node.js CI shows `Add concurrency and a temporary slow step` with the grey cancelled icon, and a later run that finished.
3. **Manual run named from its inputs:** Manual smoke test lists runs titled `Smoke test on staging, verbose false` and `Smoke test on production, verbose true`.

Also check the final `on:` and `concurrency:` blocks in `node.js.yml`, and confirm that the slow step is gone.

**Clean up**

None. Later labs build on these workflow files, so keep them.
