# Contexts: github, env, vars, secrets, inputs, needs, matrix, job, steps, runner

A step often needs facts that it did not create. These include the commit being built, the operating system it runs on, a version number that an earlier step worked out, or a value someone typed into a manual run form. GitHub Actions gives you these facts through **contexts**. Once you know which context holds what, and where you can use it, you can find any piece of run metadata.

## What a context is

A context is a named object that GitHub fills in for every workflow run. It holds facts about the run, the event, the job and the machine. You read a context inside an expression, written as `${{ ... }}`, with a dot path:

```yaml
run: echo "Building commit ${{ github.sha }}"
```

Each context is a set of properties. Some are simple strings, such as `github.sha`. Others are deeply nested objects, such as `github.event`, which holds the full payload of the event that started the run.

GitHub works out most context values **before** a step is sent to the runner. That is why you can use them in keys where no shell exists yet, such as a job's `runs-on`.

## The ten contexts

| Context | What it holds | Example |
|---|---|---|
| `github` | The run and the event that started it: repository, ref, commit SHA, actor, event payload | `github.ref`, `github.actor` |
| `env` | Variables set with `env:` at workflow, job or step level; the closest level wins | `env.APP_NAME` |
| `vars` | Configuration variables from repository, organization or environment settings, for values that are not secret | `vars.REGION` |
| `secrets` | Secret values, plus the automatic `GITHUB_TOKEN`; values are masked in logs | `secrets.GITHUB_TOKEN` |
| `inputs` | Values typed into a manual run form, or inputs passed by a caller to a reusable workflow | `inputs.greeting` |
| `needs` | The outputs and the result of each job listed in this job's `needs` | `needs.build.outputs.version` |
| `matrix` | The current combination, in a job with a matrix strategy | `matrix.os` |
| `job` | The job that is running now: its status and any service containers | `job.status` |
| `steps` | Outputs and outcome of earlier steps in the same job that have an `id` | `steps.ver.outputs.version` |
| `runner` | The machine: name, operating system, architecture, a temporary folder | `runner.os`, `runner.temp` |

A few details are worth knowing:

- `needs.<job_id>.result` is `success`, `failure`, `cancelled` or `skipped`.
- `steps.<id>.outcome` is the result before `continue-on-error` is applied, and `steps.<id>.conclusion` is the result after it.
- A value from another job always comes through `needs`. The `steps` context only sees steps in the same job.

## Where each context is available

Not every context is ready everywhere. GitHub publishes a context availability table in the documentation that lists every workflow key and the contexts it can read. The patterns to remember:

- **At the top of a workflow**, in keys such as `run-name`, you can only use `github`, `inputs` and `vars`.
- **In a job-level `if`**, you also get `needs`. You cannot read `env`, `matrix`, `steps` or `runner` there, because the job has not started yet.
- **Inside a step**, almost every context is available. The `steps` context only shows steps that have already run.
- **`secrets` cannot be tested directly in an `if` condition.** Map the secret to an `env` variable first, then test that variable.

When you are unsure, check the context availability table in the official GitHub Actions documentation.

## Contexts vs default environment variables

Many context values also exist as default environment variables on the runner. For example, `github.ref` has a twin called `GITHUB_REF`. The difference is when they are read:

| Context | Default variable |
|---|---|
| `github.ref` | `$GITHUB_REF` |
| Evaluated by GitHub before the step is sent to the runner | Read by the shell while the step runs |
| Works in any key that accepts expressions | Works only inside `run:` scripts |

## Worked example

This workflow runs by hand, on two operating systems. One step writes an output, the next step reads it together with other contexts, and the last step prints the whole `github` context for debugging.

```yaml
name: Context demo

on:
  workflow_dispatch:
    inputs:
      greeting:
        description: Text to print
        type: string
        default: Hello

jobs:
  report:
    strategy:
      matrix:
        os: [ubuntu-latest, windows-latest]
    runs-on: ${{ matrix.os }}
    defaults:
      run:
        shell: bash
    steps:
      - id: ver
        run: echo "version=1.0.${{ github.run_number }}" >> "$GITHUB_OUTPUT"

      - name: Report
        env:
          GREETING: ${{ inputs.greeting }}
          VERSION: ${{ steps.ver.outputs.version }}
        run: echo "$GREETING. Version $VERSION on ${{ runner.os }} for ${{ github.repository }}"

      - name: Dump the github context
        env:
          GITHUB_CONTEXT: ${{ toJSON(github) }}
        run: echo "$GITHUB_CONTEXT"
```

What to notice:

- `runs-on` reads `matrix.os`, so you get two jobs, one per operating system.
- The first step has `id: ver`, so later steps can read `steps.ver.outputs.version`.
- The Report step prints a line such as `Hello. Version 1.0.3 on Linux for my-org/octo-app`, with `Windows` in the other job.
- `defaults.run.shell: bash` makes `$GREETING` work on Windows too.

## Debugging with toJSON, safely

The `toJSON` function turns a whole context into text, so you can see every property it holds. Two rules keep this safe:

1. **Pass the result through `env:`**, as above, rather than pasting `${{ toJSON(github) }}` straight into the script. The `github` context includes the event payload, which can contain text from untrusted users, such as an issue title.
2. **Never dump the `secrets` context.** Masking hides exact secret values, but a value that is changed or split can slip through. Logs can be read by anyone with read access to the repository. The `github` context also includes `github.token`; GitHub masks it, but treat the dump with care.

## Try it

1. Create a new public repository you own, for example `contexts-demo`, with a README. Standard hosted runners are free for public repositories.
2. Add the file `.github/workflows/context-demo.yml` with the workflow above, and commit it to the default branch.
3. Open **Actions > Context demo > Run workflow**, type a greeting and select **Run workflow**.
4. Open each of the two jobs. In the Report step, read the version, operating system and repository.
5. In the dump step, find `sha`, `actor` and `event_name`.
6. Clean up: delete the repository from **Settings > General > Danger Zone > Delete this repository**, or delete the workflow file.

## Exam tips

- Match the value to the context: a matrix value comes from `matrix`, an earlier step's output from `steps.<id>.outputs`, and another job's output from `needs.<job>.outputs`.
- A step must have an `id` before the `steps` context can see it, and the other job must be listed in `needs`.
- A job-level `if` cannot read `env`, `matrix`, `steps` or `runner`. No `if` can read `secrets` directly; map it to `env` first.
- `github.ref` is evaluated by GitHub; `$GITHUB_REF` is read by the shell and only works inside `run:`.
- Dump contexts with `toJSON` through `env:` for debugging, and never dump `secrets`.

## Key terms

- **Context**: a named object of run data, such as `github` or `runner`, read in expressions.
- **Expression**: text inside `${{ }}` that GitHub evaluates.
- **Configuration variable**: a non-secret value stored in settings and read through `vars`.
- **Default environment variable**: a variable such as `GITHUB_REF` that the runner sets for every step.
- **toJSON**: a function that turns a value or a whole context into JSON text.
