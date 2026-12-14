# Step and job outputs with GITHUB_OUTPUT and GITHUB_ENV

You work out a version number in one job, and the next job needs it to tag a build. You `echo` it, the next job runs, and the value is empty. In GitHub Actions, values don't travel on their own. This page shows how a value moves from a step to its job, and then on to the next job.

## Why values get lost

Every step in a job runs as a separate process. A shell variable that you set in one step is gone when that step ends. Jobs are even more separate: each job starts on a fresh runner, so nothing from another job's steps is there.

To keep a value, you append a line to a special file. GitHub creates these files for each step and puts the path of each file in an environment variable. That is why they are called **environment files**. The runner reads them after the step finishes.

## The three environment files

| File | What you write | Who can use it |
|---|---|---|
| `GITHUB_OUTPUT` | `name=value` | Later steps in the same job, as `steps.<id>.outputs.<name>` |
| `GITHUB_ENV` | `NAME=value` | Later steps in the same job, as `$NAME` |
| `GITHUB_PATH` | a folder path | Later steps in the same job; the folder is added to the front of `PATH` |

In Bash, the default shell on Linux and macOS runners:

```bash
echo "app_version=1.4.7" >> "$GITHUB_OUTPUT"
echo "APP_VERSION=1.4.7" >> "$GITHUB_ENV"
echo "$HOME/tools" >> "$GITHUB_PATH"
```

In PowerShell, the default shell on Windows runners:

```powershell
"app_version=1.4.7" >> $env:GITHUB_OUTPUT
"APP_VERSION=1.4.7" >> $env:GITHUB_ENV
```

Three rules apply to all three files:

- The value reaches **later** steps, not the step that writes it.
- It stays **inside the job**. It never crosses into another job.
- You can't overwrite the default variables whose names start with `GITHUB_` or `RUNNER_`.

## GITHUB_ENV or GITHUB_OUTPUT

| `GITHUB_ENV` | `GITHUB_OUTPUT` |
|---|---|
| Makes a plain environment variable | Makes a named step output |
| Read as `$NAME` in a shell | Read through the `steps` context |
| The step needs no `id` | The step must have an `id` |
| Stays inside the job | Can become a job output |

Older workflows used the `::set-output` and `::set-env` workflow commands. They are deprecated, so write to the files instead.

## Job outputs: crossing the job boundary

Getting a value into another job takes four hops:

1. A step with an `id` writes `name=value` to `GITHUB_OUTPUT`.
2. Later steps in the same job can read it as `steps.<id>.outputs.<name>`.
3. The job's `outputs:` block maps that step output to a **job output**.
4. A downstream job lists the first job under `needs:` and reads `needs.<job>.outputs.<name>`.

If you skip a hop, the expression gives you an empty string, not an error. That is why a missing output is easy to overlook.

## Multi-line values

A single `name=value` line breaks at the first newline. For a value with several lines, such as a list of files, use a delimiter block: the name, two less-than signs (`<<`), a delimiter word such as `EOF`, then the value lines, then the delimiter on a line of its own.

```yaml
      - id: files
        run: |
          {
            echo 'file_list<<EOF'
            ls -1
            echo 'EOF'
          } >> "$GITHUB_OUTPUT"
```

The same block works for `GITHUB_ENV`. The delimiter must never appear inside the value. If the content could come from someone else, such as an issue title or a pull request body, generate a random delimiter so nobody can close the block early:

```bash
delimiter="ghadelimiter_$(openssl rand -hex 8)"
{
  echo "file_list<<$delimiter"
  ls -1
  echo "$delimiter"
} >> "$GITHUB_OUTPUT"
```

## Worked example: pass a version number

```yaml
name: Pass a version
on:
  push:
  workflow_dispatch:

jobs:
  version:
    runs-on: ubuntu-latest
    outputs:
      app_version: ${{ steps.ver.outputs.app_version }}
    steps:
      - id: ver
        run: echo "app_version=1.4.${{ github.run_number }}" >> "$GITHUB_OUTPUT"

  build:
    needs: version
    runs-on: ubuntu-latest
    steps:
      - name: Save the version for later steps
        env:
          APP_VERSION: ${{ needs.version.outputs.app_version }}
        run: echo "APP_VERSION=$APP_VERSION" >> "$GITHUB_ENV"
      - name: Add a tools folder to PATH
        run: |
          mkdir -p "$HOME/tools"
          echo "$HOME/tools" >> "$GITHUB_PATH"
      - name: Use them
        run: |
          echo "Building version $APP_VERSION"
          echo "$PATH"
```

The `version` job has one step with the id `ver`. It writes an output called `app_version`, made from `1.4` and the run number. The job's `outputs:` block maps that step output to a job output with the same name, using the `${{ }}` expression syntax. The `build` job says `needs: version`, so it waits for that job to finish and can read its outputs. On run number 7, the log shows `Building version 1.4.7`.

Inside `build`, the first step saves the value with `GITHUB_ENV`, the second adds a folder with `GITHUB_PATH`, and the third step sees both. The value also passes through `env:` before it reaches the shell. For a value you compute yourself, this is a good habit. For anything that could contain user input, it is essential, because it stops the value from being run as part of your script.

## Limits and good habits

- Job outputs are strings, and GitHub sets size limits on them. Check the current documentation for the numbers.
- If a job output contains a secret, the runner redacts it and does not pass it to other jobs.
- Job outputs are for short values. For files, such as a build or a test report, use artifacts.
- Give steps short, meaningful ids. You will type them in expressions.

## Try it

1. In a GitHub repository you own (a new public test repository is fine), select **Add file > Create new file**.
2. Name the file `.github/workflows/outputs-demo.yml`, paste the worked example, and select **Commit changes** to the default branch.
3. Open the **Actions** tab and select the **Pass a version** run that the push started. Open the `build` job and expand the **Use them** step. You should see `Building version 1.4.` followed by the run number, and a `PATH` that starts with `/home/runner/tools`.
4. Edit the file, delete the two `outputs:` lines from the `version` job, and commit. In the new run, the log shows `Building version` with nothing after it, and there is no error.
5. Clean up: open the workflow file, select the **...** menu, then **Delete file**, and commit. Or delete the test repository.

## Exam tips

- A step output needs an `id` on the step. Read it as `steps.<id>.outputs.<name>`.
- To reach another job, map the step output in the job's `outputs:` block and read it with `needs.<job>.outputs.<name>`. The reading job must list the first job under `needs:`.
- `GITHUB_ENV` values reach later steps in the same job only: not the current step and not other jobs.
- `::set-output` and `::set-env` are deprecated. Expect the file-based syntax in correct answers.
- Multi-line values use `name<<DELIMITER`, the lines, then the delimiter alone on a line.

## Key terms

- **Environment file**: a file whose path GitHub puts in a variable such as `GITHUB_OUTPUT`; lines you append are read after the step.
- **Step output**: a named value written to `GITHUB_OUTPUT` by a step with an `id`.
- **Job output**: a value declared in a job's `outputs:` block, readable by jobs that need it.
- **needs context**: holds the outputs and results of the jobs listed under `needs:`.
- **Delimiter**: the word that marks the start and end of a multi-line value.
