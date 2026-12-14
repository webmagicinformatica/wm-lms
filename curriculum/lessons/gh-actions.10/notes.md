# Expressions and conditions: ${{ }}, if, status functions

Your tests fail, and you want one step to tell the team. That step should run only when something fails. Another step should clean up temporary files every time, whatever happened. How do you tell each step when to run? You write an **expression** in an `if:` condition.

## What an expression is

An expression is a small piece of logic that GitHub Actions evaluates while it processes your workflow. You write it inside `${{` and `}}`, and the whole thing is replaced by its result.

```yaml
env:
  BRANCH: ${{ github.ref_name }}
```

Expressions can read **contexts** (such as `github`, `env`, `inputs`, `needs` and `steps`) and **literals**:

- booleans: `true`, `false`
- `null`
- numbers: `42`, `3.5`
- strings in single quotes: `'main'` (write two single quotes to include one, `'it''s'`)

In a condition, these values count as false (they are "falsy"): `false`, `0`, `''` (an empty string) and `null`. Everything else counts as true.

## Operators

| Operator | Meaning |
|---|---|
| `==`, `!=` | equal, not equal |
| `<`, `<=`, `>`, `>=` | comparisons |
| `&&`, `\|\|` | and, or |
| `!` | not |
| `( )` | grouping |
| `.` and `[ ]` | property access, for example `github.event.pull_request` |

Two behaviours surprise people:

- **String comparisons ignore case.** `'main' == 'MAIN'` is true.
- **Types are converted loosely** when the two sides differ. Compare values of the same type when you can.

A common pattern picks one of two values: `github.ref_name == 'main' && 'production' || 'staging'`. It works like a choice, but only when the middle value is not falsy. If it were `''`, you would always get the last value.

## Functions you'll use most

| Function | What it does | Example |
|---|---|---|
| `contains(search, item)` | true if a string holds a substring, or an array holds an item | `contains(github.event.pull_request.labels.*.name, 'deploy')` |
| `startsWith(text, value)` | true if the text begins with the value (`endsWith` checks the end) | `startsWith(github.ref, 'refs/heads/feature/')` |
| `format(template, ...)` | fills `{0}`, `{1}` placeholders with values | `format('{0}-{1}', runner.os, github.sha)` |
| `fromJSON(text)` | turns a JSON string into a real value: boolean, number, object or array | `fromJSON(needs.setup.outputs.matrix)` |
| `hashFiles(pattern)` | returns a SHA-256 hash of the matching files, or an empty string if none match | `hashFiles('**/package-lock.json')` |

`contains`, `startsWith` and `endsWith` also ignore case. `hashFiles` reads files in the workspace on the runner, so you use it in steps. If one byte of a lock file changes, its hash changes, which is why it is so common in cache keys. `toJSON` does the opposite of `fromJSON` and is handy for printing a context while debugging.

## Status check functions

These functions look at what happened earlier in the job (in a step condition) or in the jobs this job needs (in a job condition).

| Function | True when |
|---|---|
| `success()` | no earlier step or needed job has failed or been cancelled |
| `failure()` | an earlier step, or a job this job needs, has failed |
| `always()` | every time, even after a failure or a cancellation |
| `cancelled()` | the run was cancelled |

`success()` is the default. If your `if:` contains no status function, GitHub treats it as `success() && <your condition>`. So a step with `if: github.ref_name == 'main'` is still skipped after an earlier step fails. To run after a failure, you must include `failure()` or `always()`.

Use `always()` for clean-up that must run. If a step should run after success or failure but not after a cancellation, use `if: ${{ !cancelled() }}`.

## Writing `if:` conditions

The value of `if:` is always treated as an expression, so you can leave out `${{ }}`:

```yaml
if: github.event_name == 'push' && github.ref_name == 'main'
```

There is one exception. If the condition starts with `!`, wrap it in `${{ }}` or quote it, because YAML gives that character its own meaning. Also keep the whole condition inside one pair of braces. Text outside the braces turns the value into a non-empty string, which counts as true.

## When expressions are evaluated

Not every expression is evaluated at the same moment.

| Before the job starts | Just before a step runs |
|---|---|
| `runs-on`, `strategy`, job-level `if` | step `if`, `run`, `with`, step `env` |
| GitHub is still planning the run | evaluated on the runner |
| no `steps` context yet | `steps` context and `hashFiles()` available |

So a job-level setting cannot read the `steps` context: no step has run yet. The documentation has a "Context availability" table listing which contexts and functions each workflow key can use. Check it when an expression fails with an unrecognised name.

In a `run:` script, the expression result is pasted into the script text before the shell starts. That is why putting untrusted input there is risky, as you'll see when we look at script injection.

## Worked example

```yaml
steps:
  - uses: actions/checkout@v5
  - run: npm test

  - name: Preview for feature branches
    if: startsWith(github.head_ref, 'feature/')
    run: ./deploy-preview.sh

  - name: Tell the team
    if: failure()
    run: echo "Tests failed on ${{ github.ref_name }}"

  - name: Clean up
    if: always()
    run: rm -rf ./tmp
```

- When tests pass on a pull request from `feature/login`, the preview runs, the message is skipped and clean-up runs.
- When tests fail, the preview is skipped (implied `success()`), the message runs and clean-up runs.

## Try it

1. In a test repository you own, create `.github/workflows/conditions.yml` with this content and commit it to the default branch:

```yaml
name: Conditions demo
on:
  workflow_dispatch:
    inputs:
      fail:
        description: Make the test step fail
        type: boolean
        default: false

jobs:
  demo:
    runs-on: ubuntu-latest
    steps:
      - name: Test
        run: |
          echo "Running tests"
          if [ "${{ inputs.fail }}" = "true" ]; then exit 1; fi
      - name: Only on success
        run: echo "All good"
      - name: Only on failure
        if: failure()
        run: echo "Tests failed on ${{ github.ref_name }}"
      - name: Always
        if: always()
        run: echo "Clean-up runs every time"
```

2. Go to **Actions > Conditions demo > Run workflow**, leave **fail** unticked and run it. "Only on failure" shows as skipped.
3. Run it again with **fail** ticked. "Only on success" is skipped, and "Only on failure" and "Always" run.
4. Clean up: delete `conditions.yml`, or delete the test repository.

## Exam tips

- A condition with no status function gets an implied `success()`. Expect questions where a notify step "never runs" after a failure.
- Know the four status functions: `failure()` for failure handling, `always()` for clean-up, `cancelled()` for cancellations.
- `if:` may omit `${{ }}`, except when the condition starts with `!`.
- `hashFiles` on a lock file is the standard way to build a cache key. `fromJSON` turns a string output into a matrix or boolean.
- String comparisons and `contains` ignore case.

## Key terms

- **Expression**: logic inside `${{ }}` that is replaced by its result.
- **Literal**: a fixed value written directly, such as `true`, `42` or `'main'`.
- **Falsy**: a value that counts as false: `false`, `0`, `''`, `null`.
- **Status check function**: `success()`, `failure()`, `always()` or `cancelled()`.
- **Context availability**: which contexts and functions a workflow key can use, depending on when it is evaluated.
