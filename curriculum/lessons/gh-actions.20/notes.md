# Reading and re-running matrix failures

A pull request shows a red cross. Your test job ran four times, on two operating systems and two Node versions, and one of those runs failed. Before you can fix anything, you need to know three things: which combination broke, why it broke, and whether a re-run will help. This page shows you how to read a matrix run and find the failing variant. It also shows how to re-run only the jobs you need, with extra logging when the normal log isn't enough.

## Why this matters

A matrix turns one job definition into several jobs, one for each combination of values. Each of those jobs runs, passes and fails on its own.

If one variant fails and you re-run everything, you waste runner minutes and time. If you read the wrong log, you waste even more. When you know how job names, re-runs and debug logging work, you can go from a red cross to the cause quickly.

## How matrix jobs are named

- **Default name.** By default, each matrix job is named after the job, followed by its matrix values in brackets. For example: `test (ubuntu-latest, 20)`.
- **Custom name.** You can set your own `name:` and use matrix values in an expression, for example `name: Node ${{ matrix.node }} on ${{ matrix.os }}`. The job list then shows names built from those values, such as `Node 22 on windows-latest`. These are easier to scan than a list of raw values.

Either way, the job name is your map. It tells you exactly which combination of values produced the failure.

## Reading a failed matrix run

1. Open the run from the **Actions** tab. The run summary page shows a graph, and the matrix appears as one group with a count of its jobs.
2. In the job list on the left, the matrix jobs sit together under the job name. Find the red cross.
3. Select that job. Its log opens with the failing step expanded. The error is usually in the last lines of that step's output.

Some other matrix jobs may show as **cancelled** rather than failed. This is `fail-fast`, which is on by default. When one matrix job fails, GitHub cancels the matrix jobs that are still queued or in progress.

A cancelled job didn't find a problem. It never finished, so don't spend time reading its log. If you want every variant to report its own result, set `fail-fast: false` in the strategy.

## Re-run options

Once the run has finished, the **Re-run jobs** button at the top of the run page offers two choices: **Re-run all jobs** and **Re-run failed jobs**. To re-run a single job, hover over it in the job list and select its re-run icon. You can also start it from the job's log page.

| Option | What starts again | Good for |
|---|---|---|
| Re-run all jobs | Every job in the run | Checking the whole run again |
| Re-run failed jobs | Failed jobs and the jobs that depend on them | Several variants failed |
| Re-run a single job | That job and the jobs that depend on it | One flaky variant |

These points are true for every re-run:

- **New attempt.** A re-run creates a new attempt of the same run. Earlier attempts stay visible from the attempt selector on the run page, so you can compare logs. Inside a workflow, the attempt number is available as `github.run_attempt`.
- **Same commit.** A re-run uses the same commit and ref as the original run. If you pushed a fix, a re-run of the old run won't pick it up. Your push starts a new run on the new commit.
- **Time window.** You can only re-run for a limited time after the original run. Check the current documentation for the exact window.

Re-run when you suspect something flaky, such as a network call that timed out. Push a new commit when the code needs to change.

## Re-running with debug logging

Every re-run dialog has a checkbox called **Enable debug logging**. Tick it, and the re-run adds step debug messages and runner diagnostic logs. These show more of what each step and the runner did. The extra logging applies only to that re-run, so you don't leave noisy logs switched on for everyone.

You may want debug output on every run for a while. In that case, set a repository secret or variable named `ACTIONS_STEP_DEBUG` to `true`. For runner diagnostic logs, also set `ACTIONS_RUNNER_DEBUG` to `true`. Remove them when you are done.

## From the command line

The GitHub CLI (`gh`) does the same things from a terminal. Replace the example IDs with your own; `gh run list` shows your recent runs.

```bash
# List the jobs in a run with their names and results
gh run view 1234567890

# Show only the logs of the steps that failed
gh run view 1234567890 --log-failed

# Re-run the failed jobs, with debug logging for that attempt
gh run rerun 1234567890 --failed --debug

# Find job IDs, then re-run one job
gh run view 1234567890 --json jobs --jq '.jobs[] | {name, databaseId, conclusion}'
gh run rerun --job 9876543210
```

The `--job` flag expects the job ID shown in the CLI or API output. This is not always the number in the job page URL.

## Worked example

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    name: Node ${{ matrix.node }} on ${{ matrix.os }}
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22]
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node }}
      - run: npm ci
      - run: npm test
```

This workflow creates four jobs. Suppose `Node 22 on windows-latest` fails and `Node 20 on windows-latest` shows as cancelled. Read the run like this:

- **One real failure.** The steps are the same for every job, so the cause is something specific to Windows with Node 22. Think about what differs for that pair: path separators, line endings, or a feature that behaves differently in that Node version.
- **Fail-fast at work.** The cancelled job is not a second failure.
- **Flaky or real.** If the log points to a timeout on a download, re-run that single job. If it points to your code, fix the code and push, and the new commit starts a new run.
- **Not enough detail.** If the log doesn't explain the failure, re-run with **Enable debug logging** ticked.

## Try it

Use a public test repository you own. Hosted runner minutes are free for public repositories.

1. Create `.github/workflows/matrix-practice.yml` with this content and commit it to the default branch:

```yaml
name: Matrix practice
on: workflow_dispatch
jobs:
  check:
    name: Node ${{ matrix.node }} on ${{ matrix.os }}
    runs-on: ${{ matrix.os }}
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22]
    steps:
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node }}
      - name: Check platform
        shell: bash
        run: |
          echo "Running on $RUNNER_OS with Node $(node --version)"
          if [ "$RUNNER_OS" = "Windows" ]; then
            echo "::error::Planted failure on Windows"
            exit 1
          fi
```

2. Go to **Actions > Matrix practice > Run workflow** and start a run on the default branch.
3. Open the run. You should see four jobs named from the matrix values: the two Linux jobs pass and the two Windows jobs fail.
4. Select a failed job. The failing step is expanded, and you should see the error `Planted failure on Windows`.
5. Select **Re-run jobs > Re-run failed jobs**, tick **Enable debug logging** and confirm. Only the two Windows jobs start again. Use the attempt selector to compare the first and second attempts.
6. When the run has finished, hover over one Windows job in the job list and select its re-run icon. Only that job runs again.
7. Optional: repeat the same steps with `gh run view --log-failed` and `gh run rerun --failed`.
8. Clean up: delete `matrix-practice.yml`, or delete the test repository. If you want to remove the old runs, delete them from each run's menu.

## Exam tips

- Matrix job names include the matrix values (or a custom `name:` built from them). Use the name to identify the failing variant.
- Both **Re-run failed jobs** and re-running a single job also re-run the jobs that depend on them.
- A re-run uses the same commit and ref as the original run. A fix needs a new commit and a new run.
- Jobs marked cancelled after one matrix failure are the result of `fail-fast`, which is on by default.
- For more detail, tick **Enable debug logging** when you re-run, or set `ACTIONS_STEP_DEBUG` and `ACTIONS_RUNNER_DEBUG` to `true`.

## Key terms

- **Matrix job**: one job created from one combination of matrix values.
- **Fail-fast**: a strategy setting, on by default, that cancels queued and in-progress matrix jobs when one fails.
- **Attempt**: one execution of a workflow run; each re-run adds a new attempt.
- **Dependent job**: a job that lists another job in `needs`, so it waits for that job and re-runs with it.
- **Debug logging**: extra step debug messages and runner diagnostic logs, turned on for one re-run or through `ACTIONS_STEP_DEBUG` and `ACTIONS_RUNNER_DEBUG`.
