# Lab: Fail one matrix job and re-run only that job

**Goal**

You will make one matrix combination fail on purpose, find which variant failed from the run page, and re-run only that job. Optionally you re-run it with debug logging.

**Where and cost**

- **Environment:** the GitHub web UI. A `gh` CLI fallback is given for the re-run.
- **Time:** about 12 minutes.
- **Cost:** nothing on a free account, as long as your fork is public. Standard GitHub-hosted runners are free for public repositories. If your fork is private, every job uses your account's included Actions minutes, and Windows jobs use them faster than Linux jobs. Check the current billing documentation before you run the matrix on a private repository.

**Before you start**

Continue in your fork from **Lab: Test on three Node versions and two operating systems**. The matrix CI workflow must be on `main` with a green run of 5 jobs.

## Step 1: Break one combination and re-run only that job

You will now add a step that fails only on Windows with Node 24, and only on the first attempt of a run. It behaves like a flaky test: it fails once and passes when you re-run it. That lets you see a single-job re-run turn green.

1. Edit the workflow file again (**Code** tab, open the file, pencil icon).
2. Add this step at the end of the `steps:` list, directly under `- run: npm test`, with the same indentation:

   ```yaml
         - name: Simulated flaky check
           if: matrix.os == 'windows-latest' && matrix.node == 24 && github.run_attempt == '1'
           run: |
             echo "::error::Simulated failure on ${{ matrix.os }} with Node ${{ matrix.node }}"
             exit 1
   ```

   `github.run_attempt` starts at 1 for a new run and goes up each time you re-run jobs in that run. That is why this step runs only on the first attempt.
3. Commit with the message `Simulate a flaky Windows Node 24 job`, directly to `main`.
4. Open the new run from the **Actions** tab. When it finishes, you should see:
   - four green jobs;
   - one red job, `test (windows-latest, Node 24)`;
   - an error annotation on the run summary that reads "Simulated failure on windows-latest with Node 24".
5. Click the red job. Expand the **Simulated flaky check** step and read the failing line. The step's `exit 1` is what turned the job red.
6. Re-run only this job:
   - Go back to the run page.
   - Hover over the red job in the job graph (or in the job list on the left) and click its re-run icon. This is **Re-run this job**.
   - A dialog opens. Leave **Enable debug logging** unticked this time, and click **Re-run job**.
   - You could also use **Re-run jobs > Re-run failed jobs** at the top right. In this run that has the same effect, because only one job failed.
7. Watch the run page. Only `test (windows-latest, Node 24)` runs again, and the other four jobs are not run again. The run now has a second attempt, and the job passes because `github.run_attempt` is `2`.
8. Optional: re-run the same job once more and tick **Enable debug logging** in the dialog. Open the job log and you will see extra lines prefixed with `##[debug]`. This is the quickest way to get more detail from one failing variant.

**CLI fallback for the re-run.** From a terminal where the GitHub CLI is signed in with your own account (`gh auth login`), you can do the same:

```bash
gh run list --workflow "Node.js CI" --limit 3
gh run rerun <run-id> --failed
```

- The first command lists recent runs with their IDs.
- The second re-runs only the failed jobs of that run.
- Add `--debug` to the second command to re-run with debug logging.

**Remove the simulated failure.** Edit the workflow, delete the **Simulated flaky check** step, and commit with the message `Remove simulated failure`. The new run should show 5 green jobs.

**Check your work**

- **One job was re-run on its own.** In the run with the simulated failure, only `test (windows-latest, Node 24)` has a second attempt, and it is green. The other four jobs ran only once.
- The run after **Remove simulated failure** shows 5 green jobs.

**Clean up**

Nothing to clean up. Keep the matrix CI workflow, because later labs build on it.
