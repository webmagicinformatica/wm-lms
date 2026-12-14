# Exam drill: read a workflow and predict what happens

Many GH-200 questions show you a workflow file and describe a situation. "A developer pushes a change to `README.md` on `main`. Which jobs run?" You cannot run the file. You have to read it and predict the result. That is a skill you can practise.

This lesson gives you a fixed routine, the rules that decide which jobs are skipped, and five drills in exam style.

## The four-question routine

Ask the same four questions, in the same order, every time.

| Question | Where to look | What to note |
|---|---|---|
| 1. Trigger | `on:` | The events, then each event's `branches`, `paths`, `tags` and `types` filters |
| 2. Job order | `needs:` on each job | Which jobs start in parallel and which wait |
| 3. Conditions | `if:` on jobs and steps | Which are true for this event and these results |
| 4. Outputs | upload, cache and summary steps; job `outputs` | What the run leaves behind |

Some detail for each question:

- **Trigger.** Filters belong to one event. A `paths-ignore` under `push` does nothing for `pull_request`. For `pull_request`, `branches` means the base branch the pull request targets. When an event has both a branch filter and a path filter, both must match.
- **Job order.** Jobs with no `needs` start in parallel. The rest wait. Draw the graph: a job starts only after every job in its `needs` list has finished.
- **Conditions.** `if:` is always evaluated as an expression, so you often see it written without `${{ }}`. Check job-level conditions first: a skipped job runs no steps.
- **Outputs.** For each job that actually runs, list what it produces.

## Spotting skipped jobs

These rules answer most "which jobs run" questions:

- A job with no `if:` behaves as if it had `if: success()`. It runs only when every job in its `needs` list succeeded. Steps work the same way inside a job.
- If a needed job fails or is skipped, the jobs that depend on it are skipped too, unless they use a status function. A skipped job never counts as a success, so skips travel down the chain.
- `always()` runs a job whatever happened upstream. `failure()` runs it only when something upstream failed. `cancelled()` runs it when the run was cancelled.
- A step with `if: failure()` runs only after an earlier step in the same job failed.
- On a `pull_request` run, `github.ref` is `refs/pull/<number>/merge`. A condition such as `github.ref == 'refs/heads/main'` is false on every pull request run.

## Predicting what a run leaves behind

- **Artifacts** come from `actions/upload-artifact`. They are attached to the run and kept for 90 days by default, unless `retention-days` or the repository setting says otherwise.
- **Caches** come from `actions/cache` or the built-in caching in `setup-*` actions. The cache is restored when the step runs. If the exact key was not found, a new cache is saved at the end of the job, and by default only when the job succeeded. An exact hit saves nothing new.
- **Job summaries** are whatever steps write to the file named in `GITHUB_STEP_SUMMARY`. They appear on the run's summary page.
- **Job outputs** are values, not files. A later job reads them as `needs.<job>.outputs.<name>`.
- A skipped job leaves nothing behind.

## Reading a reusable workflow call

When a job has `uses:` pointing at a workflow file, it calls a reusable workflow. You can work out the effect from the caller file alone:

- The job has `uses:` and no `runs-on` or `steps`. Its jobs come from the called file, at the ref after `@`.
- `with:` supplies the called workflow's inputs. `secrets: inherit` passes every secret the caller can see; otherwise only secrets mapped by name are passed.
- The called jobs run inside the caller's run, started by the caller's event. On the run page they appear grouped under the caller's job name.
- A later job reads results through `needs.<caller-job>.outputs.<name>`. Only outputs declared under `on.workflow_call.outputs` in the called file exist.

## Five worked examples

Cover the answer and predict first.

### Drill 1: filters belong to one event

```yaml
on:
  push:
    branches: [main]
    paths-ignore: ['docs/**', '**.md']
  pull_request:
    branches: [main]
```

Someone pushes a commit to `main` that changes only `README.md`, then opens a pull request to `main` with the same change.

