# The runner filesystem and default environment variables

A step writes a report to a file, and the next step cannot find it. Or a script works on your laptop, then breaks on the runner because a path is hard-coded. Both problems have the same fix: know where things live on a runner, and let the default environment variables give you each path.

## What it is and why it matters

When a job starts, the runner prepares a few folders and sets a list of **default environment variables**. Some of these variables hold paths, such as the folder with your code or a folder for temporary files. Others describe the run, such as the commit and the branch that triggered it.

The exact paths depend on the operating system and on whether the runner is GitHub-hosted or self-hosted. Read the variables instead of hard-coding paths, and the same workflow keeps working everywhere.

## The folders on a runner

| Variable | What it holds | Notes |
|---|---|---|
| `GITHUB_WORKSPACE` | The job's working folder | `run` steps start here by default. `actions/checkout` clones your repository here. |
| `RUNNER_TEMP` | A temporary folder | Emptied at the start and end of every job. Use it for scratch files. |
| `RUNNER_TOOL_CACHE` | Preinstalled tool versions | On GitHub-hosted runners, `setup-*` actions use it to find or store versions. |
| `HOME` | The runner user's home directory | Many tools keep their own settings here. |

On a GitHub-hosted Ubuntu runner, the workspace path looks like `/home/runner/work/my-repo/my-repo`: the repository name appears twice. On a self-hosted runner, it sits under the runner's work folder, which is `_work` inside the runner's install folder by default.

## How the folders fill up

- **Your code.** `actions/checkout` clones the repository into `GITHUB_WORKSPACE` by default. Its `path` input lets you choose a different folder, relative to the workspace.
- **Your tools.** Setup actions such as `actions/setup-node` use the tool cache to find or store a version, then add it to the `PATH` for later steps.
- **Files between steps.** All steps in a job share the same workspace, so a file one step writes there is visible to later steps in that job. Other jobs run on fresh runners and do not see it; use outputs or artifacts to pass data between jobs.

### Docker container actions

A Docker container action runs inside its own container, so the host paths do not apply. The runner mounts the workspace into the container at `/github/workspace`, sets `GITHUB_WORKSPACE` to that path inside the container, and makes it the working directory. A file an earlier step wrote to the workspace is therefore available inside the container at `/github/workspace`. GitHub's documentation recommends that you do not set `WORKDIR` in the action's Dockerfile, because the workspace is mounted and used as the working directory anyway.

## Default variables that describe the run

| Variable | Meaning | Example value |
|---|---|---|
| `GITHUB_SHA` | The commit that triggered the workflow | a full commit SHA |
| `GITHUB_REF` | The full ref that triggered the run | `refs/heads/main` after a push to `main` |
| `GITHUB_REPOSITORY` | Owner and repository name | `my-org/octo-app` |
| `GITHUB_RUN_ID` | A unique number for the run | stays the same when you re-run it |
| `CI` | Always set to `true` | lets test tools know they run in automation |

The full list is longer. Check the "Variables" reference in the GitHub Actions documentation for every default variable.

## Default variables vs contexts

Most default variables have a matching **context** property: `GITHUB_REF` and `github.ref`, `GITHUB_SHA` and `github.sha`, `RUNNER_TEMP` and `runner.temp`. The values agree. The difference is when and where they are read.

| Default environment variables | Contexts |
|---|---|
| Read by the shell, on the runner, while a step runs | Read in `${{ }}` expressions |
| Exist only once the job is on a runner | Can be evaluated before the job reaches a runner, for example in a job-level `if:` |
| `$GITHUB_REF` in Bash, `$env:GITHUB_REF` in PowerShell | `github.ref`, the same syntax in every workflow |

So a job-level condition such as `if: github.ref == 'refs/heads/main'` must use the context. Inside a `run` step, either works, but remember that the shell syntax changes with the shell.

## The reserved prefix

- You cannot override the default `GITHUB_*` or `RUNNER_*` variables. If you set `GITHUB_SHA` yourself in `env:`, the assignment is ignored.
- Names of configuration variables and secrets cannot start with `GITHUB_`.
- Give your own variables a different prefix, such as `APP_`, and the defaults stay trustworthy.

## Worked example

This workflow prints the paths and run details twice: once from the shell environment and once from contexts.

```yaml
name: Runner paths
on: workflow_dispatch

jobs:
  show-paths:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Paths and default variables
        run: |
          echo "Workspace:  $GITHUB_WORKSPACE"
          echo "Temp:       $RUNNER_TEMP"
          echo "Tool cache: $RUNNER_TOOL_CACHE"
          echo "Home:       $HOME"
          echo "Commit:     $GITHUB_SHA"
          echo "Ref:        $GITHUB_REF"
          echo "Repository: $GITHUB_REPOSITORY"
          echo "Run ID:     $GITHUB_RUN_ID"
          echo "CI:         $CI"
          ls -la "$GITHUB_WORKSPACE"

      - name: The same values from contexts
        run: |
          echo "Workspace:  ${{ github.workspace }}"
          echo "Temp:       ${{ runner.temp }}"
          echo "Tool cache: ${{ runner.tool_cache }}"
          echo "Commit:     ${{ github.sha }}"
          echo "Ref:        ${{ github.ref }}"
          echo "Repository: ${{ github.repository }}"
          echo "Run ID:     ${{ github.run_id }}"
```

The first step's values come from the runner's environment, read by Bash. In the second step, GitHub fills in each `${{ }}` expression before the shell runs. In the log, each pair matches, and `ls` lists the files of your repository inside the workspace.

## Try it

1. In a repository you own, open the **Code** tab and choose **Add file > Create new file**.
2. Name the file `.github/workflows/runner-paths.yml`, paste the workflow above and select **Commit changes** to the default branch.
3. Open the **Actions** tab, select **Runner paths** in the left list, then **Run workflow > Run workflow**.
4. Open the run, select the `show-paths` job and expand both steps. Compare each pair of values, and note the repository name appearing twice in the workspace path.
5. Clean up: delete `.github/workflows/runner-paths.yml` from the repository, and if you like, delete the run from the run's menu on the Actions tab.

## Exam tips

- `actions/checkout` clones into `GITHUB_WORKSPACE` by default; its `path` input is relative to the workspace.
- Inside a Docker container action, the workspace is at `/github/workspace`, not at the host path.
- A job-level `if:` runs before the job reaches a runner, so it needs a context such as `github.ref`, not `$GITHUB_REF`.
- `RUNNER_TEMP` is emptied at the start and end of each job; it cannot pass files to another job.
- The `GITHUB_` prefix is reserved: overriding a default is ignored, and variable and secret names cannot start with it.

## Key terms

- **Workspace**: the job's working folder on the runner, given by `GITHUB_WORKSPACE`.
- **Tool cache**: the folder of tool versions used by `setup-*` actions, given by `RUNNER_TOOL_CACHE`.
- **Default environment variable**: a variable the runner sets for every job, read by the shell.
- **Context**: an object such as `github` or `runner`, read in `${{ }}` expressions.
- **Ref**: the full Git reference, such as `refs/heads/main` or `refs/tags/v1.0.0`.
