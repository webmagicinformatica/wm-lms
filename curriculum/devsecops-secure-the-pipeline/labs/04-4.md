# Lab: Cut token permissions and add Dependabot and CODEOWNERS

**Goal**

You remove every default token permission with `permissions: {}` and grant each job only what it needs, and you stop `actions/checkout` from leaving the token on disk. Then you add Dependabot for the pinned actions and a CODEOWNERS rule for the workflow files.

**Where and cost**

- **Where:** the GitHub web UI and a GitHub Codespace (a cloud development environment that opens VS Code in your browser).
- **Time:** about 8 minutes.
- **Cost:** free on a free GitHub account if you follow these steps. The repository is public, so standard GitHub-hosted runners and code scanning SARIF uploads are free. The Codespace uses your account's free monthly Codespaces allowance; if you have raised your Codespaces spending limit, usage beyond the allowance is billed.

**Before you start**

Continue in your `vulnerable-workflows` Codespace from **Lab: Replace pull_request_target and pin actions to SHAs**. Do not add any real secrets to this repository. Its starting workflows are deliberately unsafe.

## Set least-privilege permissions and stop persisting credentials

`permissions: {}` at the top of a workflow removes every permission from the `GITHUB_TOKEN` by default. Each job then asks only for what it needs. `persist-credentials: false` stops `actions/checkout` from writing the token into `.git/config`, where later steps could read it.

The new `pr-test.yml`, `pr-comment.yml` and `zizmor.yml` already follow this. Two files are left.

1. Replace the whole content of `.github/workflows/pr-title.yml` with this. It contains no `uses:` lines, so nothing pinned is lost.

   ```yaml
   name: PR title check

   on:
     pull_request:
       types: [opened, edited, synchronize]

   permissions: {}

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

   This job reads only the event payload, so it needs no token permissions at all.

2. Open `.github/workflows/ci.yml` and make three insertions. Keep your pinned `uses:` lines exactly as they are.
   - At the top level, between the `on:` block and `jobs:`, add:

     ```yaml
     permissions: {}
     ```

   - In the `test` job, directly after `runs-on: ubuntu-latest`, add (indented to match `runs-on`):

     ```yaml
         permissions:
           contents: read
     ```

   - Directly under the `actions/checkout` `uses:` line, add (indented to match `uses`):

     ```yaml
             with:
               persist-credentials: false
     ```

3. Check your edits and re-run both tools:

   ```bash
   git diff .github/workflows/ci.yml
   actionlint
   zizmor .
   ```

   - The diff shows only the added lines.
   - actionlint prints nothing.
   - zizmor no longer reports `excessive-permissions` or `artipacked`.

4. Commit locally:

   ```bash
   git add .github/workflows
   git commit -m "Least-privilege permissions and no persisted credentials"
   ```

## Add Dependabot for actions and a CODEOWNERS rule

SHA pins do not update themselves. Dependabot's `github-actions` ecosystem opens pull requests that bump both the SHA and the version comment. CODEOWNERS names who must review changes to the workflow files.

1. Create `.github/dependabot.yml`:

   ```yaml
   version: 2
   updates:
     - package-ecosystem: "github-actions"
       directory: "/"
       schedule:
         interval: "weekly"
       groups:
         actions:
           patterns:
             - "*"
   ```

   The group collects all action updates into one pull request each week.

2. Create `.github/CODEOWNERS` with your username. Codespaces sets the `GITHUB_USER` variable to your GitHub username:

   ```bash
   cat > .github/CODEOWNERS <<EOF
   # Changes to workflows, Dependabot config and this file need review from the owner
   /.github/workflows/ @${GITHUB_USER}
   /.github/dependabot.yml @${GITHUB_USER}
   /.github/CODEOWNERS @${GITHUB_USER}
   EOF
   cat .github/CODEOWNERS
   ```

   The output shows three rules, each ending with `@` and your username.

3. Commit locally:

   ```bash
   git add .github/dependabot.yml .github/CODEOWNERS
   git commit -m "Add Dependabot for actions and CODEOWNERS for workflow files"
   ```

CODEOWNERS only blocks a merge when a branch ruleset has **Require review from Code Owners** turned on. That needs a second person to approve, because you cannot approve your own pull request. Leave it off in this solo lab; on a team repository, turn it on.

**Check your work**

You are done when all of these are true:

- Every workflow starts with `permissions: {}`, and every checkout sets `persist-credentials: false`.
- actionlint prints nothing, and zizmor no longer reports `excessive-permissions` or `artipacked`.
- `.github/dependabot.yml` and `.github/CODEOWNERS` are committed locally.

**Clean up**

Keep the Codespace, the fork and your local commits: the next lab continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**). Stopping keeps unpushed commits.
