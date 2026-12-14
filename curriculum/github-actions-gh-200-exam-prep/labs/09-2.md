# Lab: Trigger a script injection, then fix it

**Goal**

You add a deliberately unsafe workflow that puts an issue title straight into a shell script, open an issue with a crafted title, and watch a command from the title run on the runner. Then you fix the workflow by passing the value through `env:` and prove the title is printed as plain text.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** free on a public repository.

**Before you start**

Continue in your practice repository from **Lab: A read-only token with write access for one job**. Issues must be enabled (**Settings > General > Features > Issues**).

## Part 1: See a script injection, then fix it

> **Warning:** your repository is public, so anyone can open an issue in it. Do Steps 1 to 5 in one sitting, so the unsafe workflow does not stay in the repository. Do not add any secrets to the repository while it is there.

1. Create `.github/workflows/issue-greeter.yml` with this deliberately unsafe content, then commit it:

   ```yaml
   name: Issue greeter (unsafe)

   on:
     issues:
       types: [opened, reopened]

   permissions:
     contents: read

   jobs:
     greet:
       runs-on: ubuntu-latest
       steps:
         - name: Print the issue title
           run: echo "New issue: ${{ github.event.issue.title }}"
   ```

2. Open the **Issues** tab and click **New issue**. If GitHub shows a template chooser, pick the blank issue option.
   - **Title:** `Lab issue"; whoami; echo "`
   - **Description:** `Script injection test for the lock-down lab.`
   - Click **Create**.

3. Open the **Actions** tab and click the new **Issue greeter (unsafe)** run. Then open the `greet` job and expand the **Print the issue title** step.
   - The script shown at the top of the step is `echo "New issue: Lab issue"; whoami; echo ""`. The `${{ }}` expression was replaced with the title text **before** the shell ran.
   - The output has the line `New issue: Lab issue`, then a line that says `runner`.

   That `runner` line comes from `whoami`. A command typed into an issue title ran on your runner. With a write token or a secret in this job, an attacker could have used it.

4. Fix the workflow. Edit `.github/workflows/issue-greeter.yml`, replace the whole file with this version, and commit it:

   ```yaml
   name: Issue greeter

   on:
     issues:
       types: [opened, reopened]

   permissions:
     contents: read

   jobs:
     greet:
       runs-on: ubuntu-latest
       steps:
         - name: Print the issue title
           env:
             ISSUE_TITLE: ${{ github.event.issue.title }}
           run: echo "New issue: $ISSUE_TITLE"
   ```

   Now the title reaches the shell as the value of an environment variable. The shell reads it as data and never runs it as part of the script.

5. Trigger the fixed workflow. Re-running the old run would reuse the old workflow file, so you need a new event instead.
    1. Open your lab issue and click **Close issue**.
    2. Click **Reopen issue**.
    3. Open the new **Issue greeter** run and expand **Print the issue title**. The output is the whole title as plain text: `New issue: Lab issue"; whoami; echo "`. There is no `runner` line.

**Check your work**

- The **Issue greeter (unsafe)** run shows a `runner` line from `whoami`.
- The latest **Issue greeter** run prints `New issue: Lab issue"; whoami; echo "` as plain text, with no `runner` line.

**Clean up**

1. **Close the lab issue.** Open it in the **Issues** tab and click **Close issue**. The next labs do not need it.
2. Keep the fixed `issue-greeter.yml`. It is now safe.
