# Lab: Replace pull_request_target and pin actions to SHAs

**Goal**

You replace the dangerous `pull_request_target` job with a safe pair of workflows: `pull_request` runs the tests with a read-only token, and a separate `workflow_run` job posts the comment without ever running pull request code. Then you pin every action to a full commit SHA with a version comment.

**Where and cost**

- **Where:** the GitHub web UI and a GitHub Codespace (a cloud development environment that opens VS Code in your browser).
- **Time:** about 12 minutes.
- **Cost:** free on a free GitHub account if you follow these steps. The repository is public, so standard GitHub-hosted runners and code scanning SARIF uploads are free. The Codespace uses your account's free monthly Codespaces allowance; if you have raised your Codespaces spending limit, usage beyond the allowance is billed.

**Before you start**

Continue in your `vulnerable-workflows` Codespace from **Lab: Record a zizmor baseline and fix script injection**. Do not add any real secrets to this repository. Its starting workflows are deliberately unsafe.

## Replace the pull_request_target job with pull_request plus workflow_run

`pull_request_target` runs in the context of the base repository. It gets a write-capable token and access to secrets. Checking out and running the pull request's code there hands those to whoever opened the pull request.

The safe pattern splits the work into two workflows:

| Workflow | Trigger | Runs PR code? | Permissions |
|---|---|---|---|
| PR tests | `pull_request` | Yes | `contents: read`; no secrets for fork pull requests |
| PR comment | `workflow_run` (after PR tests completes) | No | `actions: read`, `pull-requests: write` |

The first workflow saves its result as an artifact. The second treats that artifact as untrusted input and checks it before using it.

1. Open `.github/workflows/pr-test.yml` and replace its whole content with:

   ```yaml
   name: PR tests

   on:
     pull_request:
       types: [opened, synchronize, reopened]

   permissions: {}

   jobs:
     test:
       runs-on: ubuntu-latest
       permissions:
         contents: read
       steps:
         - uses: actions/checkout@v5
           with:
             persist-credentials: false

         - uses: actions/setup-node@v5
           with:
             node-version: lts/*

         - name: Run tests
           id: tests
           run: npm test

         - name: Save results for the comment workflow
           if: always()
           env:
             PR_NUMBER: ${{ github.event.pull_request.number }}
             TEST_OUTCOME: ${{ steps.tests.outcome }}
           run: |
             mkdir -p pr-results
             echo "${PR_NUMBER}" > pr-results/pr-number.txt
             echo "${TEST_OUTCOME}" > pr-results/outcome.txt

         - uses: actions/upload-artifact@v4
           if: always()
           with:
             name: pr-results
             path: pr-results/
   ```

   Keep the name `PR tests`. The second workflow refers to it by that name, and keeping the same file path keeps the workflow disabled for now.

2. In the Explorer, create `.github/workflows/pr-comment.yml` with this content:

   ```yaml
   name: PR comment

   on:
     workflow_run:
       workflows: ["PR tests"]
       types: [completed]

   permissions: {}

   jobs:
     comment:
       if: github.event.workflow_run.event == 'pull_request'
       runs-on: ubuntu-latest
       permissions:
         actions: read
         pull-requests: write
       steps:
         - uses: actions/download-artifact@v4
           with:
             name: pr-results
             path: pr-results
             run-id: ${{ github.event.workflow_run.id }}
             github-token: ${{ github.token }}

         - name: Post the result
           uses: actions/github-script@v7
           with:
             script: |
               const fs = require('fs');
               const prNumber = fs.readFileSync('pr-results/pr-number.txt', 'utf8').trim();
               const outcome = fs.readFileSync('pr-results/outcome.txt', 'utf8').trim();
               if (!/^[0-9]+$/.test(prNumber)) {
                 core.setFailed('The PR number in the artifact is not a number.');
                 return;
               }
               const allowed = ['success', 'failure', 'cancelled', 'skipped'];
               if (!allowed.includes(outcome)) {
                 core.setFailed('Unexpected test outcome in the artifact.');
                 return;
               }
               await github.rest.issues.createComment({
                 owner: context.repo.owner,
                 repo: context.repo.repo,
                 issue_number: Number(prNumber),
                 body: `PR tests finished with outcome: ${outcome}`
               });
   ```

   This job never checks out code. It reads two small text files and validates both before using them.

