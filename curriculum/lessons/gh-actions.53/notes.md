# Step and job control: continue-on-error, timeout-minutes, shells and exit codes

A test step fails, yet the job shows a green check. Another job hangs for hours before anyone notices. Both problems come from a few small settings on steps and jobs. Once you know how exit codes, shells, `continue-on-error` and `timeout-minutes` work together, you can predict whether a step, a job and the whole run pass or fail. You can also change that result on purpose.

## Exit codes decide pass or fail

Every `run:` step is a script, and every script ends with a number called an **exit code**.

- Exit code `0` means success.
- Any other number (a **non-zero** exit code) marks the step as failed.
- By default, a failed step stops the job. Later steps are skipped unless they use a status condition such as `if: always()`.
- A failed job fails the workflow run, and jobs that `need` it do not run.

The same rule applies to the steps inside your own actions. If a command exits with a non-zero code, the step fails.

## The default shell and the pipefail trap

The `shell:` key decides which program runs your script. GitHub writes the script to a temporary file and runs a command that includes `{0}`, which is replaced by the path to that file.

| `shell:` value | Command GitHub runs | Notes |
|---|---|---|
| not set (Linux, macOS) | `bash -e {0}` | Falls back to `sh` if bash is missing |
| `bash` | `bash --noprofile --norc -eo pipefail {0}` | Written out explicitly |
| `sh` | `sh -e {0}` | |
| `pwsh` | `pwsh -command ". '{0}'"` | PowerShell; the default on Windows |
| `python` | `python {0}` | Runs the script as Python |
| custom, for example `perl {0}` | Your template | Must include `{0}` |

The `-e` option stops the script at the first command that fails. The trap is `pipefail`. Only explicit `shell: bash` adds `-o pipefail`. Without it, a pipe reports the exit code of its **last** command only. So with the default shell, `npm test | tee test.log` passes even when the tests fail, because `tee` succeeds. With `shell: bash`, the pipe fails if any part fails.

On Windows runners the default is `pwsh`. It is set to stop on errors and returns the last exit code. Windows runners also accept `powershell` and `cmd`.

```yaml
- name: Python step
  shell: python
  run: print("hello from python")

- name: Custom shell template
  shell: perl {0}
  run: print "hello from perl\n";
```

## Working directory

To run a step in a subfolder, set `working-directory` on the step. To apply a shell or folder to every `run:` step, set them once under `defaults.run`, at workflow or job level. These defaults apply only to `run:` steps, not to steps that `uses:` an action. The folder must exist when the step runs.

```yaml
defaults:
  run:
    shell: bash
    working-directory: ./app
```

## continue-on-error

Sometimes a failure is expected, for example an experimental check.

- **Step level:** when the step fails, the job carries on and can still succeed.
- **Job level:** when the job fails, the workflow run does not fail because of it.

Think of a smoke alarm with a hush button. The alarm still sounds: the failed step keeps its failure icon and error annotation in the log. But the building is not evacuated: the job gets a green check. At job level, the job still shows as failed in the graph, while the run can pass.

`continue-on-error` accepts an expression, so you can allow failure for one matrix entry only:

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    continue-on-error: ${{ matrix.experimental }}
    strategy:
      matrix:
        node: [20, 22]
        experimental: [false]
        include:
          - node: 24
            experimental: true
    steps:
      - run: echo "Testing on Node ${{ matrix.node }}"
```

## timeout-minutes

Every job has a time limit. The default is **360 minutes** (six hours). Set `timeout-minutes` on a job to lower it to something close to how long the job normally takes, so a hung job stops early instead of using hours of runner time. You can also set `timeout-minutes` on a single step. When the limit is reached, the work is stopped and the step or job is not treated as a success. A step stopped by its timeout fails the job, unless that step has `continue-on-error`.

## outcome vs conclusion

Every step with an `id` has two result values in the `steps` context:

- `steps.<id>.outcome`: the result **before** `continue-on-error` is applied.
- `steps.<id>.conclusion`: the result **after** it is applied.

Possible values are `success`, `failure`, `cancelled` and `skipped`. For a failed step with `continue-on-error: true`, the outcome is `failure` and the conclusion is `success`. To react to that hidden failure, check the outcome: `if: steps.piped.outcome == 'failure'`.

## Worked example

```yaml
name: step-control-demo
on: workflow_dispatch

jobs:
  demo:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Pipe with the default shell
        run: false | tee out.txt

      - name: Pipe with explicit bash
        id: piped
        shell: bash
        continue-on-error: true
        run: false | tee out.txt

      - name: Show outcome and conclusion
        run: |
          echo "outcome: ${{ steps.piped.outcome }}"
          echo "conclusion: ${{ steps.piped.conclusion }}"

      - name: Too slow
        timeout-minutes: 1
        run: sleep 120
```

What happens:

1. The job timeout is 10 minutes, far below the default.
2. The first step passes. `false` exits with code 1, but without `pipefail` the pipe reports `tee`, which succeeds.
3. The second step fails because explicit bash adds `pipefail`. `continue-on-error` lets the job go on.
4. The third step prints `outcome: failure` and `conclusion: success`.
5. The last step sleeps for two minutes but has a one-minute timeout. It is stopped, and the job fails there.

## Try it

1. In any repository you own (a public one keeps it inside the free minutes), create `.github/workflows/step-control-demo.yml` with the worked example above and commit it to the default branch.
2. Open the **Actions** tab, choose **step-control-demo** and click **Run workflow**.
3. Open the run. Check that the first step is green and the second step shows a failure while the job keeps running.
4. Expand **Show outcome and conclusion** and read the two values.
5. Wait for **Too slow** to be stopped after about a minute, and read the message in its log.
6. Clean up: delete `.github/workflows/step-control-demo.yml` (and the repository, if you created one only for this).

## Exam tips

- Know the difference between the implicit default `bash -e {0}` and explicit `shell: bash`, which adds `-o pipefail`. A question about a piped command that "passes when it should fail" is testing this.
- With `continue-on-error: true` on a failed step, `outcome` is `failure` and `conclusion` is `success`. Use `outcome` to detect the failure.
- Step-level `continue-on-error` keeps the job going; job-level `continue-on-error` keeps the run from failing.
- The default job timeout is 360 minutes. `timeout-minutes` works at job and step level.
- `defaults.run` sets `shell` and `working-directory` for `run:` steps only, at workflow or job level.

## Key terms

- **Exit code:** the number a command returns when it ends; `0` is success, anything else is failure.
- **pipefail:** a bash option that makes a pipe fail if any command in it fails.
- **Custom shell template:** a `shell:` value with `{0}` where the script file path goes.
- **continue-on-error:** lets a step or job fail without failing the job or run.
- **timeout-minutes:** the maximum time a job or step may run before it is stopped.
- **outcome / conclusion:** a step's result before and after `continue-on-error` is applied.