**Answer:** the push starts nothing, because every changed file matches `paths-ignore`. Opening the pull request starts a run, because `pull_request` has no path filter of its own.

### Drill 2: a skipped chain

```yaml
name: drill
on: pull_request
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Running tests"
  deploy:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deploying"
  notify:
    needs: deploy
    runs-on: ubuntu-latest
    steps:
      - run: echo "Deployed"
```

**Answer:** `test` runs and passes. `deploy` is skipped, because on a pull request `github.ref` is never `refs/heads/main`. `notify` is skipped too: it has no `if:`, so it needs `deploy` to succeed. With this trigger, `deploy` and `notify` can never run.

### Drill 3: failure handling

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm test
      - if: failure()
        run: echo "Tests failed" >> "$GITHUB_STEP_SUMMARY"
  report:
    needs: build
    if: always()
    runs-on: ubuntu-latest
    steps:
      - run: echo "Build result: ${{ needs.build.result }}"
```

`npm test` fails. **Answer:** the `if: failure()` step runs and the job summary shows "Tests failed". `build` fails. `report` still runs because of `always()` and prints `Build result: failure`. The run as a whole is marked failed.

### Drill 4: artifacts and caches

This assumes your project has a `build` script that writes to `dist/`.

```yaml
on: push
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/cache@v4
        with:
          path: ~/.npm
          key: npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v4
        with:
          name: dist
          path: dist/
          retention-days: 7
```

**Answer:** on the first run the key is not found, so a new cache is saved at the end of the successful job, and a `dist` artifact is kept for 7 days. A second push with the same lock file gets an exact hit: no new cache, but a new artifact for that run. If `npm run build` fails, the upload step is skipped and no cache is saved. Check the actions' pages for their newest major versions.

### Drill 5: a reusable workflow call

```yaml
on:
  push:
    branches: [main]
jobs:
  ci:
    uses: my-org/shared-workflows/.github/workflows/node-ci.yml@v1
    with:
      node-version: '22'
    secrets: inherit
  release:
    needs: ci
    runs-on: ubuntu-latest
    steps:
      - run: echo "Version ${{ needs.ci.outputs.version }}"
```

**Answer:** on a push to `main`, the jobs in `node-ci.yml` at `v1` run inside this run, grouped under `ci`, with `node-version` set to `22` and every secret the caller can see. `release` runs after them and prints the `version` output, which `node-ci.yml` must declare under `on.workflow_call.outputs`.

## Try it

1. In your practice repository, open **Code > Add file > Create new file**. Name: `.github/workflows/drill.yml`. Paste Drill 2.
2. Select **Commit changes**, choose **Create a new branch for this commit and start a pull request**, branch name `drill`, then **Propose changes**.
3. Before you select **Create pull request**, write down which jobs you expect to run.
4. Create the pull request. Open **Actions** and the new run: `test` succeeds, and `deploy` and `notify` show as skipped.
5. Clean up: close the pull request without merging and select **Delete branch**.

## Exam tips

- Read filters per event: `paths` or `paths-ignore` under `push` has no effect on `pull_request`.
- Without a status function, a job runs only if every job in `needs` succeeded; skipped is not success, so skips travel down the chain.
- On `pull_request` runs, `github.ref` is the merge ref, so a comparison with `refs/heads/main` is false.
- A job that calls a reusable workflow has `uses:` and no `steps`; its results arrive through `needs.<job>.outputs`.
- Artifacts are kept 90 days by default; caches are saved only on a key miss, at the end of a successful job.

## Key terms

- **Trigger**: the event in `on:`, plus that event's filters.
- **Job graph**: the order of jobs built from `needs`.
- **Status function**: `success()`, `failure()`, `always()` or `cancelled()` in an `if:`.
- **Skipped job**: a job whose condition was false; it runs no steps and produces nothing.
- **Job summary**: Markdown written to `GITHUB_STEP_SUMMARY`, shown on the run page.
- **Reusable workflow call**: a job with `uses:` that runs another workflow's jobs inside the caller's run.
