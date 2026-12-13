# Ten mistakes that make workflows slow or expensive

Your team's Actions usage has doubled, yet nobody shipped anything new. Or your pull requests wait twenty minutes for checks that once took five. Usually there is no single cause. It is a handful of small habits. Each one wastes a few minutes per run, and every push multiplies that waste.

This lesson lists ten of those habits and the fix for each. Most fixes are one or two lines of YAML.

## How Actions minutes are counted

On GitHub-hosted runners, usage is measured **per job**. Each job's time is rounded up to the nearest whole minute. So ten jobs that take twenty seconds each count as ten minutes, not about three.

| Situation | What it costs |
|---|---|
| Public repository, standard GitHub-hosted runners | Free |
| Private repository | Your plan's included monthly minutes, then billed |
| Windows and macOS runners | Count at a higher rate than Linux; macOS is the highest |
| Artifacts in a private repository | Use your account's storage until they expire |

The included minutes, the storage amounts and the exact multipliers change over time. Check the current billing documentation and pricing page for them.

## The ten mistakes

### Doing work you don't need

1. **No dependency cache.** Every run downloads the same packages again. Fix: turn on the built-in cache in `actions/setup-node` or `actions/setup-python`. Or use `actions/cache` with a key built from `hashFiles` on your lock file.
2. **A matrix that's too wide.** Three versions on three operating systems is nine jobs, on every push. Fix: keep the matrix small. Use `exclude` to drop pairs you don't need. Run the full set on the main branch or nightly instead of on every pull request.
3. **No path filters.** A README edit triggers a full test run. Fix: add `paths-ignore` for docs and Markdown files.
4. **Duplicate triggers.** `on: [push, pull_request]` runs the workflow twice for one commit on a pull request branch. Fix: limit `push` to `main`, and let `pull_request` cover everything else.
5. **Schedules that run too often.** An hourly build on code that changes once a day mostly tests nothing new. Fix: run nightly, and only for work that really needs a schedule.

### Paying for time you don't need

6. **No concurrency cancel.** You push three quick fixes and get three full runs, though only the last one matters. Fix: a `concurrency` group with `cancel-in-progress: true`.
7. **No timeout.** On a GitHub-hosted runner, a hung job can run until the default limit of 360 minutes (six hours). Fix: set `timeout-minutes` on each job, a little above its normal run time. You can also set it on a single step.
8. **Windows or macOS when Linux would do.** Fix: run most jobs on `ubuntu-latest`. Keep the other operating systems for tests that really need them.
9. **Long artifact retention.** The default retention is 90 days. A test report from a branch build is rarely useful after a week. Fix: set `retention-days` on `actions/upload-artifact`, or set a shorter default in the repository or organization settings. Upload only what you will actually open.
10. **Building the same thing twice.** Several jobs each compile the app. Fix: build once and upload the result as an artifact. Later jobs that `needs` the build job download it.

## Worked example

This workflow fixes several mistakes at once. The examples use `v4` tags; check each action's README for its current major version.

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
    paths-ignore:
      - 'docs/**'
      - '**.md'

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    strategy:
      matrix:
        node: [20, 22]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm test
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: test-report-node${{ matrix.node }}
          path: reports/
          retention-days: 7
```

What each part does:

- **Triggers:** `push` runs only on `main`, so a pull request commit runs once. Docs-only changes skip CI.
- **Concurrency:** the group is the fixed prefix `ci-` plus the branch ref, so there is one group per branch. Many teams use `${{ github.workflow }}-${{ github.ref }}` instead. A new push cancels the older run on the same branch.
- **Timeout:** a hung job stops after 15 minutes, long before the six-hour default.
- **Cache:** `setup-node` with `cache: npm` restores packages from a cache keyed on your lock file. A warm run skips most of the download.
- **Artifact:** the test report is uploaded only when tests fail, and it is kept for 7 days instead of 90.

## Cancel CI, not deployments

Cancelling is right for CI on branches, because an old run's result no longer matters. It is risky for deployments. A deploy cancelled halfway can leave an environment half updated. For a deploy workflow, set `cancel-in-progress: false`. A concurrency group then allows one running run and one pending run. The new run waits until the current one finishes. If another run arrives, the older pending run is cancelled, and the newest one waits its turn.

## Try it

1. Pick a repository you own (a test repository is fine) with a workflow that runs on `push`.
2. Open the **Actions** tab, open a recent run, and note how long each job took.
3. On a new branch, edit the workflow file. Add the `concurrency` block from the example and `timeout-minutes: 15` to each job. Commit.
4. Push two small commits to that branch within a few seconds of each other.
5. In the **Actions** tab, check that the first run shows as cancelled and the second runs to the end.
6. Clean up: delete the branch if you don't want to keep the changes. If you created a test repository for this, delete it under **Settings > General > Danger Zone**.

## Exam tips

- A `concurrency` group with `cancel-in-progress: true` cancels the running run in the same group when a new one starts. Include `github.ref` in the group name to scope it to one branch.
- With no `timeout-minutes`, a job on a GitHub-hosted runner can run for up to 360 minutes. You can set `timeout-minutes` at job or step level.
- Windows and macOS minutes count at a higher rate than Linux. Moving jobs to Linux is often the cheapest saving.
- Use a cache for dependencies and an artifact for outputs you want to keep. Shorten artifact storage with `retention-days`.
- Path filters skip whole runs. If a skipped workflow is a required status check, the check stays pending and can block merging.

## Key terms

- **Minute multiplier:** the higher rate at which Windows and macOS runner minutes count against your included minutes.
- **Concurrency group:** a name that links runs, so only one runs at a time in that group.
- **`cancel-in-progress`:** when `true`, a new run in the group cancels the one already running.
- **`timeout-minutes`:** the longest a job or step may run before GitHub stops it.
- **Retention:** how long artifacts and logs are kept before they are deleted.
- **Path filter:** `paths` or `paths-ignore` under a trigger, which decides whether a change starts a run.
