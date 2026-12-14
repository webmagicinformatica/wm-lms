# Lab: Register a self-hosted runner and run a job on it

**Goal**

You will register a self-hosted runner inside a Codespace, label it `lab`, run one job on it, and then remove it. You will see in the run log exactly which runner picked up the job.

**Where and cost**

- **Environment:** the GitHub web UI (about 55% of the work) and a terminal in a GitHub Codespace (about 45%).
- **Time:** about 18 minutes.
- **Cost:** nothing on a free account. The job runs on your own runner, so it uses no Actions minutes. The Codespace uses your free monthly Codespaces hours and storage. Stop it when you finish, as the clean-up describes.

**Before you start**

Continue in your fork from **Lab: Fail one matrix job and re-run only that job**. The fork should be **public**.

Self-hosted runners and public repositories need care. A self-hosted runner on a public repository could run code from someone else's pull request on your machine. In this lab you limit that risk in three ways:
- the self-hosted job runs only when you start it by hand;
- the runner lives in a throwaway Codespace;
- you remove the runner as soon as you have seen it work.

Don't leave a self-hosted runner attached to a public repository.

## Step 1: Add a self-hosted runner in a Codespace

1. Start a Codespace:
   - On your fork's **Code** tab, click the green **Code** button.
   - Open the **Codespaces** tab and click **Create codespace on main**.
   - Wait until the editor and a terminal open in your browser.
2. In a second browser tab, open the same repository and go to **Settings > Actions > Runners**.
3. Click **New self-hosted runner**.
4. Under **Runner image**, choose **Linux**. Under **Architecture**, choose **x64**. A Codespace is a Linux x64 machine.
5. The page now shows two blocks of commands, **Download** and **Configure**. They contain the current runner version and a short-lived registration token, so always copy them from this page rather than from anywhere else.
6. In the Codespace terminal, go to your home folder first, so the runner files don't end up inside your Git repository:

   ```bash
   cd ~
   ```

7. Copy each command from the **Download** block and paste it into the Codespace terminal, one at a time:
   - The `mkdir` and `cd` commands create and enter an `actions-runner` folder.
   - The `curl` command downloads the runner package.
   - The optional `shasum` line checks the download and should print `OK`.
   - The `tar` command unpacks the files. It prints nothing when it succeeds.
8. From the **Configure** block, copy the `./config.sh --url ... --token ...` line. Before you press Enter, add a name and the `unattended` flag at the end, so it looks like this:

   ```bash
   ./config.sh --url https://github.com/<your-user>/<your-repo> --token <TOKEN-FROM-THE-PAGE> --name lab-runner --unattended
   ```

   Keep the URL and token exactly as the page shows them. You should see the runner's banner, then lines that say it connected to GitHub, that the runner was added successfully, and that the settings were saved.

   If you get an error about the token, the token has expired. Refresh the **New self-hosted runner** page and copy the configure line again.
9. Start the runner:

   ```bash
   ./run.sh
   ```

   It prints that it connected to GitHub, then `Listening for Jobs`. Leave this terminal open. The runner only works while `run.sh` is running and the Codespace is awake.
10. In the browser tab with **Settings > Actions > Runners**, refresh the page. `lab-runner` is listed with the status **Idle**.

## Step 2: Label the runner and run one job on it

1. In **Settings > Actions > Runners**, click **lab-runner**.
2. The runner page lists its default labels: `self-hosted`, `Linux` and `X64`.
3. Next to **Labels**, click the gear icon. Type `lab`, choose **Create new label "lab"**, and click outside the menu. The label `lab` now appears on the runner.

   **CLI fallback:** if you prefer, add the label when you configure the runner by adding `--labels lab` to the `./config.sh` command in Step 1.
4. Add a workflow that runs only on this runner:
   - In the **Code** tab, click **Add file > Create new file**.
   - Name your file: `.github/workflows/self-hosted.yml`
   - Paste the following:

   ```yaml
   name: Self-hosted runner check

   on:
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     hello:
       runs-on: [self-hosted, lab]
       steps:
         - name: Show where this job ran
           run: |
             echo "Runner name: ${{ runner.name }}"
             echo "Runner OS: ${{ runner.os }}"
             uname -a
   ```

   `runs-on: [self-hosted, lab]` means "any runner that has both labels". Only `lab-runner` matches. The workflow has only a `workflow_dispatch` trigger, so it never starts by itself from a push or a pull request.
5. Click **Commit changes...**, choose **Commit directly to the `main` branch**, and click **Commit changes**.
6. Go to **Actions**. In the left list, click **Self-hosted runner check**.
7. Click **Run workflow**, keep **Branch: main**, and click the green **Run workflow** button.
8. Watch the Codespace terminal. `run.sh` prints `Running job: hello`, and after a few seconds it prints that the job completed with the result `Succeeded`.
9. On GitHub, open the run and click the **hello** job.
   - Expand **Set up job**. Near the top it shows the runner name, `lab-runner`.
   - Expand **Show where this job ran**. It prints `Runner name: lab-runner`, `Runner OS: Linux` and a `uname -a` line describing the Codespace's Linux kernel.

**CLI fallback for starting the job.** From a terminal signed in with your account:

```bash
gh workflow run self-hosted.yml
```

The command confirms that it created a dispatch event for the workflow. The run then appears in the **Actions** tab as before.

**If the job stays in "Queued":**
- Check that `run.sh` is still running in the Codespace and that the runner shows **Idle** in **Settings > Actions > Runners**.
- Check that the runner has both labels, `self-hosted` and `lab`.
- A Codespace stops after a period of inactivity. If it has stopped, start it again from **Code > Codespaces**, then run `cd ~/actions-runner && ./run.sh`.

**Check your work**

- **The self-hosted runner ran a job.** The **Self-hosted runner check** run's log shows the runner name `lab-runner`.
- The matrix runs from the earlier labs of this section are still in **Actions > Node.js CI**: 5 jobs, and one job with a second, green attempt.

**Clean up**

1. **Stop the runner.** In the Codespace terminal where `run.sh` is running, press **Ctrl+C**. The runner stops listening for jobs.
2. **Remove the runner from Settings.**
   - Go to **Settings > Actions > Runners**, click **lab-runner**, and click **Remove**.
   - The dialog shows a removal command with a new token. Copy it and run it in the Codespace terminal, inside `~/actions-runner`:

   ```bash
   ./config.sh remove --token <TOKEN-FROM-THE-DIALOG>
   ```

   It reports that the runner was removed and that its local credential and settings files were deleted.
   - If the Codespace has already stopped, use **Force remove this runner** in the same dialog instead.
   - Refresh **Settings > Actions > Runners**. The list should no longer show `lab-runner`.
3. **Stop the Codespace.** Go to github.com/codespaces. Click the **...** menu next to your Codespace and choose **Stop codespace**.
   - If you don't need the Codespace any more, choose **Delete** in the same menu. A stopped Codespace still uses storage from your free monthly allowance.
4. **Optional:** delete `.github/workflows/self-hosted.yml`, or leave it. It only runs when you start it by hand, and with no runner attached a run would wait in the queue until it is cancelled. Keep the matrix CI workflow, because later labs build on it.
