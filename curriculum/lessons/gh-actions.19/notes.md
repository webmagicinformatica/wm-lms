# Matrix strategy: versions and operating systems

Your project supports three Node versions. Some of your users run Linux and some run Windows. You could write six nearly identical test jobs, one for each pair. That is a lot of copied YAML, and it gets harder to keep in step every time you change it. A **matrix** lets you write the job once and have GitHub Actions run it for every combination you list.

## What a matrix is and why it matters

A matrix is defined under `strategy.matrix` inside a job. Each key you add is an **axis**: a variable with a list of values. GitHub Actions builds every combination of those values and creates a separate job for each one.

- Two operating systems and three Node versions give you 2 × 3 = 6 jobs.
- Each job is independent, so the jobs run in parallel when runners are free.
- Inside a job, you read the current values from the `matrix` context, for example `${{ matrix.os }}` and `${{ matrix.node }}`.

This is how you prove your code works across versions and platforms without maintaining many copies of the same job.

## How a matrix expands

GitHub Actions works out the final list of jobs in three steps:

1. **Grid.** It multiplies the axes to get every combination.
2. **exclude.** It removes any combination that matches an `exclude` entry.
3. **include.** It applies each `include` entry, after `exclude`.

Because `include` is applied after `exclude`, an `include` entry can even add back a pair that you excluded.

### How include behaves

An `include` entry does one of two things:

- If its values can be added to existing combinations without changing any value that came from the grid, they are **merged** into every combination they match. No new job is created.
- If it would have to change a grid value, GitHub creates a **new combination** instead.

For example, this entry adds `experimental: true` to every Ubuntu combination and creates no new jobs:

```yaml
include:
  - os: ubuntu-latest
    experimental: true
```

An entry with `os: macos-latest` cannot be merged into any Ubuntu or Windows combination, so it becomes a new job.

| | `exclude` | `include` |
|---|---|---|
| What it does | Removes combinations | Adds combinations or extra values |
| When it applies | First | After `exclude` |
| Changes grid values | No | Never; it creates a new combination instead |

## fail-fast and max-parallel

Two settings under `strategy` control how the matrix jobs behave together.

- **`fail-fast`** is `true` by default. If any matrix job fails, GitHub cancels the matrix jobs that are still in progress or queued. This saves minutes, but you only see the first failure. Set `fail-fast: false` when you want every combination to finish so you can see the full picture.
- **`max-parallel`** caps how many matrix jobs run at the same time. It does not change how many jobs are created, only how many run at once. Use it when tests hit a shared service, or when you want to spread out runner use. Without it, GitHub runs as many as runner availability allows.

## Job names from matrix axes

By default, each matrix job is named after the job id followed by its matrix values in brackets, for example `test (ubuntu-latest, 20)`. You can set your own `name:` with an expression that reads the matrix, so a failed job tells you at a glance which combination broke:

```yaml
name: test (${{ matrix.os }}, node ${{ matrix.node }})
```

Clear names matter later, when you read and re-run matrix failures.

## Limits and cost

- **Every combination is a full job.** Each one uses runner minutes and a runner slot. A matrix that grows to dozens of jobs gets slow and expensive.
- **Windows and macOS cost more** on private repositories: their jobs use your included minutes faster than Linux jobs. Check the current pricing page for the rates.
- **There is a maximum number of jobs** a matrix can generate in one workflow run. Check the current documentation for the exact figure.
- **Test the edges.** Test the oldest and newest versions you support, use `exclude` to drop pairs that add little, and run expensive platforms only once with `include`.

## Worked example

This workflow tests a Node project (with a `package-lock.json` and a `test` script) on Ubuntu and Windows across three Node versions. It skips Node 20 on Windows and adds a single macOS job on Node 24.

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    name: test (${{ matrix.os }}, node ${{ matrix.node }})
    runs-on: ${{ matrix.os }}
    strategy:
      fail-fast: false
      max-parallel: 4
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22, 24]
        exclude:
          - os: windows-latest
            node: 20
        include:
          - os: macos-latest
            node: 24
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node }}
          cache: npm
      - run: npm ci
      - run: npm test
```

Count the jobs: the grid gives 6, `exclude` removes 1 (leaving 5), and `include` adds 1 new combination, so the run shows **6 jobs**. At most 4 run at once, and because `fail-fast` is `false`, one failure does not cancel the others.

## Try it

1. Create a new **public** repository in your GitHub account (public repositories don't use included minutes on standard GitHub-hosted runners).
2. Select **Add file > Create new file** and name it `.github/workflows/matrix-demo.yml`.
3. Paste this workflow and commit it to the default branch:

```yaml
name: Matrix demo

on: workflow_dispatch

jobs:
  versions:
    runs-on: ${{ matrix.os }}
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest]
        node: [20, 22, 24]
        exclude:
          - os: windows-latest
            node: 20
    steps:
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node }}
      - run: node --version
```

4. Before you run it, predict how many jobs it will create.
5. Open the **Actions** tab, select **Matrix demo**, then **Run workflow**.
6. Open the run. You should see five jobs named like `versions (ubuntu-latest, 20)`, and each log prints a Node version that matches its name.
7. Clean up: delete the workflow file, or delete the repository under **Settings > General > Delete this repository**.

## Exam tips

- To count matrix jobs, multiply the axes, subtract the excluded combinations, then add any `include` entries that create new combinations.
- `exclude` is processed before `include`, so `include` can add back an excluded pair. An `include` entry that only adds new keys is merged into matching jobs and creates no new job.
- `fail-fast` defaults to `true`: one failure cancels the in-progress and queued matrix jobs.
- `max-parallel` limits how many jobs run at once, not how many are created.
- Matrix values are read through the `matrix` context; default job names show the values in brackets.

## Key terms

- **Matrix:** a `strategy` setting that runs one job definition once for each combination of values.
- **Axis:** one key in the matrix, with a list of values.
- **Combination:** one set of values, one from each axis; each becomes a job.
- **exclude / include:** remove combinations, then add combinations or extra values.
- **fail-fast:** cancel the remaining matrix jobs when one fails (on by default).
- **max-parallel:** the maximum number of matrix jobs running at the same time.
