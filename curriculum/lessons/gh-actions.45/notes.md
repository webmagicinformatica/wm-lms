# Diagnosing failed runs: logs, debug logging and re-runs

A pull request shows a red X next to your workflow. You open the log and find thousands of lines. The last line says `Error: Process completed with exit code 1.` That line tells you a command failed. It does not tell you why.

This lesson gives you a short routine for going from a red X to the cause: read the logs in the right order, switch on extra detail when you need it, and re-run in a way that tells you something new.

## Read the logs top-down

Most people scroll straight to the bottom of the log. That is usually the least useful place. Work from the top down instead:

1. **Run summary.** The run page shows the job graph and a list of annotations. The graph tells you which job failed and which jobs were skipped because of it. Annotations collect errors and warnings in one place.
2. **Failed job.** Open it. GitHub expands the failed step for you.
3. **Failed step.** Look for the **first** error message in the step, not the last line. Errors that come later are often consequences of the first one. Fix the first and the rest may disappear.

A few other places help:

- **Set up job.** The first step of every job lists the runner image and the permissions the `GITHUB_TOKEN` received for that job. This is where you confirm a permissions problem.
- **Search.** The log view has a search box.
- **Log archive.** Use the menu in the top-right corner of the log view and choose **Download log archive** to search the full logs on your own machine.
- **CLI.** `gh run view <run-id> --log-failed` prints only the logs of the steps that failed.

## Switch on more detail: debug logging

When the normal log is not enough, there are two switches. They do different things.

| | Step debug logging | Runner diagnostic logging |
|---|---|---|
| Name | `ACTIONS_STEP_DEBUG` | `ACTIONS_RUNNER_DEBUG` |
| Value | `true` | `true` |
| What you get | Extra debug lines from each step and action, shown as `##[debug]` | Two extra log files: the runner process log and the worker process log |
| Where it appears | In the step logs | In the downloadable log archive |

To turn one on for every run in a repository, go to **Settings > Secrets and variables > Actions**, open the **Variables** tab and choose **New repository variable**. Name: `ACTIONS_STEP_DEBUG`, Value: `true`. You can also create it as a secret. If both a secret and a variable exist, the secret wins.

Secrets are still masked in debug output. Turn the switches off (delete them or set them to `false`) when you are done, because the logs get noisy.

## Re-run with debug logging

Often you only want extra detail for one attempt. On the run page, choose **Re-run jobs**, then **Re-run all jobs** or **Re-run failed jobs**. You can also re-run a single job from its own re-run icon. In the dialog, tick **Enable debug logging**. This turns on both step debug logging and runner diagnostic logging for that re-run only. You don't need any variable.

The CLI does the same:

```bash
gh run list --status failure --limit 5
gh run view 1234567890 --log-failed
gh run rerun 1234567890 --failed --debug
```

Replace `1234567890` with a run ID from the first command.

One important detail: **a re-run uses the same commit SHA and ref as the original run**, so it runs the original workflow file too. If you have committed a fix, re-running the old run will not include it. Your commit triggers a new run, so look at that one. Re-runs are for flaky failures, such as a network timeout, or for getting debug output. Re-runs are only available for a limited time after the original run; check the current documentation.

## Common errors and what they look like

| What you see | Likely cause | Fix |
|---|---|---|
| `Resource not accessible by integration`, often with HTTP 403 | The `GITHUB_TOKEN` lacks a permission | Add the scope in a `permissions:` block; confirm in **Set up job** |
| A step fails because a value is empty | A secret is not set, is misspelled, or is not available (fork pull requests, or a reusable workflow it was not passed to) | Check the name and where it is defined. An unset secret becomes an empty string, so nothing fails until a step uses it |
| The run fails at once with **Invalid workflow file** and no jobs start | YAML indentation or an unknown key | Fix the file at the line reported; use an editor with workflow validation |
| An error that a job depends on an unknown job, or a job shows as skipped | A `needs` entry is misspelled, or a job it needs failed | Match job IDs exactly. Downstream jobs are skipped when a needed job fails, unless they use `if: always()` |

## Worked example

A job posts a comment on each pull request, and it fails. The first error in the step says `Resource not accessible by integration`. In **Set up job**, the token permissions show pull requests as read only. The fix is a job-level `permissions:` block:

```yaml
name: PR comment
on: pull_request

jobs:
  comment:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
    steps:
      - run: gh pr comment "$PR" --body "Checks started"
        env:
          GH_TOKEN: ${{ github.token }}
          GH_REPO: ${{ github.repository }}
          PR: ${{ github.event.pull_request.number }}
```

You commit the change, and the new run turns green. A pull request from a fork still gets a read-only token, so this fix only helps for branches in the same repository.

## Try it

1. In a test repository you own, create `.github/workflows/debug-demo.yml`:

```yaml
name: Debug demo
on: workflow_dispatch

jobs:
  demo:
    runs-on: ubuntu-latest
    steps:
      - run: echo "::debug::Visible only with step debug logging"
      - run: echo "Value is '$MY_VALUE'" && test -n "$MY_VALUE"
        env:
          MY_VALUE: ${{ secrets.DEMO_VALUE }}
```

2. Go to **Actions > Debug demo > Run workflow** and run it. The second step fails, because the secret `DEMO_VALUE` does not exist and becomes an empty string. The log shows `Value is ''`.
3. Open the run, find the first error in the failed step, and open **Set up job** to see the token permissions.
4. Choose **Re-run jobs > Re-run all jobs**, tick **Enable debug logging**, and confirm. The new attempt shows `##[debug]` lines, including your debug message.
5. Download the log archive and find the runner diagnostic log files.
6. Clean up: delete `debug-demo.yml` (or the whole test repository if you created one for this).

## Exam tips

- `ACTIONS_STEP_DEBUG` adds debug lines to step logs; `ACTIONS_RUNNER_DEBUG` adds runner and worker log files to the log archive.
- **Enable debug logging** on a re-run turns on both, for that re-run only.
- A re-run uses the original commit SHA and ref; a committed fix needs a new run.
- `Resource not accessible by integration` points to missing `GITHUB_TOKEN` permissions.
- An unset secret is an empty string, not an error at the point you reference it.

## Key terms

- **Annotation**: an error, warning or notice listed on the run summary.
- **Step debug logging**: extra `##[debug]` output, enabled by `ACTIONS_STEP_DEBUG`.
- **Runner diagnostic logging**: runner and worker process logs, enabled by `ACTIONS_RUNNER_DEBUG`.
- **Re-run**: running jobs again with the same commit and ref as the original run.
- **Log archive**: a downloadable file with all logs for a run.
