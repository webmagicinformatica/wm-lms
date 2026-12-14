# Lab: Add the starter Simple workflow and read its run

**Goal**

You add GitHub's starter "Simple workflow" to `gh900-portfolio` from the Actions tab, read the file to find its event, job, runner and steps, and open its first run to see the output of each step.

**Where and cost**

- **Environment:** the Actions tab and the web editor on github.com.
- **Time:** about 8 minutes.
- **Cost:** workflows in a **public** repository on standard GitHub-hosted runners do not use your included minutes. If your repository is private, the run uses your plan's included Actions minutes.

**Before you start**

- You are signed in to github.com and have the public repository `gh900-portfolio` from the earlier labs.
- Nothing blocks direct commits to `main` yet. If you have already added a ruleset or branch protection rule that requires pull requests on `main`, commit to a new branch, open a pull request and merge it each time a step says "commit to `main`".

## Add the workflow from the template

1. Open `https://github.com/<your-username>/gh900-portfolio` and click the **Actions** tab.
   - If the repository has no workflows yet, you see a page of suggested workflows.
   - If it already has workflows, click **New workflow**.
2. In the search box, type `simple`. Find **Simple workflow** (by GitHub Actions) and click **Configure**.
3. The editor opens a file under `.github/workflows/`. Workflow files must live in this folder. In the file name box, rename `blank.yml` to `simple.yml`.
4. Read the file before you commit it:
   - `on:` lists the events that trigger it: a push to `main`, a pull request to `main`, and `workflow_dispatch`, which adds a manual **Run workflow** button.
   - `jobs:` contains one job, `build`, which runs on a GitHub-hosted `ubuntu-latest` runner.
   - The first step **uses** an action (`actions/checkout`), reusable code that checks out your repository.
   - The next two steps **run** shell commands with `echo`.
   - The `actions/checkout` version in the template may be newer than the one in the fallback below. Keep what the template gives you.
5. Click **Commit changes...**, keep the message (or type `Add simple workflow`), select **Commit directly to the `main` branch**, and click **Commit changes**.

**Fallback:** if you cannot find the template, choose **Code** > **Add file > Create new file**, name it `.github/workflows/simple.yml`, paste this YAML and commit it directly to `main`:

```yaml
name: CI

on:
  push:
    branches: [ "main" ]
  pull_request:
    branches: [ "main" ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Run a one-line script
        run: echo Hello, world!

      - name: Run a multi-line script
        run: |
          echo Add other actions to build,
          echo test, and deploy your project.
```

## Read the run

6. Click the **Actions** tab again. In the left sidebar, a workflow named **CI** appears. Its first run is listed with your commit message, because your commit was a push to `main`.
7. Click the run, then the **build** job.
8. Expand the steps:
   - **Set up job** shows details of the runner.
   - **Run a one-line script** prints `Hello, world!`.
   - **Run a multi-line script** prints two lines about adding actions to build, test and deploy.
9. Wait until the run shows a green check mark.
10. Optional: in the left sidebar click **CI**, then **Run workflow** > **Run workflow** to start a manual run through `workflow_dispatch`.

**Check your work**

**Actions > CI** shows a run with a green check mark, and its **build** job prints `Hello, world!`. The file `.github/workflows/simple.yml` is on `main`.

**Clean up**

Nothing to delete. Keep the workflow file: a later lab in this section asks Copilot to explain it, and it runs again on every push to `main`. Workflow runs in a public repository do not need cleaning up.
