# Rapid review, domains 1 and 2: the traps

You read a question, two options look almost the same, and both seem right. In the authoring and troubleshooting domains of GH-200, that is often deliberate. The wrong option is usually a real feature used in the wrong place. This review collects the traps that catch candidates most often, so you can spot the one word that decides the answer.

## How to use this review

Each section below covers one trap: the look-alike options and the rule that separates them. Read the rule, cover it, then try to say it from memory. If a rule feels new, go back to the lesson on that topic before your next mock test.

## Trap: filters and activity types that look alike

- For one event, you can't use `branches` and `branches-ignore` together. The same applies to `paths` with `paths-ignore`, and to `tags` with `tags-ignore`. To include and exclude in one list, use `branches` with a negative pattern instead. A negative pattern is one that starts with an exclamation mark.
- When an event has both `branches` and `paths`, the workflow runs only when **both** match.
- Path filters are not evaluated when you push a tag, so a `paths` filter will not stop a tag run.
- `pull_request` with no `types` runs on `opened`, `synchronize` and `reopened`. To run when a pull request closes, add `closed`. A closed pull request is not always merged, so check `github.event.pull_request.merged`.
- `pull_request_target` runs in the context of the base branch, with access to secrets and a write token. It must not check out and run untrusted pull request code.

```yaml
on:
  push:
    branches: [main]
    paths:
      - 'src/**'
  pull_request:
    types: [opened, synchronize, reopened, closed]
```

With this block, a push to `main` that changes only `README.md` starts no run.

## Trap: `if:` and status functions

- GitHub always evaluates `if:` as an expression, so the `${{ }}` wrapper is optional there.
- The exception: a condition that starts with the not operator must be wrapped in `${{ }}`, because YAML treats that character as special.
- If a condition has no status function, GitHub adds `success()` for you. After a failed step, a step with `if: github.ref == 'refs/heads/main'` is skipped, even on `main`.
- `failure()` is true when an earlier step has failed (for a job, when a job it needs has failed). `always()` is true even when the run is cancelled. `cancelled()` is true only after a cancel.
- To run whether earlier steps passed or failed, but not after a cancel, use `success() || failure()`.
- Strings inside expressions use single quotes.

```yaml
steps:
  - name: Test
    run: npm test

  - name: Deploy on main
    if: github.ref == 'refs/heads/main'
    run: ./deploy.sh

  - name: Notify on failure
    if: failure()
    run: echo "Tests failed"

  - name: Always summarise
    if: success() || failure()
    run: echo "Done" >> "$GITHUB_STEP_SUMMARY"
```

If `npm test` fails, the deploy step is skipped, and the notify and summary steps run.

## Trap: outputs, GITHUB_ENV, artifacts and caches

| Mechanism | How you write it | Where it reaches |
|---|---|---|
| Step output | `echo "version=1.2.0" >> "$GITHUB_OUTPUT"` | Later steps in the same job, through `steps.<id>.outputs.<name>` |
| Job output | Declared under the job's `outputs:` | Jobs that `needs` it, through `needs.<job>.outputs.<name>` |
| `GITHUB_ENV` | `echo "MODE=ci" >> "$GITHUB_ENV"` | Later steps in the same job, not the step that writes it |
| Artifact | An upload artifact step | Other jobs in the run, and downloads after the run |
| Cache | `actions/cache` or a `setup-*` action | Later runs, when the key matches |

Clue words help. "Keep a report" or "download later" points to an artifact. "Faster installs" points to a cache. Forgetting the job-level `outputs:` declaration is a classic wrong answer.

## Trap: defaults and debug switches

- Artifacts are kept for **90 days** by default. Set `retention-days` on the upload, or a shorter retention in repository or organization settings.
- The default job timeout is **360 minutes**. Set `timeout-minutes` to stop a job sooner.
- Set `ACTIONS_STEP_DEBUG` to `true`, as a secret or a variable, for step debug logging.
- Set `ACTIONS_RUNNER_DEBUG` to `true` for runner diagnostic logs.
- When you re-run, you can tick **Enable debug logging** instead of setting a variable.

## Trap: re-run, disable or delete

- **Re-run all jobs** repeats the whole run.
- **Re-run failed jobs** repeats the failed jobs and any jobs that depend on them.
- Re-running a single job also re-runs its dependents.
- A re-run uses the same commit and ref as the original run.
- From the terminal, `gh run rerun 1234567890 --failed` does the same as the button. Add `--debug` for debug logging.
- **Disable** a workflow to pause it: the file and history stay, and no new runs start (`gh workflow disable ci.yml`).
- **Deleting the workflow file** also stops new runs, but its old runs stay in the history until you delete them.
- In a public repository, a scheduled workflow is disabled automatically after 60 days with no repository activity.

## Trap: starter, reusable or composite

| | Starter workflow | Reusable workflow | Composite action |
|---|---|---|---|
| How it is used | Copied into a new repository | Called at the job level with `uses:` | Called as a step with `uses:` |
| What defines it | Template in `workflow-templates/` | `on: workflow_call` | `action.yml` with `using: composite` |
| Contains | A whole workflow | One or more jobs, with their own runners and secrets | Steps that run in the caller's job and runner |
| Updates | Later changes do not reach copies | Callers on a moving ref get fixes | Callers on a moving ref get fixes |

## Worked example: one scenario, one deciding phrase

"Your platform team wants every repository to run the same three-job pipeline. Fixes must reach all repositories without editing each one."

- "Three-job" rules out a composite action, which holds only steps.
- "Fixes must reach" rules out a starter workflow, which is a one-time copy.
- The answer is a reusable workflow, called by a moving ref.

## Try it

1. In your practice repository, on the default branch `main`, create `.github/workflows/traps.yml`:

```yaml
name: Trap check
on: workflow_dispatch
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - name: Fail on purpose
        run: exit 1
      - name: Main only
        if: github.ref == 'refs/heads/main'
        run: echo "Main only step ran"
      - name: Report either way
        if: success() || failure()
        run: echo "Report step ran"
```

2. Open **Actions**, select **Trap check** and choose **Run workflow**.
3. Open the run. You should see **Fail on purpose** fail, **Main only** skipped (the implicit `success()`), and **Report either way** run.
4. Choose **Re-run jobs > Re-run failed jobs**, tick **Enable debug logging**, and compare the log detail with the first attempt.
5. Clean up: delete `.github/workflows/traps.yml`, then in the run list open the run's **...** menu and choose **Delete workflow run**.

## Exam tips

- A step that "should run on main" after a failing step is skipped: remember the implicit `success()`.
- Read every filter in the `on:` block. `branches` and `paths` must both match, and an include filter can't sit next to its `-ignore` form.
- Files kept after the run mean artifact; speed across runs means cache; small values mean outputs.
- "Pause" in a question means disable, not delete.
- "Same jobs in every repository, with central fixes" points to a reusable workflow.

## Key terms

- **Activity type**: the kind of change within an event, such as `opened` or `closed`.
- **Status function**: `success()`, `failure()`, `always()` or `cancelled()` in an `if:`.
- **Job output**: a value a job declares so that jobs which `needs` it can read it.
- **Artifact**: files saved from a run, kept for 90 days by default.
- **Cache**: saved dependencies restored in later runs by key.
- **Starter workflow**: a workflow template copied into a repository.
- **Reusable workflow**: a workflow with `on: workflow_call`, called as a job.
- **Composite action**: an action made of steps, called as one step.