3. Re-run the audit:

   ```bash
   zizmor .
   ```

   The `dangerous-triggers` finding on `pr-test.yml` is gone.

4. zizmor may now report `dangerous-triggers` on `pr-comment.yml`, because it flags every `workflow_run` trigger for review. You have reviewed it: the job runs no pull request code and validates its input. So you can suppress this one finding with a reason.
   - Find the line zizmor points to in `pr-comment.yml`.
   - Add the ignore comment at the end of that line. For example, if it points to the `workflow_run:` line:

   ```yaml
     workflow_run: # zizmor: ignore[dangerous-triggers] no PR code is checked out; artifact input is validated
   ```

   - Run `zizmor .` again and confirm the finding no longer appears.
   - Only suppress findings you have checked like this. Fix everything else.

5. Commit locally:

   ```bash
   git add .github/workflows/pr-test.yml .github/workflows/pr-comment.yml
   git commit -m "Replace pull_request_target with pull_request plus workflow_run"
   ```

## Pin every action to a full commit SHA

A tag such as `v5` can be moved to point at different code. A full 40-character commit SHA cannot. Every action you call is code from another repository, including the ones GitHub publishes, so pin them all. Add the tag as a comment so people (and Dependabot) can see which release the SHA belongs to.

1. Create a small script that looks up the commit each tag points to and rewrites the `uses:` lines:

   ```bash
   cat > /tmp/pin-actions.sh <<'EOF'
   #!/usr/bin/env bash
   # Pin every "uses: owner/repo@ref" in the workflow files to the full commit SHA the ref points to.
   set -euo pipefail

   for file in .github/workflows/*.yml; do
     refs="$(grep -oE 'uses: [A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+@[A-Za-z0-9_.-]+' "$file" | sed 's/^uses: //' | sort -u || true)"
     for ref in $refs; do
       action="${ref%@*}"
       version="${ref##*@}"
       if [[ "$version" =~ ^[0-9a-f]{40}$ ]]; then
         continue
       fi
       repo="$(cut -d/ -f1-2 <<< "$action")"
       sha="$(gh api "repos/${repo}/commits/${version}" --jq .sha)"
       sed -i "s|uses: ${action}@${version}\$|uses: ${action}@${sha} # ${version}|" "$file"
       echo "${file}: ${action}@${version} -> ${sha}"
     done
   done
   EOF
   bash /tmp/pin-actions.sh
   ```

   You should see one line per action, for example `.github/workflows/ci.yml: actions/checkout@v5 -> ` followed by a 40-character hexadecimal SHA. Actions that are already pinned are skipped, so the script is safe to run twice.

2. Check the result:

   ```bash
   grep -n "uses:" .github/workflows/*.yml
   ```

   Every line should now read `uses: owner/repo@<40 hex characters> # <tag>`. If you prefer the exact release number in the comment (for example `v5.0.0` rather than `v5`), check the action's **Releases** page and edit the comment. Make sure the release you name points to the same SHA.

3. Commit locally:

   ```bash
   git add .github/workflows
   git commit -m "Pin all actions to full commit SHAs"
   ```

**Check your work**

You are done when all of these are true:

- `zizmor .` no longer reports `dangerous-triggers` on `pr-test.yml`, and any finding on `pr-comment.yml` is suppressed with a reason.
- `grep -n "uses:" .github/workflows/*.yml` shows every action pinned to a 40-character SHA with a version comment.
- Both changes are committed locally.

**Clean up**

Keep the Codespace, the fork and your local commits: the next lab continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**). Stopping keeps unpushed commits.
