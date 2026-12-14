# Lab: Run steps only on main or only on failure

**Goal**

You add two conditional steps to the pipeline: one that runs only on a push to `main`, and a notify step that runs only when something fails. Then you push a broken commit on purpose and read what the graph and the logs tell you.

**Where and cost**

- **Where:** GitHub Codespaces (about 60%: the editor, Source Control view and the Actions tab) and YAML (about 40%).
- **Time:** about 12 minutes.
- **Cost:** none if you stay inside the free plans. Your fork of the sample app is public, so GitHub-hosted runner minutes are free. Codespaces gives personal accounts a free monthly allowance; this lab uses a small part of it, as long as you stop the Codespace when the section is done.

**Before you start**

Continue in your Codespace from **Lab: A job graph with lint, test and build**, with `.github/workflows/integration.yml` open.

## Step 1: Add a step that runs only on main

1. In the `build` job, add this step after **Build**:

    ```yaml
          - name: Main branch only
            if: github.ref == 'refs/heads/main'
            run: echo "This run is on main, so a later stage could publish from here."
    ```

2. The `if:` reads `github.ref` from the `github` context. You can write `if:` conditions without `${{ }}`. On a push to `main` the value is `refs/heads/main`, so the step runs. On a pull request it is a different ref, so the step is skipped.

## Step 2: Add a notify step that runs only on failure

3. In the `test` job, add this as the last step, after **Run tests**:

    ```yaml
          - name: Notify on failure
            if: failure()
            run: echo "Tests failed on $GITHUB_REF_NAME at commit $GITHUB_SHA. A real team would post this to chat."
    ```

4. Every step has an implicit `if: success()`, so steps normally stop after the first failure. `failure()` flips that: this step runs only when an earlier step in the job has failed. `GITHUB_REF_NAME` and `GITHUB_SHA` are default environment variables, so you don't need any expression in the `run:` line.
5. Save, commit with the message `Add main-only and failure steps`, and click **Sync Changes** (or use the terminal fallback from the previous lab).
6. In **Actions > Integration tests**, open the new run. Look at **Notify on failure** in the `test` job: it is skipped, because nothing failed. In the `build` job, **Main branch only** ran and printed its message, because this push was to `main`.

## Step 3: Push a broken commit on purpose

31. Back in the Codespace, find a test file. The `test` script in `package.json` tells you where the tests live, often in a `test` or `__tests__` folder. Open one test and change one expected value so the assertion can no longer pass, for example an expected status `200` to `999`. Save the file.
32. Commit with the message `Break a test on purpose` and click **Sync Changes**.
33. In **Actions > Integration tests**, open the new run. You should see:
    - `lint`: green.
    - `test`: red.
    - `build`: skipped, because one of its `needs` failed.
34. Open the **test** job. The **Run tests** step is red, with the failing assertion in its log. **Notify on failure** ran this time and printed `Tests failed on main at commit ...`.

    If you can't find a test to break, you can add a temporary step `- run: exit 1` just before **Notify on failure** instead. Remove it in the next step.

## Step 4: Fix it

35. Undo your change to the test file (or remove the temporary step). Save, commit with `Fix the test`, and sync.
36. Open the new run. All three jobs are green, and **Notify on failure** is skipped again.

---

**Check your work**

- [ ] The run for **Break a test on purpose** shows `test` failed, `build` skipped and the **Notify on failure** step ran.
- [ ] The runs before and after it (green) show **Notify on failure** as skipped.
- [ ] **Main branch only** ran in the `build` job of a green run on `main`.

**Clean up**

Keep the Codespace and `integration.yml`: the next lab adds a database and anchors to this workflow.
