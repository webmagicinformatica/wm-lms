# Lab: Fix the quiet faults and turn the pipeline green

**Goal**

You fix the last three faults: a cache key with no hash, an `if:` condition on the wrong step, and a job output that reads a name that does not exist. Two of them hide behind a green tick, so you find them by reading logs, not by looking for red. At the end the pipeline is green and the checklist lists all five causes.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 15 minutes.
- **Cost:** free on a public repository.

**Before you start**

Continue in your `broken-pipeline-lab` repository from **Lab: Debug logging, re-runs and the first two fixes**. The `ACTIONS_STEP_DEBUG` variable is still set to `true`. Edit `ci.yml` and commit to `main` the same way, one fix per commit. Do not open the reference solution at the end until you have finished.

## Fault 3: the bad cache key

1. This fault is quiet: the `test` job is green. Open **test** in any run and expand **Cache npm downloads**. You see one of these:
    - `Cache not found for input keys: npm-Linux-, npm-Linux-` (on the first run)
    - `Cache restored from key: npm-Linux-` (on later runs)
2. Expand **Post Cache npm downloads**. It reads `Cache saved with key: npm-Linux-`.
    - The key ends in a dash and has no hash. `hashFiles` returns an empty string when no file matches its pattern.
    - With a fixed key like this, the cache would never change when the lock file changes.
3. In the `test` job, correct the file name in the key:

    ```yaml
              key: npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
    ```

    Commit with the message `Fix cache key`.
4. In the new run, open **test**:
    - **Cache npm downloads** restores the old entry through `restore-keys`, because `npm-Linux-` matches the prefix.
    - **Post Cache npm downloads** saves a new key that ends in a long hexadecimal hash.
    - On the next run, the full key is an exact hit.
5. Fill row 3 of the checklist:
    - Log line: `Cache saved with key: npm-Linux-`
    - Fix: correct the `hashFiles` pattern.

## Fault 4: the misplaced if:

6. On the latest run's **Summary** page, look at **Annotations**. A notice says "Tests failed? Run npm test on your machine..." even though nothing failed.
7. Open **test**. The **Run tests** step has a grey skipped icon.
8. In the raw log (gear icon > **View raw logs**), search for `Run tests`. The debug lines show the step's condition, `failure()`, evaluating to false. `failure()` is true only after an earlier step has failed. So the tests never run, and the help step runs every time.
9. Move the condition to the help step:

    ```yaml
          - name: Run tests
            run: npm test

          - name: Show test help
            if: failure()
            run: echo "::notice::Tests failed? Run npm test on your machine to see the same error."
    ```

    Commit with the message `Move failure condition to help step`.
10. In the new run:
    - **Run tests** runs, and its output includes a `pass 1` line.
    - **Show test help** is skipped.
    - The notice annotation is gone.
11. Fill row 4 of the checklist:
    - Log line: the skipped **Run tests** step and the debug line where `failure()` evaluated to false.

## Fault 5: the wrong output name

12. `build` is still red. Open the **version** job and expand **Compute version**. The step writes `version=1.0.<run number>` to `GITHUB_OUTPUT`, so the step output is called `version`.
13. Compare this with the job's `outputs` block, which reads `steps.ver.outputs.app_version`. That output does not exist, so the job output is empty. That is why the needs JSON you saw after fixing fault 1 had no usable version.
14. Change the job output to read the real name:

    ```yaml
        outputs:
          version: ${{ steps.ver.outputs.version }}
    ```

    Commit with the message `Fix version output name`.
15. In the new run, all four jobs are green. The **Check the version** step in `build` prints `Building version 1.0.<run number>`.
16. Fill row 5 of the checklist and commit it:
    - Log line: the empty version in the needs JSON, next to the `echo "version=..."` line in **Compute version**.
    - Fix: `steps.ver.outputs.version`.

**Check your work**

You are done when all of these are true:

- The latest **CI** run on the **Actions** tab is green, with `version`, `test`, `build` and `report` all passing.
- `build` prints `Building version 1.0.<run number>`.
- `test` shows **Run tests** running with `pass 1`, and a cache key ending in a hash.
- The latest commit shows the `lab/tests` check.
- `TROUBLESHOOTING.md` lists all five causes. Each row names the job and step, the log line that revealed the fault, and the fix.

## Reference solution (read only after you finish)

The `jobs:` section of the fixed workflow (the `name`, `on` and top-level `permissions` sections are unchanged):

```yaml
jobs:
  version:
    runs-on: ubuntu-latest
    outputs:
      version: ${{ steps.ver.outputs.version }}
    steps:
      - name: Compute version
        id: ver
        run: echo "version=1.0.${{ github.run_number }}" >> "$GITHUB_OUTPUT"

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Cache npm downloads
        uses: actions/cache@v4
        with:
          path: ~/.npm
          key: npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
          restore-keys: |
            npm-${{ runner.os }}-

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Show test help
        if: failure()
        run: echo "::notice::Tests failed? Run npm test on your machine to see the same error."

  build:
    runs-on: ubuntu-latest
    needs: [version, test]
    steps:
      - name: Show the needs context
        env:
          NEEDS_JSON: ${{ toJSON(needs) }}
        run: echo "$NEEDS_JSON"

      - name: Check the version
        env:
          VERSION: ${{ needs.version.outputs.version }}
        run: |
          if [ -z "$VERSION" ]; then
            echo "::error::VERSION is empty. The build cannot continue."
            exit 1
          fi
          echo "Building version $VERSION"

  report:
    runs-on: ubuntu-latest
    needs: test
    permissions:
      statuses: write
    env:
      GH_TOKEN: ${{ github.token }}
    steps:
      - name: Mark the commit as tested
        run: |
          gh api "repos/${{ github.repository }}/statuses/${{ github.sha }}" \
            -f state=success \
            -f context="lab/tests" \
            -f description="Tests passed"
```


**Clean up**

1. Remove the debug variable. Go to **Settings > Secrets and variables > Actions**, open the **Variables** tab, select the delete (trash) icon next to `ACTIONS_STEP_DEBUG`, and confirm. The logs of a public repository are public, so do not leave debug logging on by habit.

   CLI fallback:

   ```bash
   gh variable delete ACTIONS_STEP_DEBUG --repo <your-user>/broken-pipeline-lab
   ```

   The command confirms that the variable was deleted.
2. Optional: keep the repository to review your checklist before the exam. Or delete it under **Settings > General > Danger Zone > Delete this repository**. The `lab/tests` commit statuses cannot be removed on their own. They are harmless and are deleted with the repository.
