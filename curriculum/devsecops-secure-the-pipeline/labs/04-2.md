# Lab: Record a zizmor baseline and fix script injection

**Goal**

You add zizmor to CI while the workflows are still unfixed, so code scanning records the "before" alerts and you can watch them close later. Then you fix the script injection in `pr-title.yml` by passing the pull request title through `env:` and quoting it.

**Where and cost**

- **Where:** the GitHub web UI and a GitHub Codespace (a cloud development environment that opens VS Code in your browser).
- **Time:** about 10 minutes.
- **Cost:** free on a free GitHub account if you follow these steps. The repository is public, so standard GitHub-hosted runners and code scanning SARIF uploads are free. The Codespace uses your account's free monthly Codespaces allowance; if you have raised your Codespaces spending limit, usage beyond the allowance is billed.

**Before you start**

Continue in your `vulnerable-workflows` Codespace from **Lab: Fork the vulnerable workflows and run a first audit**. Do not add any real secrets to this repository. Its starting workflows are deliberately unsafe.

## Run zizmor in CI and record the baseline

1. Add zizmor to CI now, while the workflows are still unfixed. Code scanning then records the "before" alerts, and you can watch them close later.
   - In the Explorer, right-click `.github/workflows`, select **New File** and name it `zizmor.yml`.
   - Paste this content:

   ```yaml
   name: zizmor

   on:
     push:
       branches: [main]
     pull_request:
     workflow_dispatch:

   permissions: {}

   jobs:
     zizmor:
       name: Audit workflows
       runs-on: ubuntu-latest
       permissions:
         contents: read
         security-events: write
       steps:
         - uses: actions/checkout@v5
           with:
             persist-credentials: false

         - name: Install zizmor
           run: pipx install zizmor

         - name: Run zizmor (SARIF for code scanning)
           env:
             GH_TOKEN: ${{ github.token }}
           # Findings are gated in the last step, so a non-zero exit here is ignored.
           run: zizmor --format=sarif . > results.sarif || true

         - name: Upload results to code scanning
           uses: github/codeql-action/upload-sarif@v4
           with:
             sarif_file: results.sarif
             category: zizmor

         - name: Fail on high-severity findings
           env:
             GH_TOKEN: ${{ github.token }}
           run: zizmor --min-severity=high .
   ```

   Notes on this file:
   - SARIF (Static Analysis Results Interchange Format) is the JSON format that code scanning imports.
   - The `category` value keeps zizmor's alerts separate from other tools.
   - `security-events: write` is the permission the upload needs.
   - With `GH_TOKEN` set, zizmor also runs its online audits, which query GitHub. One example is checking that a pinned SHA really belongs to the action's repository.
   - To pin the tool version, change the install line to `pipx install zizmor==` followed by the version you wrote down.
   - The action tags shown were current when this lab was written. If an action's page lists a newer major version, you may use it. You will pin all of them to commit SHAs later.

2. Commit and push the baseline, including the audit files from the previous lab:

   ```bash
   git add audit .github/workflows/zizmor.yml
   git commit -m "Add zizmor audit and baseline findings"
   git push
   ```

3. In your browser, open the fork's **Actions** tab and select the **zizmor** run.
   - The upload step should succeed.
   - The **Fail on high-severity findings** step should fail. This is expected, because high findings exist.
   - The **CI** workflow also runs on this push and should pass.
4. Open **Security > Code scanning**. After a minute or two you should see open alerts with the tool **zizmor**. Keep this page in mind; you will come back to it.

## Fix the script injection

In `pr-title.yml`, the expression `${{ github.event.pull_request.title }}` is replaced with the raw title before the shell runs. A title such as `"; curl ... ; echo "` therefore becomes shell code. The fix has two parts:

- pass the value in through `env:`, so the shell sees it only as data;
- always reference it quoted, as `"${PR_TITLE}"`.

1. Open `.github/workflows/pr-title.yml` and replace its whole content with:

   ```yaml
   name: PR title check

   on:
     pull_request:
       types: [opened, edited, synchronize]

   jobs:
     check-title:
       runs-on: ubuntu-latest
       steps:
         - name: Check the title
           env:
             PR_TITLE: ${{ github.event.pull_request.title }}
           run: |
             echo "Checking title: ${PR_TITLE}"
             if [[ "${PR_TITLE}" == WIP* ]]; then
               echo "Remove WIP from the title before merging."
               exit 1
             fi
   ```

2. Check the fix:

   ```bash
   actionlint .github/workflows/pr-title.yml
   zizmor .github/workflows/pr-title.yml
   ```

   actionlint prints nothing, which means there are no problems. zizmor no longer reports `template-injection` for this file. It may still report the missing `permissions:` block, which you fix later.

3. Commit locally. You will push everything together in the last lab of this section.

   ```bash
   git add .github/workflows/pr-title.yml
   git commit -m "Pass PR title through env to prevent script injection"
   ```

**Check your work**

You are done when all of these are true:

- The first **zizmor** run in **Actions** uploaded its results, and its **Fail on high-severity findings** step failed as expected.
- **Security > Code scanning** shows open alerts from the tool **zizmor**.
- `zizmor .github/workflows/pr-title.yml` no longer reports `template-injection`, and the fix is committed locally.

**Clean up**

Keep the Codespace, the fork and your local commits: the next lab continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**). Stopping keeps unpushed commits.
