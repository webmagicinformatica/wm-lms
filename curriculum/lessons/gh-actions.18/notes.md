# Workflow commands: annotations, masking, groups

A lint check fails in your pipeline. You open the run, scroll through hundreds of log lines, and finally find the one line that names the broken file. Workflow commands fix this. They let a step point at the exact file and line, fold noisy output away, and hide values that should never appear in a log.

## What workflow commands are

A workflow command is a specially formatted line that a step writes to standard output, the normal text output of a program. You usually print it with `echo`. The runner, the machine that executes the job, watches the output. When it sees a line in this format, it acts on it instead of just printing it.

The general shape is:

```text
::command parameter1=value1,parameter2=value2::message
```

That is two colons, the command name, optional parameters written as `key=value` and separated by commas, two more colons, then the message.

In a Bash step you write:

```bash
echo "::notice title=Build info::Running on Linux"
```

In a PowerShell step on Windows, you use `Write-Output` instead:

```powershell
Write-Output "::notice title=Build info::Running on Windows"
```

## Annotations: error, warning and notice

Three commands create **annotations**, short messages with a level that GitHub shows outside the raw log:

- `::error::` for problems
- `::warning::` for things to look at
- `::notice::` for information, such as a build number

You can attach an annotation to a place in your code with these parameters:

| Parameter | Meaning |
|---|---|
| `file` | Path of the file, relative to the repository root |
| `line` | Start line |
| `endLine` | End line, to mark a range |
| `col` | Start column |
| `endColumn` | End column |
| `title` | A short title for the annotation |

```bash
echo "::error file=src/app.js,line=30,col=5,title=Lint::Missing return value"
```

Annotations appear on the run summary page. When the run belongs to a pull request and the file is part of the change, the annotation also appears next to that line in the **Files changed** view.

One detail catches many people: **an error annotation does not fail the step**. It is only a message. To fail the step, the script must also exit with a non-zero code, for example `exit 1`.

GitHub limits how many annotations a step and a job can show. Check the current documentation for the numbers.

## Groups

Long setup output buries the lines you care about. Print `::group::` with a title, then `::endgroup::` when you are done. The lines in between fold into one section that you can expand in the log.

```bash
echo "::group::Install dependencies"
npm ci
echo "::endgroup::"
```

## Masking values

Values from the `secrets` context are masked in logs automatically. Masking with `::add-mask::` is for values your workflow creates at run time, such as a token fetched from another service.

```bash
TOKEN="demo-$(date +%s)"
echo "::add-mask::$TOKEN"
echo "Token: $TOKEN"   # the log shows: Token: ***
```

From then on, the runner replaces that exact string with `***` in the log. Keep two limits in mind:

- **Order matters.** Mask the value as soon as you have it, before anything prints it. Lines already written are not changed.
- **A mask only protects the log.** If you write the value to a file or upload it as an artifact, it is not hidden there.

## Debug messages and step debug logging

`::debug::` writes a message that is hidden by default. You can leave detailed tracing in your scripts without cluttering every run.

```bash
echo "::debug::Cache key is $CACHE_KEY"
```

To see debug lines:

- Create a repository secret or variable named `ACTIONS_STEP_DEBUG` with the value `true`. Many actions also print extra detail when it is on.
- Or, for a one-off check, re-run jobs from the run page and tick **Enable debug logging**. It applies to that re-run only.

## Commands versus environment files

Workflow commands are easy to confuse with environment files, the files the runner gives each step through variables such as `GITHUB_OUTPUT`.

| Workflow commands | Environment files |
|---|---|
| Printed to the log with `echo` | Appended to a file the runner provides |
| Annotations, groups, masks, debug messages | Step outputs, environment variables, the path, job summaries |
| Old `::set-output::` form is deprecated | Write to `GITHUB_OUTPUT` instead |

You may still see old examples that print `::set-output::`. That form is deprecated; use the `GITHUB_OUTPUT` file.

## From a JavaScript action

If you write a JavaScript action, the toolkit package `@actions/core` has functions that print these same commands for you: `core.error`, `core.warning`, `core.notice`, `core.startGroup` and `core.endGroup`, `core.setSecret` (masking) and `core.debug`.

## Worked example

This workflow uses every command from this page. Run it by hand from the Actions tab.

```yaml
name: Workflow commands demo
on: workflow_dispatch

jobs:
  demo:
    runs-on: ubuntu-latest
    steps:
      - name: Group some output
        run: |
          echo "::group::Environment details"
          uname -a
          node --version
          echo "::endgroup::"

      - name: Mask a generated value
        run: |
          TOKEN="demo-$(date +%s)"
          echo "::add-mask::$TOKEN"
          echo "Token: $TOKEN"

      - name: Annotate
        run: |
          echo "::notice title=Build info::Running on $RUNNER_OS"
          echo "::warning file=README.md,line=1::Check this heading"
          echo "::debug::Only visible with step debug logging"

      - name: Fail with an error annotation
        run: |
          echo "::error file=README.md,line=1,title=Demo error::This step fails on purpose"
          exit 1
```

What you see:

- The first step shows one folded section called **Environment details**.
- The second step prints `Token: ***`.
- The run summary lists a notice, a warning and an error annotation.
- The debug line is missing until debug logging is on.
- The last step fails because of `exit 1`, not because of the error annotation.

## Try it

1. In a scratch repository of your own that has a `README.md`, create `.github/workflows/commands-demo.yml` with the YAML above and commit it to the default branch.
2. Open the **Actions** tab, select **Workflow commands demo**, choose **Run workflow** and run it.
3. Open the run. Look at the annotations on the summary page, then open each step's log and find the folded group and the `***`.
4. Choose **Re-run jobs**, then **Re-run all jobs**, tick **Enable debug logging** and run again. Find the debug line in the **Annotate** step.
5. Remove `exit 1` from the last step, commit, and run again. The error annotation still shows, but the run is green.
6. Clean up: delete `commands-demo.yml`, or delete the scratch repository if you made one for this.

## Exam tips

- `::error::` creates an annotation but does not fail the step. A non-zero exit code fails it.
- Use `::add-mask::` (or `core.setSecret` in a JavaScript action) for values created at run time; secrets are already masked. Mask before printing.
- Debug lines appear when the secret or variable `ACTIONS_STEP_DEBUG` is `true`, or after a re-run with debug logging enabled.
- `::set-output::` is deprecated. Outputs go to the `GITHUB_OUTPUT` environment file.
- Know the `@actions/core` equivalents: `error`, `warning`, `notice`, `startGroup`, `endGroup`, `setSecret`, `debug`.

## Key terms

- **Workflow command**: a line in the format `::command params::message` that a step prints and the runner acts on.
- **Annotation**: an error, warning or notice shown on the run summary and, for changed files, in a pull request diff.
- **Mask**: a rule that replaces a value with `***` in the log.
- **Log group**: lines between `::group::` and `::endgroup::`, shown as one folded section.
- **Step debug logging**: extra log output turned on by `ACTIONS_STEP_DEBUG` or a debug re-run.
- **Environment file**: a file such as `GITHUB_OUTPUT` that a step appends to, used for outputs, variables and summaries.
