# Variables and environment: env, configuration variables (vars) and defaults

Imagine the same region name appears in five workflow files. Next month it changes, and you have to find and edit every copy. Or a teammate asks why a value is `debug` in one step and `info` in another. Both problems come down to one question: where does a value in your workflow come from?

GitHub Actions gives you three main sources of plain-text values. Secrets handle the sensitive ones.

## Three sources of values

| Source | Where it is defined | How you read it |
|---|---|---|
| `env` | In the workflow file, at workflow, job or step level | `$NAME` in the shell, `${{ env.NAME }}` in expressions |
| Configuration variables (`vars`) | In settings, at organization, repository or environment level | `${{ vars.NAME }}` |
| Default environment variables | Set by the runner on every job | `$GITHUB_SHA` and similar, in the shell |

Secrets work alongside these, but they are encrypted and masked in logs. Use secrets for passwords, keys and tokens. Everything on this page is plain text.

## `env`: workflow, job and step levels

The `env` key holds name and value pairs. They become environment variables for your steps. You can put `env` in three places:

- **Workflow level** (top of the file): available to every job and every step.
- **Job level** (under `jobs.<job_id>`): available to every step in that job.
- **Step level** (under one step): available to that step only.

When the same name is set at more than one level, the most specific one wins. A step value overrides a job value, and a job value overrides a workflow value.

Inside a `run` step, the shell reads the value like any environment variable: `$LOG_LEVEL` in bash, or `$env:LOG_LEVEL` in PowerShell. In an expression, you write `${{ env.LOG_LEVEL }}`.

The `env` context is not available everywhere. For example, a job-level `if:` cannot read it, although it can read `vars`. When an expression returns nothing, check the context availability table in the GitHub Actions documentation.

To set an environment value in one step for later steps in the same job, you write to the `GITHUB_ENV` file. That is covered with step and job outputs.

## Configuration variables: `vars`

Configuration variables live outside the workflow file. You create them under **Settings > Secrets and variables > Actions**, on the **Variables** tab, at one of three levels:

- **Organization**: shared with all repositories, private repositories only, or selected repositories (the access policy).
- **Repository**: available to every workflow in that repository.
- **Environment**: available only to a job that references that environment with `environment:`.

You read them with the `vars` context, for example `${{ vars.DEPLOY_REGION }}`. If a variable is not set, the expression returns an empty string. The workflow does not fail because of that, so check for empty values when they matter.

When the same name exists at several levels, the lowest level wins: environment beats repository, and repository beats organization.

Variables are **not masked** in logs, so never store a password or key in one. Because a team can change them in settings without a commit, they suit values such as a region name, a feature switch or a default tool version. Naming rules, and limits on how many variables you can create and how large they can be, are in the documentation; check it for current values.

You can also manage variables with the GitHub CLI:

```bash
gh variable set DEPLOY_REGION --body "example-region"
gh variable set DEPLOY_REGION --org my-org --visibility selected --repos octo-app --body "example-region"
gh variable list
```

## Default environment variables

The runner sets a group of default environment variables on every job. Common ones are:

- `GITHUB_SHA`: the commit being built.
- `GITHUB_REF`: the branch or tag reference.
- `GITHUB_REPOSITORY`: the owner and repository name, such as `my-org/octo-app`.
- `GITHUB_WORKSPACE`: the default working folder, where the checkout action puts your code.
- `RUNNER_OS`: the operating system of the runner.
- `CI`: always `true`.

You read these in the shell. They are not part of the `env` context, so in an expression you use the matching context instead, such as `${{ github.sha }}` or `${{ runner.os }}`. You cannot overwrite variables whose names start with `GITHUB_` or `RUNNER_`, so give your own variables other names.

Do not confuse these with the `defaults:` key. `defaults.run` sets the default `shell` and `working-directory` for `run` steps; it does not hold variables.

## A worked example

```yaml
name: Variables demo
on: workflow_dispatch

env:
  APP_NAME: octo-app
  LOG_LEVEL: info

jobs:
  show:
    runs-on: ubuntu-latest
    env:
      LOG_LEVEL: debug
    steps:
      - name: Print values
        env:
          REGION: ${{ vars.DEPLOY_REGION }}
        run: |
          echo "App: $APP_NAME"
          echo "Log level: $LOG_LEVEL"
          echo "Region: $REGION"
          echo "Commit: $GITHUB_SHA"
          echo "Runner OS: $RUNNER_OS"
```

Run it and the step prints:

- `App: octo-app`, from the workflow level.
- `Log level: debug`, because the job value overrides the workflow value `info`.
- `Region:` followed by the repository variable's value, or nothing if it is unset.
- The full commit hash, and `Linux` for the runner.

## Choosing between `env` and `vars`

- Use `env` when a value belongs to one workflow and changing it should go through a commit and a review.
- Use `vars` when many workflows or repositories share a value, or it changes per environment, and you want to update it in one place.
- Combine them: read `vars` at job or step level and pass the value into `env` so the shell can use it, as the example does with `REGION`.

## Try it

1. In a repository you own, open **Settings > Secrets and variables > Actions**, select the **Variables** tab, then **New repository variable**. Name: `DEPLOY_REGION`. Value: `example-region`. Select **Add variable**.
2. Select **Code > Add file > Create new file**. Name it `.github/workflows/variables-demo.yml`, paste the worked example and commit to your default branch.
3. Open the **Actions** tab, select **Variables demo**, then **Run workflow**.
4. Open the run and expand **Print values**. You should see `octo-app`, `debug`, `example-region`, a long commit hash and `Linux`.
5. Delete the variable and run the workflow again. The `Region:` line is now blank.
6. Clean up: delete `.github/workflows/variables-demo.yml`, and the variable if it still exists (`gh variable delete DEPLOY_REGION`).

## Exam tips

- `env` precedence: step beats job, and job beats workflow.
- `vars` precedence: environment beats repository, and repository beats organization. Environment variables only reach a job that sets `environment:`.
- Configuration variables are plain text and not masked. A question about passwords or tokens points to secrets, not `vars`.
- Default variables such as `GITHUB_SHA` are read in the shell; in expressions use `github.sha` or `runner.os`. You cannot overwrite `GITHUB_` or `RUNNER_` names.
- Organization variables can be limited to selected repositories through their access policy.

## Key terms

- **`env`**: name and value pairs in the workflow file that become environment variables for steps.
- **Configuration variable**: a plain-text value stored in organization, repository or environment settings, read with `vars`.
- **`vars` context**: the expression context that holds configuration variables.
- **Default environment variable**: a variable the runner sets on every job, such as `GITHUB_SHA`.
- **Access policy**: the setting that decides which repositories can use an organization variable.
