# Lab: A manual smoke test with typed inputs and a nightly schedule

**Goal**

You add a second workflow, "Manual smoke test". It has a **Run workflow** button with a `choice` input and a `boolean` input, a nightly `schedule`, and a `run-name` that shows the chosen inputs in the run list. Then you run it from the UI with each input.

**Where and cost**

- **Where:** the GitHub web UI, editing YAML in GitHub's built-in editor. An optional `gh` CLI fallback is given at the end.
- **Time:** about 13 minutes.
- **Cost:** free on a public fork. A private copy uses a few of your account's included minutes.

**Before you start**

- Continue in your `octo-app` fork from **Lab: Skip CI for documentation-only changes**.
- Optional, for the CLI fallback only: the GitHub CLI (`gh`), signed in with `gh auth login`. A Codespace already has it.

## Step 1: A manual "Manual smoke test" workflow with typed inputs

1. Open the **Actions** tab and select **New workflow**.
2. On the "Choose a workflow" page, select the link **set up a workflow yourself**.
3. In the file name box above the editor, replace `main.yml` with `smoke-test.yml`. The path should read `.github/workflows/smoke-test.yml`.
4. Delete any text in the editor and paste this complete file:

   ```yaml
   name: Manual smoke test

   run-name: Smoke test on ${{ inputs.environment || 'staging' }}, verbose ${{ inputs.verbose || false }}

   on:
     workflow_dispatch:
       inputs:
         environment:
           description: 'Which environment to check'
           type: choice
           required: true
           default: staging
           options:
             - staging
             - production
         verbose:
           description: 'Print extra tool versions'
           type: boolean
           required: false
           default: false

   permissions:
     contents: read

   jobs:
     smoke:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4

         - uses: actions/setup-node@v4
           with:
             node-version: 22.x

         - name: Show what this run will check
           env:
             TARGET_ENV: ${{ inputs.environment || 'staging' }}
             VERBOSE: ${{ inputs.verbose || false }}
           run: |
             echo "Target environment: $TARGET_ENV"
             echo "Verbose: $VERBOSE"
             if [ "$VERBOSE" = "true" ]; then
               node --version
               npm --version
             fi

         - run: npm ci
         - run: npm test
   ```

   What each part does:
   - `workflow_dispatch` adds a **Run workflow** button to the Actions tab.
   - The `choice` input becomes a drop-down list with two options. The `boolean` input becomes a checkbox.
   - `run-name` sets the title of each run in the run list from the inputs, instead of using the commit message.
   - The inputs reach the shell through `env:`, never by putting `${{ }}` straight into the script. This is the safe habit from the lesson on script injection.
   - The `permissions` block gives the job's token read access to the code and nothing more.
   - The `|| 'staging'` and `|| false` fallbacks matter in Step 2.

   If your Node.js CI file already uses newer major versions of `actions/checkout` or `actions/setup-node`, you can use those versions here too.

5. Select **Commit changes...**, set the message to `Add manual smoke test`, commit directly to `main`, and select **Commit changes**.
6. Open the **Actions** tab. "Manual smoke test" now appears in the left sidebar. It does not run on this push, because its only trigger so far is `workflow_dispatch`.

> The **Run workflow** button appears only when the workflow file is on the default branch. Here, the default branch is `main`.

## Step 2: Add a nightly schedule

1. Open the **Code** tab, go to `.github/workflows/smoke-test.yml`, and select the pencil icon.
2. Change the `on:` block so that it has a `schedule` entry next to `workflow_dispatch`. The complete `on:` block should be:

   ```yaml
   on:
     workflow_dispatch:
       inputs:
         environment:
           description: 'Which environment to check'
           type: choice
           required: true
           default: staging
           options:
             - staging
             - production
         verbose:
           description: 'Print extra tool versions'
           type: boolean
           required: false
           default: false
     schedule:
       - cron: '30 2 * * *'
   ```

   Read the cron expression as minute `30`, hour `2`, every day, every month, every weekday. The time is always **UTC**, so this run starts at 02:30 UTC (08:00 in India). The minute is set to 30 on purpose. Scheduled runs can be delayed at busy times, and the start of each hour is the busiest.

3. Select **Commit changes...**, set the message to `Run smoke test nightly`, commit directly to `main`, and select **Commit changes**.

A scheduled run has no inputs, so `inputs.environment` and `inputs.verbose` are empty. The fallbacks you already wrote take over: scheduled runs check `staging` with verbose off, and they are titled `Smoke test on staging, verbose false`. Scheduled workflows run only from the default branch. In a repository with no activity for 60 days, GitHub disables them automatically.

You don't need to wait for the nightly run to finish this lab. If you want to see it, look in the Actions tab the next day.

## Step 3: Run the manual workflow with each input

1. Open the **Actions** tab and select **Manual smoke test** in the left sidebar.
2. Above the run list, on the right, select **Run workflow**. In the panel:
   - Use workflow from: **Branch: main**
   - Which environment to check: `staging`
   - Print extra tool versions: leave unchecked
   - Select the green **Run workflow** button.
3. Refresh the page if needed. A run titled `Smoke test on staging, verbose false` appears.
4. Select **Run workflow** again, this time with:
   - Which environment to check: `production`
   - Print extra tool versions: checked
   - Select **Run workflow**.
5. A run titled `Smoke test on production, verbose true` appears. Open it, select the `smoke` job, and expand **Show what this run will check**. The log prints `Target environment: production`, `Verbose: true`, and then the Node.js and npm version numbers.

**CLI fallback (optional).** Run these from a clone or Codespace of your fork, or add `--repo OWNER/REPO` with your own user name and fork name:

```bash
gh workflow run "Manual smoke test" -f environment=production -f verbose=true
gh run list --workflow smoke-test.yml --limit 5 --json displayTitle,event,conclusion
```

The first command prints a short confirmation that the workflow was dispatched. The second prints a JSON list of recent runs. Each run's `displayTitle` is its `run-name`, for example `Smoke test on production, verbose true`, and its `event` is `workflow_dispatch`.

---

**Check your work**

- **Manual run named from its inputs:** **Actions > Manual smoke test** lists runs titled `Smoke test on staging, verbose false` and `Smoke test on production, verbose true`, both triggered by `workflow_dispatch`.
- The `on:` block of `smoke-test.yml` has both `workflow_dispatch` (with two inputs) and `schedule` with `cron: '30 2 * * *'`.

**Clean up**

None. Keep both workflow files: the next lab changes the CI workflow, and later labs build on them.

Optional: the smoke test now runs every night. If you don't want that, open **Actions** > **Manual smoke test**, select the **...** menu at the top right, and choose **Disable workflow**. You can enable it again from the same menu.
