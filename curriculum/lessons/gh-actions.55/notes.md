# Troubleshooting custom actions: exit codes, metadata errors and debug output

Your workflow calls a custom action and the step shows a green tick. But the action hit an error, and nothing was deployed. Or the run stops while it is still setting up the job, with a message that the action cannot be found. Both problems are common, and each has a short list of causes.

This page covers four things:

- how an action reports failure
- the metadata mistakes that break an action
- why an action is not found
- how to get debug output from inside an action

## How an action reports success or failure

The runner judges a step by one number: the **exit code** of the process that ran it.

- Exit code `0` means success.
- Any other code means failure, and the step turns red.

The rule is the same for JavaScript actions and Docker container actions. For a JavaScript action, it is the exit code of the Node process. For a Docker action, it is the exit code of the container's entrypoint.

A green step that hid an error usually means one thing. Your code caught the error, printed it, and then exited with `0`. In a shell entrypoint, the same thing happens when a command fails in the middle but the last command succeeds. Add `set -e`, or call `exit 1` yourself, so the failure reaches the runner.

## core.setFailed vs throwing an error

In a JavaScript action built with the `@actions/core` toolkit package, you have two ways to fail.

| | `core.setFailed(message)` | Uncaught error |
|---|---|---|
| What you see | An error annotation with your message | A stack trace in the log |
| Exit code | Set to 1 | Non-zero |
| Execution | Your code keeps running | Stops where the error was thrown |

Both fail the step. `core.setFailed` gives a clear, readable failure on the run page. The usual pattern is to catch errors and report them through it. Your code keeps running after `core.setFailed`, so return straight after it if later code could do harm.

## Common metadata errors

Mistakes in the metadata file, `action.yml`, often fail the step before any of your code runs.

- **Missing `shell`.** In a composite action, every `run` step must set `shell`. Without it, the run fails with an error that the shell property is required.
- **Wrong `runs.using`.** The value must be one the runner supports: `composite`, `docker`, or a current Node runtime such as `node24`. An old or misspelt value fails at once. Check the metadata syntax documentation for the Node runtimes supported today.
- **Undeclared inputs.** Suppose a workflow passes an input the action does not declare, for example a typo in its name. You only get a warning about an unexpected input. The step does not fail, and the real input falls back to its default.
- **Required inputs.** The runner does not stop a run because a `required: true` input is missing. Check it in your code, for example with `core.getInput(name, { required: true })`, which throws an error when the input is empty.

## How inputs reach your action

JavaScript and Docker actions receive inputs as environment variables. The runner uppercases the input name and adds the prefix `INPUT_`. An input called `path` becomes `INPUT_PATH`, and `who-to-greet` becomes `INPUT_WHO-TO-GREET`. `core.getInput` reads these variables for you. A hyphen in a variable name is awkward to read in a shell script, so single-word input names are easier for Docker actions.

Composite actions do not get these variables. Read inputs there with the `inputs` context, for example `${{ inputs.who-to-greet }}`.

## When the action is not found

Sometimes the run fails during job set-up, because the runner cannot download the action. Check three things:

1. **The ref.** The tag, branch or commit SHA after `@` must exist in the action's repository. A `v2` tag that was never pushed means the runner cannot resolve the action.
2. **Private repository access.** Other repositories can use an action in a private repository only if you allow it. In the action's repository, go to **Settings > Actions > General** and use the **Access** section.
3. **Checkout for local actions.** A path like `./.github/actions/build` points into the workspace. The workspace is empty until `actions/checkout` runs, so put checkout first.

## Getting debug output

- In JavaScript, `core.debug('message')` writes a debug message. From a shell, print `::debug::message`.
- Debug messages stay hidden in normal runs, so they are safe to leave in. They appear only when step debug logging is on.
- To turn it on, set a repository secret or variable named `ACTIONS_STEP_DEBUG` to `true`.
- For a single run, choose **Re-run jobs** and tick **Enable debug logging**.
- `ACTIONS_RUNNER_DEBUG` is a different switch. It turns on the runner's own diagnostic logs, not your action's debug messages.

## Worked example

This JavaScript action reads a required input, writes a debug line, sets an output and fails cleanly. The file uses ES module syntax, so its `package.json` needs `"type": "module"`. Bundle the code with its dependencies and point `runs.main` at the bundled file.

```javascript
import * as core from '@actions/core';

async function run() {
  try {
    const name = core.getInput('who-to-greet', { required: true });
    core.debug(`Input received: ${name}`);
    core.setOutput('greeting', `Hello ${name}`);
  } catch (error) {
    core.setFailed(error.message);
  }
}

run();
```

A Docker action's entrypoint follows the same rule. Here, `set -e` and an explicit `exit 1` make sure a failure reaches the runner:

```sh
#!/bin/sh -l
set -e

echo "::debug::Checking file $INPUT_PATH"
if [ ! -f "$INPUT_PATH" ]; then
  echo "::error::File not found: $INPUT_PATH"
  exit 1
fi
echo "Found $INPUT_PATH"
```

## Try it

1. In your free GitHub account, create a public repository named `action-drill` with a README.
2. Add the file `.github/actions/hello/action.yml`. Leave out `shell` on purpose:

```yaml
name: Hello
description: Prints a greeting
inputs:
  who-to-greet:
    description: Who to greet
    required: true
runs:
  using: composite
  steps:
    - run: echo "Hello $WHO"
      env:
        WHO: ${{ inputs.who-to-greet }}
```

3. Add `.github/workflows/drill.yml`. There is no checkout step yet:

```yaml
name: Action drill
on: workflow_dispatch
jobs:
  drill:
    runs-on: ubuntu-latest
    steps:
      - uses: ./.github/actions/hello
        with:
          who-to-greet: Asha
```

4. Go to **Actions > Action drill > Run workflow**. The run fails because no `action.yml` is found at the local path.
5. Add `- uses: actions/checkout@v5` as the first step and run again. Now the run fails with an error that `shell` is required.
6. Add `shell: bash` under the `run` line and run again. The step passes and prints `Hello Asha`.
7. Go to **Settings > Secrets and variables > Actions**, open the **Variables** tab and choose **New repository variable**. Enter Name: `ACTIONS_STEP_DEBUG` and Value: `true`. Run the workflow again and look for the extra debug lines in the log.
8. Clean up: delete the variable. Then go to **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- Exit code `0` is success and any other code is failure, for both JavaScript and Docker actions.
- `core.setFailed` logs an error and sets the exit code to 1. It does not stop your code.
- A composite `run` step without `shell` fails. Composite actions read inputs from the `inputs` context, not from `INPUT_` variables.
- "Action not found" points to the ref, the private repository's Access setting, or a missing checkout before a local action.
- `ACTIONS_STEP_DEBUG` shows `core.debug` output. `ACTIONS_RUNNER_DEBUG` turns on runner diagnostic logs.

## Key terms

- **Exit code**: the number a process returns when it ends. `0` means success.
- **`core.setFailed`**: a toolkit function that logs an error annotation and marks the action as failed.
- **`runs.using`**: the `action.yml` field that names the action type or Node runtime.
- **`INPUT_<NAME>`**: the environment variable that carries an input into a JavaScript or Docker action.
- **Step debug logging**: extra log output, including debug messages, turned on with `ACTIONS_STEP_DEBUG`.
