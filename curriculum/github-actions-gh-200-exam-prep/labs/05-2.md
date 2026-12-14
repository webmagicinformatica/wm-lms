# Lab: Debug logging, re-runs and the first two fixes

**Goal**

You turn on step debug logging with the `ACTIONS_STEP_DEBUG` repository variable and re-run the failed jobs. Then you fix the wrong `needs` and the missing token permission, one commit each, and record both in the checklist file.

**Where and cost**

- **Where:** the GitHub web UI. An optional `gh` CLI fallback is included for the run and variable steps.
- **Time:** about 15 minutes.
- **Cost:** free on a public repository.

**Before you start**

Continue in your `broken-pipeline-lab` repository from **Lab: Run the broken pipeline and read the first failures**, with its failed run open.

Keep these three facts in mind:

- **A commit to `ci.yml` starts a new run.** The `push` trigger does this automatically.
- **Re-run failed jobs does not use your fix.** It runs the failed jobs again, plus the jobs that depend on them, with the **same commit and the same workflow file** as the original run. It is the right tool when the cause is outside the file, such as a setting, a variable like the debug switch, or a temporary network error.
- **Edits to `TROUBLESHOOTING.md` and `README.md` start no run.** They are listed in `paths-ignore`.

## Enable step debug logging and re-run

1. Go to **Settings > Secrets and variables > Actions**. Open the **Variables** tab and select **New repository variable**.
   - Name: `ACTIONS_STEP_DEBUG`
   - Value: `true`
   - Select **Add variable**.
2. Go back to the failed run. Select **Re-run jobs > Re-run failed jobs**.
   - The dialog also has an **Enable debug logging** box. It turns on debug logging for this one re-run only. You can leave it unticked, because your variable already turns step debug logging on.
   - Select **Re-run jobs**.
3. When the re-run finishes, open **build** again. The result is still red, because nothing in the file changed. The log now has extra lines that the raw log marks with `##[debug]`. They show the steps' expressions being evaluated.
4. Select the gear icon at the top right of the log and choose **View raw logs**. Search for `needs`. Look at how `needs.version.outputs.version` was evaluated: there is no value to read.

CLI fallback, for a Codespace or any terminal where `gh` is signed in:

```bash
gh variable set ACTIONS_STEP_DEBUG --body true --repo <your-user>/broken-pipeline-lab
gh run list --workflow ci.yml --limit 5 --repo <your-user>/broken-pipeline-lab
gh run rerun <run-id> --failed --debug --repo <your-user>/broken-pipeline-lab
gh run view <run-id> --log-failed --repo <your-user>/broken-pipeline-lab
```

- `gh run list` prints recent runs with their IDs.
- `gh run rerun` confirms the re-run.
- `gh run view --log-failed` prints only the logs of the failed steps.

## Fault 1: the wrong needs

Make one fix per commit, so each new run changes one thing. To edit, open `.github/workflows/ci.yml` and select the pencil icon (**Edit this file**). When you are done, select **Commit changes...** > **Commit directly to the `main` branch** > **Commit changes**.

5. In the `build` job, change `needs: test` to:

    ```yaml
        needs: [version, test]
    ```

    Commit with the message `Fix build needs`.
6. Open the new run. On the **Summary** page, `version` now has an arrow to `build`.
7. `build` is **still red** with the same error. Open **Show the needs context**. The JSON now has a `version` key, but its version output is empty or missing. One fault has been hiding another. You come back to this in the next lab.
8. Edit `TROUBLESHOOTING.md` and fill row 1:
    - Fault: wrong `needs`
    - Job and step: `build`, Show the needs context
    - Log line: the needs JSON with only a `test` key
    - Fix: `needs: [version, test]`

    Commit it. No run starts.
9. Optional: open the **older** red run and select **Re-run jobs > Re-run failed jobs**. `build` fails again and the graph still has no line from `version`. This proves that a re-run uses the original commit and workflow file.

## Fault 2: the missing permission

10. In the `report` job, add a `permissions` block below `runs-on`:

    ```yaml
      report:
        runs-on: ubuntu-latest
        needs: test
        permissions:
          statuses: write
    ```

    A job-level `permissions` block replaces the workflow-level block for that job. So this job now has only `statuses: write`, which is all it needs.
11. Commit with the message `Grant statuses write to report`.
12. In the new run, `report` is green.
    - Its **GITHUB_TOKEN Permissions** group lists `Statuses: write`.
    - On the repository's **Code** tab, the latest commit shows a check named `lab/tests`.
13. Fill row 2 of the checklist and commit it:
    - Log line: `Resource not accessible by integration (HTTP 403)`, plus the permissions list without Statuses.
    - Fix: job-level `statuses: write`.

**Check your work**

- A re-run of the first failed run shows `##[debug]` lines in the raw log.
- In the latest run, the graph has an arrow from `version` to `build`, `report` is green, and the latest commit shows the `lab/tests` check.
- Rows 1 and 2 of `TROUBLESHOOTING.md` are filled in.

**Clean up**

Keep the `ACTIONS_STEP_DEBUG` variable for now: the next lab reads debug lines to find the misplaced `if:`. You remove it at the end of that lab.
