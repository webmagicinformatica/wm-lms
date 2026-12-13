# How GitHub Actions works: events, workflows, jobs, steps, runners

You push a commit, and a few seconds later a small yellow dot appears next to it on GitHub. Then it turns green or red. Something ran your tests, but what ran them, and where? The answer comes down to five pieces: **events**, **workflows**, **jobs**, **steps** and **runners**. Once you can name them, you can look at any workflow file and say what will run, in what order, and on which machine.

## What GitHub Actions is

GitHub Actions is the automation system built into GitHub. You describe the automation in a YAML file in your repository. GitHub runs it when something happens, such as a push or a pull request. People use it for continuous integration (building and testing every change), for releases and for deployments.

## The five pieces

| Piece | What it is | Where you see it in YAML |
|---|---|---|
| Event | Something that happens in or to the repository, such as a push or a pull request | `on:` |
| Workflow | A YAML file that says what to do when an event arrives | the whole file in `.github/workflows/` |
| Job | A group of steps that runs on one runner | each key under `jobs:` |
| Step | One task inside a job: an action or a shell command | each item under `steps:` |
| Runner | The machine that carries out a job | `runs-on:` |

## A kitchen picture

A restaurant kitchen is a useful way to hold this in your head:

- The **order** is the event. Nothing happens until it arrives.
- The **recipe card** is the workflow. It says what to do.
- Each **dish** is a job, and the lines on the card are its steps, done one after another.
- The **cooks at their stations** are the runners. They do the actual work.

## How a run flows

1. An event happens, for example a push to `main`.
2. GitHub looks for workflows that listen for that event. Each match starts a new **workflow run**.
3. The workflow's jobs start. Unless you say otherwise, **jobs run at the same time, in parallel**.
4. **Each job gets its own runner.** On a GitHub-hosted runner, that is a fresh virtual machine, created for the job and thrown away when it finishes.
5. Inside a job, **steps run in order**, one after another, on that same runner. They share its file system, so a later step can use files an earlier step created.

Because each job has its own runner, two jobs don't share files. If one job must wait for another, you add the `needs` keyword to set the order. To pass data between jobs you use outputs or artifacts, which are separate topics.

GitHub-hosted runners come in Linux, Windows and macOS. You pick one with a label in `runs-on`, such as `ubuntu-latest`. You can also run jobs on your own machines, called self-hosted runners.

## Where workflow files live

Workflow files must sit in the `.github/workflows/` folder at the root of your repository, with a `.yml` or `.yaml` extension. GitHub treats any YAML file in that folder as a workflow. A file anywhere else is ignored. One repository can have many workflows, for example `ci.yml` and `release.yml`.

## Two kinds of step: actions and run

Every step does one of two things:

- **`uses:`** runs an **action**: a packaged, reusable piece of code that someone has published. `actions/checkout`, for example, copies your repository onto the runner. You pass settings to an action with the `with:` key.
- **`run:`** runs a **shell command** you write yourself, such as `npm test`, in the runner's shell.

Use an action when someone has already solved the task well. Use `run:` for your own project's commands. A single step uses one or the other, not both.

## Minutes and billing

Runners use compute time, so it helps to know who pays:

- **Public repositories:** standard GitHub-hosted runners are free.
- **Private repositories:** your account gets an amount of included minutes and storage each month, set by your plan. Anything beyond that is billed.
- **Windows and macOS** runners use up minutes faster than Linux runners.
- **Larger runners** (machines with more CPU or memory) are billed separately, even for public repositories.

The exact amounts and rates change over time, so check the current GitHub pricing page and the Actions billing documentation rather than relying on a number you saw somewhere.

## Worked example

This file is saved as `.github/workflows/ci.yml`. It assumes a Node.js project whose `package.json` has `test` and `lint` scripts. The `ubuntu-latest` image comes with Node.js preinstalled.

```yaml
name: CI
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm ci
      - run: npm test

  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm ci
      - run: npm run lint
```

Reading it from top to bottom:

- `name: CI` is the label you see in the Actions tab.
- `on: [push, pull_request]` lists the events. Every push and every pull request starts a run.
- `jobs:` holds two jobs, `test` and `lint`. Neither uses `needs`, so they start at the same time on two separate Linux runners.
- In `test`, the steps run in order: check out the code (an action), install dependencies (a command), run the tests (a command).
- `lint` repeats the checkout and install because it is on a different machine and cannot see the files from `test`.

The `@v5` after the action name is a version reference. Check the action's page for its current major version.

## Try it

This uses a free public repository, so the runs cost nothing.

1. On GitHub, select **+ > New repository**. Repository name: `actions-hello`. Visibility: **Public**. Tick **Add a README file**. Select **Create repository**.
2. Select **Add file > Create new file**. In the name box type `.github/workflows/hello.yml` (each `/` creates a folder).
3. Paste this workflow:

```yaml
name: Hello
on: [push]

jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: echo "Hello from a ${{ runner.os }} runner"
      - run: ls -la

  second:
    runs-on: ubuntu-latest
    steps:
      - run: echo "I started at the same time as greet"
```

4. Select **Commit changes**, keep **Commit directly to the main branch**, and confirm. The commit is a push, so it triggers the workflow.
5. Open the **Actions** tab and select the new run. You should see two jobs, `greet` and `second`, side by side because they ran in parallel.
6. Open `greet` and expand each step. The echo step prints `Hello from a Linux runner`, and `ls -la` lists `README.md` and the `.github` folder, which the checkout step copied onto the runner.
7. Clean up: open **Settings > General**, scroll to **Danger Zone**, select **Delete this repository** and follow the prompts.

## Exam tips

- Workflow files only run from `.github/workflows/` with a `.yml` or `.yaml` extension.
- Jobs run in parallel by default; use `needs` to make one job wait for another. Steps inside a job always run in order.
- Every job needs `runs-on` to choose its runner.
- A step either `uses:` an action or has a `run:` command. Settings for an action go under `with:`.
- Steps in one job share the runner's file system; separate jobs do not.

## Key terms

- **Event:** something that triggers a workflow, such as `push` or `pull_request`.
- **Workflow:** a YAML file in `.github/workflows/` that defines automation.
- **Workflow run:** one execution of a workflow, started by an event.
- **Job:** a set of steps that runs on one runner.
- **Step:** a single task in a job, either an action or a shell command.
- **Action:** packaged, reusable code called with `uses:`.
- **Runner:** the machine that runs a job; GitHub-hosted or self-hosted.
- **Included minutes:** the monthly allowance of runner time for private repositories, set by your plan.
