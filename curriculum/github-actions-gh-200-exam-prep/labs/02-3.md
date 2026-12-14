# Lab: Chain workflows and cancel superseded runs

**Goal**

You create a second workflow that starts with `workflow_run` when Lab CI completes. Then you add `concurrency` with `cancel-in-progress` to Lab CI and push twice quickly to see the first run cancelled.

**Where and cost**

- **Where:** the GitHub web UI, in your fork of the course sample app.
- **Time:** about 12 minutes, plus a few minutes of waiting for runs to finish.
- **Cost:** free on a public fork. A private fork uses a few minutes of your included free minutes.

**Before you start**

Continue in your fork from **Lab: A manual run with inputs and a nightly schedule**. You need `.github/workflows/lab-ci.yml` and `lab-notes.txt` from **Lab: Path filters and tag-only runs**.

## Part 1: Chain a second workflow with `workflow_run`

1. Create `.github/workflows/lab-after-ci.yml` with the commit message `Lab: add after-CI workflow`.

   ```yaml
   name: Lab after CI
   run-name: After Lab CI (${{ github.event.workflow_run.conclusion }})

   on:
     workflow_run:
       workflows:
         - Lab CI
       types:
         - completed

   permissions:
     contents: read

   jobs:
     report:
       runs-on: ubuntu-latest
       steps:
         - name: Report the CI result
           env:
             CI_CONCLUSION: ${{ github.event.workflow_run.conclusion }}
             CI_RUN_URL: ${{ github.event.workflow_run.html_url }}
           run: echo "Lab CI finished with conclusion $CI_CONCLUSION. Run: $CI_RUN_URL"
   ```

   The `workflows` list must match the `name:` of the CI workflow exactly. `workflow_run` only fires for workflow files on the default branch.

2. This commit changes a path that Lab CI does not ignore, so **Lab CI** starts. Wait for it to finish (about a minute).
3. Open **Actions > Lab after CI**. A run named `After Lab CI (success)` appears shortly after Lab CI completes. Its event is `workflow_run`.
4. Open its **report** job. The log shows the conclusion and a link back to the Lab CI run that started it.

## Part 2: Cancel superseded runs with `concurrency`

1. Open `.github/workflows/lab-ci.yml` and click **Edit this file**. Add the `concurrency` block between `on:` and `permissions:`, so the file reads:

   ```yaml
   name: Lab CI

   on:
     push:
       branches:
         - main
       paths-ignore:
         - 'README.md'
         - 'docs/**'

   concurrency:
     group: ${{ github.workflow }}-${{ github.ref }}
     cancel-in-progress: true

   permissions:
     contents: read

   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - name: Pretend to run the tests
           run: |
             echo "Testing commit $GITHUB_SHA"
             sleep 60
   ```

   Commit with the message `Lab: add concurrency`. The group key is the workflow name plus the branch ref. Only Lab CI runs on the same branch compete with each other.

2. **Push one.** Do this straight away, without waiting for the run from the previous commit. Open `lab-notes.txt`, click **Edit this file**, add the line `push 1`, and commit with the message `Lab: concurrency push 1`.
3. **Push two.** Within the next 30 seconds, edit `lab-notes.txt` again, add `push 2`, and commit with the message `Lab: concurrency push 2`. The 60-second sleep gives you this window.
4. Open **Actions > Lab CI**.
   - The run for "Lab: concurrency push 1" has a grey **Cancelled** status.
   - The run for "Lab: concurrency push 2" finishes with a green check.
   - The run for "Lab: add concurrency" may also show as cancelled, because push 1 replaced it.
5. Open the cancelled run. Its annotation says it was cancelled because a newer run in the same concurrency group was waiting.
6. Open **Actions > Lab after CI**. The cancelled run also started a chained run, named `After Lab CI (cancelled)`. The `completed` activity type fires for every finished run, whatever its conclusion.

**Check your work**

Open the **Actions** tab with **All workflows** selected. Use the **Event** and **Status** filters above the list if they help. Across the three labs of this section, the list now shows:

| Proof | What you see |
|---|---|
| A skipped README push | No Lab CI run for "Lab: README only", while "Lab: add notes file" has one |
| A tag run | A **Lab tag build** run with event `push` on `v0.0.1-lab` |
| A named manual run | A run named `Manual production run (dry run false) by @your-username` |
| A chained `workflow_run` | **Lab after CI** runs named `After Lab CI (success)` and `After Lab CI (cancelled)` |
| A cancelled run | The Lab CI run for "Lab: concurrency push 1" with status **Cancelled** |

**Clean up**

1. Check that the test tag `v0.0.1-lab` is gone (**Code > Releases > Tags**) and that **Lab nightly** is marked as disabled in the **Actions** sidebar. Both were cleaned up in the earlier labs; repeat those steps if not.
2. If you opened a Codespace for a fallback step, stop it. Go to [github.com/codespaces](https://github.com/codespaces), open the **...** menu next to the Codespace, and choose **Stop codespace**.

You can keep the other lab workflows. They run only on pushes, tags, manual starts or Lab CI completions, so they don't run on their own.
