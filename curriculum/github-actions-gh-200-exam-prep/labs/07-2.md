# Lab: Prove the runner group's access rule

**Goal**

You run a job with `runs-on: [self-hosted, lab]` from the allowed repository and see it land on your runner. The same job from a repository outside the group stays queued. Then you read the runner's `_diag` log for the job it ran, and remove everything.

**Where and cost**

- **Environment:** the GitHub web UI, plus the Codespace that hosts your runner.
- **Time:** about 15 minutes.
- **Cost:** free. Jobs on a self-hosted runner use no Actions minutes; the Codespace uses your free Codespaces hours.

**Before you start**

Continue from **Lab: Register a self-hosted runner in a runner group**. In the Codespace, the runner terminal shows `Listening for Jobs`. If it doesn't, run `cd ~/actions-runner && ./run.sh`. Replace `my-org` with your organization name everywhere.

## Run a job from the allowed repository

1. Open `runner-lab-allowed` and select **Add file > Create new file**.
2. In the name field, type `.github/workflows/runner-lab.yml`. Paste this workflow:

    ```yaml
    name: Runner group lab

    on:
      push:
        branches: [main]
      workflow_dispatch:

    jobs:
      hello:
        runs-on: [self-hosted, lab]
        steps:
          - name: Show where this job ran
            run: |
              echo "Runner name: $RUNNER_NAME"
              echo "Runner OS: $RUNNER_OS"
              echo "Workspace: $GITHUB_WORKSPACE"
              uname -sm
    ```

    `runs-on: [self-hosted, lab]` means the runner must have **both** labels. Only your Codespace runner matches.
3. Select **Commit changes...**. Keep **Commit directly to the `main` branch** selected, then select **Commit changes**. The commit is a push to `main`, so it starts the workflow.
4. Watch the Codespace terminal. Within a few seconds you should see two lines:
    - `Running job: hello`
    - `Job hello completed with result: Succeeded`
5. In `runner-lab-allowed`, open the **Actions** tab and select the **Runner group lab** run, then the **hello** job.
    - Expand **Set up job**. Near the top, the log shows **Runner name: 'codespace-runner'** and **Runner group name: 'lab-group'**.
    - Expand **Show where this job ran**. You see `Runner name: codespace-runner`, `Runner OS: Linux` and the workspace path under your `actions-runner/_work` folder.

## Try the same job from a repository outside the group

6. Open `runner-lab-other`. Create the same file, `.github/workflows/runner-lab.yml`, with exactly the same YAML from step 2. Commit it to `main` in the same way.
7. Open the **Actions** tab of `runner-lab-other` and select the new run, then the **hello** job.
    - The job stays **Queued**, with the message **Waiting for a runner to pick up this job...**
    - The Codespace terminal shows nothing new.

    The runner is online and has the right labels. But `runner-lab-other` is not in the repository access list of `lab-group`, so GitHub never offers the job to it. This is the same symptom you studied as "jobs stuck in the queue".
8. Leave this run queued for now. You cancel it during clean-up.

**Optional CLI fallback.** Use any terminal where the GitHub CLI is signed in as you. Run `gh auth status` to check, and replace `my-org` with your organization. These commands start and list the runs:

```bash
gh workflow run runner-lab.yml --repo my-org/runner-lab-allowed
gh workflow run runner-lab.yml --repo my-org/runner-lab-other
gh run list --repo my-org/runner-lab-other --workflow runner-lab.yml
```

`gh run list` shows the run in `runner-lab-other` with the status `queued`. The run in `runner-lab-allowed` completes on your runner.

## Read the runner's `_diag` log

9. In the Codespace, open a **second** terminal with the **+** button in the terminal panel. The first terminal keeps the runner running. In the new terminal, go to the runner folder and list its diagnostic logs, newest first:

    ```bash
    cd ~/actions-runner
    ls -lt _diag
    ```

    You see two kinds of file:
    - `Runner_<date-time>-utc.log` files from the runner listener, the process that talks to GitHub and waits for jobs.
    - At least one `Worker_<date-time>-utc.log` file. The runner starts a new worker process for each job it runs.
10. Find the lines in the listener log that mention jobs:

    ```bash
    grep -i "job" _diag/Runner_*.log | tail -n 20
    ```

    You should see entries about a job request being received and dispatched, and later completed. These entries match the time of the run in `runner-lab-allowed`. There is nothing for the job in `runner-lab-other`, because that job was never offered to this runner.
11. Open the worker log for the job:

    ```bash
    less "$(ls -t _diag/Worker_*.log | head -n 1)"
    ```

    Inside `less`, type `/hello` and press Enter to search for the job name. Press `n` for the next match and `q` to quit. The worker log records the job being set up, each step running and the final result.

    When a runner never picks up jobs, or a job fails before its first step, this folder is the first place to look.

**Check your work**

You are done when both of these are true:

- **One run log shows your runner's name.** The **Set up job** log of the run in `runner-lab-allowed` shows `codespace-runner` and the group `lab-group`.
- **The job from the other repository stays queued until cancelled.** The run in `runner-lab-other` waits with **Waiting for a runner to pick up this job...** while your runner is online and idle.

You should also have found the job in the runner's `_diag` logs.

**Clean up**

12. **Cancel the queued run.**
    - Open `runner-lab-other`, then **Actions**, then the queued **Runner group lab** run, and select **Cancel workflow**.
    - The run changes to **Cancelled**.
    - CLI alternative: `gh run cancel <run-id> --repo my-org/runner-lab-other`, using the run id from `gh run list`.
13. **Stop the runner.** In the Codespace terminal where `./run.sh` is running, press `Ctrl+C`. The runner exits.
14. **Remove the runner from Settings.**
    - In the organization settings, open **Actions > Runners** and select `codespace-runner`, then **Remove**.
    - The dialog shows a removal command with a short-lived token. Run that command in the Codespace from `~/actions-runner`. It starts with `./config.sh remove --token`.
    - If the Codespace is already stopped, select **Force remove this runner** instead.
    - Reload the **Runners** page and check that the runner is gone.
15. **Stop the Codespace.**
    - Go to `https://github.com/codespaces`. Select the **...** menu next to the Codespace, then **Stop codespace**.
    - A stopped Codespace still uses storage. If you do not need it again, choose **Delete** from the same menu.
16. **Optional.** To leave the organization as it was:
    - Delete `lab-group` from **Actions > Runner groups**. Or, if you used the fallback, set the Default group's **Repository access** back to **All repositories**.
    - Delete the two lab repositories from each repository's **Settings > General > Danger Zone > Delete this repository**.
