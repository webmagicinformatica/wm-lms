# Lab: A manual run with inputs and a nightly schedule

**Goal**

You add a `workflow_dispatch` trigger with a `choice` input and a `boolean` input, and use them in a custom `run-name`. Then you add a nightly `schedule` and work out when it will next run.

**Where and cost**

- **Where:** the GitHub web UI, in your fork of the course sample app. One optional fallback uses the `gh` CLI.
- **Time:** about 10 minutes.
- **Cost:** free on a public fork. A private fork uses a minute or two of your included free minutes.

**Before you start**

Continue in your fork from **Lab: Path filters and tag-only runs**. Create and edit workflow files in the web UI the same way, committing directly to `main`.

## Part 1: A manual run with typed inputs and a custom `run-name`

1. Create `.github/workflows/lab-manual.yml` with the commit message `Lab: add manual workflow`.

   ```yaml
   name: Lab manual run
   run-name: Manual ${{ inputs.target }} run (dry run ${{ inputs.dry_run }}) by @${{ github.actor }}

   on:
     workflow_dispatch:
       inputs:
         target:
           description: Target to report on
           type: choice
           required: true
           default: staging
           options:
             - staging
             - production
         dry_run:
           description: Dry run only
           type: boolean
           default: true

   permissions:
     contents: read

   jobs:
     report:
       runs-on: ubuntu-latest
       steps:
         - name: Show the inputs
           env:
             TARGET: ${{ inputs.target }}
             DRY_RUN: ${{ inputs.dry_run }}
           run: echo "Target is $TARGET and dry run is $DRY_RUN"
   ```

2. Open **Actions** and click **Lab manual run** in the left sidebar. A banner says the workflow has a `workflow_dispatch` event trigger. The **Run workflow** button appears only because the file is on the default branch.
3. Click **Run workflow**. In the form, set:
   - **Use workflow from:** Branch: `main`
   - **Target to report on:** `production`
   - **Dry run only:** clear the checkbox
4. Click the green **Run workflow** button. Refresh the page if the run doesn't appear within a few seconds.
5. Read the run's name in the list. It looks like `Manual production run (dry run false) by @your-username`, not the workflow name. Open the **report** job. The log prints `Target is production and dry run is false`.

**Fallback (gh CLI):** from a terminal where `gh` is signed in with your account:

```bash
gh workflow run "Lab manual run" -f target=production -f dry_run=false
```

`gh` confirms that it created a `workflow_dispatch` event for the workflow, and a new run appears in the list.

## Part 2: A nightly `schedule`

1. Create `.github/workflows/lab-nightly.yml` with the commit message `Lab: add nightly workflow`.

   ```yaml
   name: Lab nightly

   on:
     schedule:
       - cron: '17 1 * * *'

   permissions:
     contents: read

   jobs:
     nightly:
       runs-on: ubuntu-latest
       steps:
         - name: Nightly check
           run: echo "Nightly run for $GITHUB_REF at commit $GITHUB_SHA"
   ```

   The cron fields are minute, hour, day of month, month and day of week. `17 1 * * *` means 01:17 every day. The minute 17 is chosen on purpose: the start of each hour is a busy time for scheduled runs.

2. Work out when it will next run. Cron schedules in GitHub Actions always use **UTC**.
   - 01:17 UTC is 06:47 in India (UTC+5:30).
   - Convert it to your own time zone and write it down. If 01:17 UTC has already passed today, the next run is tomorrow.
3. Open **Actions > Lab nightly**. The list says there are no runs yet. The page does not show a next-run time, which is why you worked it out yourself. Scheduled runs use the latest commit on the default branch. They can start later than the cron time when GitHub is busy.
4. Remember that in a public repository, GitHub automatically disables scheduled workflows after 60 days with no repository activity. You disable this one yourself during clean-up.

**Check your work**

- The **Actions** run list shows a run named `Manual production run (dry run false) by @your-username`, and its log prints `Target is production and dry run is false`.
- You have written down the next run time of **Lab nightly** in UTC and in your local time.

**Clean up**

1. **Disable the scheduled workflow.** Open **Actions > Lab nightly**. Click the **...** menu at the top right of the run list, choose **Disable workflow**, and confirm. The sidebar now marks Lab nightly as disabled.

   Fallback:

   ```bash
   gh workflow disable "Lab nightly"
   ```

   `gh` prints a line confirming the workflow was disabled.

2. Keep `lab-manual.yml` and the Lab CI workflow from the previous lab. The manual workflow runs only when you start it, and the next lab builds on Lab CI.
