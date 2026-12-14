# Action types: JavaScript, Docker container and composite

You have copied the same checkout, install and test steps into a dozen workflows. One step needs a fix, and now you have to change it in every repository. Or you need a command line tool that only ships as a Linux binary, pinned to one exact version.

Both problems have the same answer: package the work as your own action. Before you write any code, you choose one of three action types. That choice decides three things:

- how fast the action starts
- which runner operating systems it supports
- how you ship its dependencies

## What an action type is

An action is a reusable unit of work that a workflow step calls with the `uses` keyword. Every action has a metadata file called `action.yml` (or `action.yaml`). Its `runs` section names the type through the `using` key.

| Type | `runs.using` | Where the code runs |
|---|---|---|
| JavaScript | `node20` or `node24` | Directly on the runner, with the Node.js runtime the runner provides |
| Docker container | `docker` | Inside a container built from a Dockerfile or pulled from a registry |
| Composite | `composite` | As ordinary workflow steps on the runner |

GitHub retires older Node.js runtimes over time. Check the current GitHub Actions documentation for the versions you can use.

## JavaScript actions

- **OS support:** they run on all GitHub-hosted runner systems: Linux, Windows and macOS.
- **Speed:** this is the fastest type. The runner already has the Node.js runtime, so there is no image to build or pull.
- **Dependencies:** the runner does not install packages for you. You have two options:
  - commit the `node_modules` folder, or
  - bundle the code and its dependencies into one file (for example with `@vercel/ncc`) and point `main` at that file.
- **Portability:** to stay cross-platform, write pure JavaScript. Don't rely on other programs that might not exist on every runner.

GitHub's toolkit packages, such as `@actions/core` and `@actions/github`, help you read inputs, set outputs and call the GitHub API.

## Docker container actions

- **OS support:** they run only on Linux runners. A self-hosted runner must use Linux and have Docker installed.
- **Speed:** they are slower to start. Before your code runs, the runner must either build the image from your Dockerfile or pull a ready image (`image: docker://...`).
- **Dependencies:** you control everything inside the image: the operating system packages, the language version and any command line tools. The environment is the same on every run.

## Composite actions

- **OS support:** a composite action has no runtime of its own. It runs wherever its steps can run. If the steps use `bash` and tools found on every runner, it works on Linux, Windows and macOS.
- **Speed:** there is no start-up cost beyond the steps themselves.
- **Dependencies:** the action uses whatever the runner already has, or whatever its steps install.
- **Rule to remember:** every `run` step inside a composite action must set `shell`. For example, use `bash`, or `pwsh` for PowerShell.

A composite action can mix `run` steps and other actions (`uses:`). That makes it the natural home for repeated setup steps.

## Side by side

| | JavaScript | Docker container | Composite |
|---|---|---|---|
| Linux / Windows / macOS | Yes / Yes / Yes | Yes / No / No | Wherever its steps run |
| Start-up | Fastest | Slower (image build or pull) | Just its steps |
| Dependencies | You bundle them | Inside the image | Runner tools, or installed by steps |

## The runs section tells them apart

These are excerpts from three separate `action.yml` files. Each one shows only the `runs` section.

```yaml
# JavaScript action
runs:
  using: node24
  main: dist/index.js
```

```yaml
# Docker container action
runs:
  using: docker
  image: Dockerfile
```

```yaml
# Composite action
runs:
  using: composite
  steps:
    - run: npm ci && npm test
      shell: bash
```

With `image: Dockerfile`, the image is built on each run.

## Worked example: match the task to the type

1. **A team repeats the same checkout, install and test steps in many repositories.** Choose a composite action. It packages the existing steps with almost no new code.
2. **An action calls a web API and posts a comment. It must run on Linux, Windows and macOS runners and start quickly.** Choose a JavaScript action.
3. **A scanner needs one exact version of a command line tool and its system libraries, and the jobs run on Linux.** Choose a Docker container action. It keeps that toolchain fixed.

When two types could work, choose the simplest one that meets your operating system and speed needs.

## Try it

You will build a small composite action and watch it run on all three systems.

1. Create a new **public** repository named `action-types-demo` with a README. Standard GitHub-hosted runners are free for public repositories.
2. Add a file at `.github/actions/hello/action.yml`:

```yaml
name: Hello composite
description: Prints a greeting and the runner operating system
inputs:
  who:
    description: Who to greet
    required: false
    default: world
runs:
  using: composite
  steps:
    - run: echo "Hello, $WHO. This runner is $RUNNER_OS."
      shell: bash
      env:
        WHO: ${{ inputs.who }}
```

3. Add a file at `.github/workflows/try-types.yml`:

```yaml
name: Try action types
on: workflow_dispatch
jobs:
  hello:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest, macos-latest]
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v5
      - uses: ./.github/actions/hello
        with:
          who: learner
```

4. Commit both files to `main`. Open the **Actions** tab, choose **Try action types**, then select **Run workflow**.
5. Open each of the three jobs and expand the step that runs the local action. Each log prints `Hello, learner. This runner is` followed by `Linux.`, `Windows.` or `macOS.`, depending on the job.
6. Clean up: go to **Settings > General**, scroll to **Danger Zone**, select **Delete this repository** and confirm.

The action passes the input through `env:` instead of writing it straight into the script. This is a safe habit for any value you don't control.

## Exam tips

- Docker container actions run only on Linux runners, and self-hosted runners for them need Linux and Docker. If a question mentions Windows or macOS runners, rule Docker out.
- JavaScript actions are the fastest type. They run on Linux, Windows and macOS, as long as the code is pure JavaScript with its dependencies bundled.
- Docker actions are slower because the image is built or pulled before the code runs.
- In a composite action, every `run` step needs `shell`.
- You can recognise the type from `runs.using`: `node20` or `node24`, `docker`, or `composite`.

## Key terms

- **Action:** a reusable unit of work that a workflow step calls with `uses`.
- **`action.yml`:** the metadata file that describes an action, including its `runs` section.
- **JavaScript action:** a Node.js program that runs directly on the runner.
- **Docker container action:** code that runs inside a container defined by a Dockerfile or a ready image. It runs on Linux runners only.
- **Composite action:** a bundle of workflow steps, both `run` commands and other actions, that you call as one step.
- **Bundling:** packing code and its dependencies into one file so that the runner needs nothing extra.
