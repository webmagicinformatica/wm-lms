# Lab: A job summary table and the runner's paths

**Goal**

You write a test summary table to `GITHUB_STEP_SUMMARY` so it appears on the run page. Then you print `GITHUB_WORKSPACE`, `RUNNER_TEMP` and other default variables next to the matching `github` and `runner` context values, and compare them.

**Where and cost**

- **Environment:** the GitHub web UI. A Codespace or local clone is optional, only for the CLI fallback.
- **Time:** about 12 minutes.
- **Cost:** nothing on a public fork. A private fork uses a few of your free monthly Actions minutes.

**Before you start**

Continue in your fork from **Lab: Cache npm downloads and keep the test report**. `lab-ci.yml` has the `version`, `test` (with cache and artifact) and `build` jobs.

## Part 1: Add the summary and the paths step

1. Open `.github/workflows/lab-ci.yml` and click **Edit this file**.
2. At the end of the `test` job, after **Upload the test report**, add this step:

```yaml
      - name: Write the job summary
        if: always()
        env:
          TEST_OUTCOME: ${{ steps.test.outcome }}
          CACHE_HIT: ${{ steps.npm-cache.outputs.cache-hit }}
        run: |
          if [ -f test-report.txt ]; then
            report_lines=$(wc -l < test-report.txt)
          else
            report_lines=0
          fi
          {
            echo "## Test results"
            echo ""
            echo "| Check | Result |"
            echo "| --- | --- |"
            echo "| Tests | $TEST_OUTCOME |"
            echo "| Node.js | $(node --version) |"
            echo "| Exact cache hit | ${CACHE_HIT:-false} |"
            echo "| Report lines | $report_lines |"
          } >> "$GITHUB_STEP_SUMMARY"
```

3. At the end of the `build` job, after **Build**, add this step:

```yaml
      - name: Show runner paths and default variables
        run: |
          echo "GITHUB_WORKSPACE  = $GITHUB_WORKSPACE"
          echo "github.workspace  = ${{ github.workspace }}"
          echo "RUNNER_TEMP       = $RUNNER_TEMP"
          echo "runner.temp       = ${{ runner.temp }}"
          echo "RUNNER_TOOL_CACHE = $RUNNER_TOOL_CACHE"
          echo "HOME              = $HOME"
          echo "GITHUB_SHA        = $GITHUB_SHA"
          echo "github.sha        = ${{ github.sha }}"
          echo "GITHUB_REF        = $GITHUB_REF"
          echo "github.ref        = ${{ github.ref }}"
          echo "GITHUB_REPOSITORY = $GITHUB_REPOSITORY"
          echo "github.repository = ${{ github.repository }}"
          echo "GITHUB_RUN_ID     = $GITHUB_RUN_ID"
          echo "github.run_id     = ${{ github.run_id }}"
          echo "CI                = $CI"
          echo "Files in the workspace:"
          ls -la "$GITHUB_WORKSPACE"
```

4. Check the indentation: both new steps start with `- name:` at the same depth as the other steps in their job.
5. Commit to `main` with the message `Lab CI: artifact, summary and runner paths`, then open the new run and wait for it to finish.

## Part 2: Read the summary table

1. On the run's **Summary** page, scroll below the job graph.
2. Find the section for the **test** job. It shows the heading **Test results** and a table with four rows:
   - **Tests:** `success`, or `failure` if your tests failed
   - **Node.js:** the version from `node --version`
   - **Exact cache hit:** `true` if the cache from the previous lab was restored
   - **Report lines:** the number of lines in `test-report.txt`
3. The table is plain Markdown appended to the file that `GITHUB_STEP_SUMMARY` points to. Each job has its own summary, and GitHub shows them all on the run page.

## Part 3: Compare default variables with contexts

1. On the same run, click the **build** job and expand **Show runner paths and default variables**.
2. Compare each pair of lines. On a GitHub-hosted Ubuntu runner you typically see:
   - `GITHUB_WORKSPACE` and `github.workspace` are the same path, in the form `/home/runner/work/<repo>/<repo>`. This is where `actions/checkout` put your code.
   - `RUNNER_TEMP` and `runner.temp` are the same path, typically `/home/runner/work/_temp`. Each job starts with this folder empty.
   - `RUNNER_TOOL_CACHE` is the tool cache that `setup-*` actions use, for example `/opt/hostedtoolcache`. `HOME` is the runner user's home directory, for example `/home/runner`. The `~/.npm` folder you cached lives under it.
   - `GITHUB_SHA`, `GITHUB_REF`, `GITHUB_REPOSITORY` and `GITHUB_RUN_ID` match `github.sha`, `github.ref`, `github.repository` and `github.run_id`.
   - `CI` is `true`.
3. Notice where each value comes from:
   - The `${{ }}` lines are expressions. GitHub replaces them in the script before it runs.
   - The `$NAME` lines are environment variables. The shell reads them on the runner while the script runs.
   - The values match, but you can use contexts in places where the runner has not started yet, such as `if:` and `runs-on:`.
4. The `ls -la` output lists your repository's files, such as `package.json`, which proves the checkout went into `GITHUB_WORKSPACE`.

Putting `${{ github.* }}` values directly inside `run:` is fine here, because these values come from your own push. For untrusted values, such as issue titles, pass them through `env:` instead. The lesson on script injection explains why.

**Check your work**

Across this section's three labs, all four of these are true:

- **The warm run is faster** than the cold run in your table.
- **The build log shows the version from the first job.**
- **The artifact downloads from the UI.**
- **The summary table appears on the run page.** This run's **Summary** page shows the **Test results** table for the **test** job.

**Clean up**

1. Open **Actions > Lab CI** and click the run **Lab CI: artifact, summary and runner paths**.
2. On the **Summary** page, scroll to **Artifacts**. Click the trash can icon next to `test-report` and confirm. The artifact disappears from the list. It would have expired after 7 days anyway, but deleting it frees the storage now. Do the same for the artifact from the previous lab's run if you kept it.

CLI fallback. Get the artifact `id` with the `gh api ... /artifacts` command from the previous lab, then run:

```bash
gh api -X DELETE repos/OWNER/REPO/actions/artifacts/<artifact-id>
```

The command prints nothing when it succeeds.

Optional: keep the **Lab CI** workflow, because later labs build on the same ideas. If you do not want it to run on every push, open **Actions > Lab CI**, click the **...** menu at the top right and choose **Disable workflow**. You can also delete the npm cache from **Actions > Caches**, but it is small and is removed automatically when unused.
