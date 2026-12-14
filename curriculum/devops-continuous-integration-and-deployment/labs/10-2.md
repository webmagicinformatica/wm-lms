# Lab: Narrow an over-wide matrix and fix a missing permission

**Goal**

You find two more planted faults. First you count the jobs the run created and cut a matrix that is wider and more expensive than the app needs. Then you use a debug re-run to see why the last job gets an HTTP 403, and grant only the permission it needs.

**Where and cost**

- Environment: the GitHub web UI.
- Time: about 13 minutes.
- Cost: none, as long as the repository is **public**. Standard GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your fork from **Lab: Set up the broken pipeline and fix the run that never started**. Keep one browser tab for the code and one for the **Actions** tab.

## Step 1: Count the jobs the run created

1. Open the run from the `needs` fix. In the graph, expand the `test` matrix box. Count the jobs. Each one is named after its axes, for example `test (ubuntu-latest, 20)`.
2. You should count 9 jobs: 3 operating systems times 3 Node.js versions.
3. In the left sidebar, select a `macos-latest` job and a `windows-latest` job. Compare their durations with an `ubuntu-latest` job. Also note how long the whole `test` stage takes before `build` can start.
4. If some Windows or macOS jobs fail for reasons unrelated to this lab, that is one more sign the matrix is wider than this app needs. `fail-fast: false` lets the other jobs finish, so you can see all of them.

**What you should find:** the app only needs to be tested on Linux across its supported Node.js versions. Nine jobs, including the operating systems that cost more minutes on private repositories, make every run slower and more expensive than it needs to be.

5. Edit `fix-me.yml` and narrow the matrix:

    ```yaml
          matrix:
            os: [ubuntu-latest]
            node: [20, 22, 24]
    ```

6. Commit with the message `Narrow the test matrix`.
7. Open the new run and check that the `test` matrix now has 3 jobs. Tick the matrix item in `LAB-CHECKLIST.md` with this run's URL.

## Step 2: Find out why the last job fails

On the run from the matrix fix, `lint`, `test` and `build` should be green, and `report` should be red.

1. Select the `report` job in the left sidebar and expand the **Publish a commit status** step.
2. Read the error. It contains `Resource not accessible by integration` and `HTTP 403`. A 403 means the token was valid but did not have the permission this API call needs.
3. Re-run the job with debug logging. At the top right, open **Re-run jobs** > **Re-run failed jobs**. In the dialog, select **Enable debug logging** and then **Re-run jobs**.
4. When the re-run finishes, open the `report` job and expand the **Set up job** step. Find the **GITHUB_TOKEN Permissions** section. It lists only `Contents: read` and `Metadata: read`. The extra lines that debug logging adds appear in the log, and in the raw log they start with `##[debug]`. Debug logging was switched on for this re-run only.

**What you should find:** the top-level `permissions` block grants only `contents: read`. Creating a commit status needs `statuses: write`.

5. Edit `fix-me.yml` and give only the `report` job the extra permission:

    ```yaml
      report:
        needs: build
        runs-on: ubuntu-latest
        permissions:
          statuses: write
    ```

    A job-level `permissions` block replaces the top-level one for that job. The `report` job doesn't check out code, so it doesn't need `contents: read`. The other jobs keep the read-only default.

6. Commit with the message `Grant statuses write to report`.
7. Open the new run and check that `report` is green. On the **Code** tab, open the commit list, select the commit, and look for a `ci/pipeline` status. Tick the permission item with the run URL.

**Check your work**

- The newest run shows 3 `test` jobs, all on `ubuntu-latest`, and a green `report` job.
- The commit on the **Code** tab shows a `ci/pipeline` status.
- `LAB-CHECKLIST.md` has the matrix and permission items ticked with run links (if you haven't ticked them yet, the next lab does it in its first commit).

**Clean up**

Nothing to clean up. Debug logging was switched on for one re-run only. Keep everything as it is: the next lab fixes the last two faults.
