# Lab: Confirm the hardened workflows in code scanning

**Goal**

You run the high-severity zizmor check one last time, push all your fixes, and watch code scanning close the alerts from your baseline run. If you have time, you open a pull request with a hostile title and watch the hardened workflows handle it safely.

**Where and cost**

- **Where:** the GitHub web UI and a GitHub Codespace (a cloud development environment that opens VS Code in your browser).
- **Time:** about 10 minutes.
- **Cost:** free on a free GitHub account if you follow these steps. The repository is public, so standard GitHub-hosted runners and code scanning SARIF uploads are free. The Codespace uses your account's free monthly Codespaces allowance; if you have raised your Codespaces spending limit, usage beyond the allowance is billed.

**Before you start**

Continue in your `vulnerable-workflows` Codespace from **Lab: Cut token permissions and add Dependabot and CODEOWNERS**. Do not add any real secrets to this repository. Its starting workflows are deliberately unsafe.

## Re-run zizmor in CI and confirm no high findings remain

1. Run the high-severity check locally one last time:

   ```bash
   zizmor --min-severity=high . 2>&1 | tee audit/zizmor-high-after.txt
   ```

   zizmor reports no findings at high severity. If anything is still listed, go back to the lab step for that audit name.

2. Save the full "after" list, commit and push everything:

   ```bash
   zizmor . 2>&1 | tee audit/zizmor-after.txt
   git add audit
   git commit -m "Record zizmor findings after hardening"
   git push
   ```

3. In the browser, open **Actions** and select the newest **zizmor** run. All steps should be green, including **Fail on high-severity findings**. The **CI** run should also be green.
4. Open **Security > Code scanning**.
   - The open list should no longer contain the alerts from your baseline run. Processing can take a few minutes after the run finishes.
   - Select **Closed** (or type `is:closed` in the filter box). The earlier zizmor alerts are listed there.
   - Open one. Its history shows it was fixed by your latest commit on `main`.
5. Open **Insights > Dependency graph > Dependabot**. You should see an entry for `.github/dependabot.yml` with the `github-actions` ecosystem. If GitHub shows a button to enable Dependabot on this fork, select it.
6. Open `.github/CODEOWNERS` in the browser. If GitHub finds a problem with an owner, it marks that line with an error message; there should be none.

## Optional: watch the hardened workflows run

Allow about 10 extra minutes for this part.

1. In **Actions**, select **PR tests**. Open the **...** menu and select **Enable workflow**. Do the same for **PR title check**.
2. In the Codespace terminal, create a branch, push it and open a pull request against your own fork. The `--repo` flag matters: without it, `gh` opens the pull request against the original repository.

   ```bash
   git switch -c try-hardened
   echo "Hardening test" > try-hardened.txt
   git add try-hardened.txt
   git commit -m "Try the hardened workflows"
   git push -u origin try-hardened
   gh pr create --repo "$GITHUB_REPOSITORY" --base main --head try-hardened \
     --title 'WIP: $(echo injected)' --body "Testing the hardened workflows."
   ```

3. Open the pull request in the browser and check three things:
   - **PR title check** fails. Its log prints the title literally, including `$(echo injected)`, so the shell did not run it.
   - **PR tests** passes.
   - Shortly after, **PR comment** adds the comment "PR tests finished with outcome: success".
4. Close the pull request and delete the branch:

   ```bash
   gh pr close try-hardened --repo "$GITHUB_REPOSITORY" --delete-branch
   git switch main
   ```

**Check your work**

You are done when both of these are true:

- `zizmor --min-severity=high .` reports no findings, and the latest **zizmor** run in **Actions** is green.
- **Security > Code scanning** shows the alerts from your baseline run under **Closed**, marked as fixed.

Also confirm:

- Every `uses:` line is pinned to a 40-character SHA with a version comment.
- Every workflow starts with `permissions: {}`.
- Every checkout sets `persist-credentials: false`.
- `.github/dependabot.yml` and `.github/CODEOWNERS` are on `main`.

**Clean up**

1. Stop the Codespace. In the Codespace, open the Command Palette (**F1**) and run **Codespaces: Stop Current Codespace**. Or go to **github.com/codespaces**, open the **...** menu next to the Codespace and select **Stop codespace**.
2. If you did the optional part, check that the `try-hardened` pull request is closed and its branch is deleted.
3. You can keep the repository. Its workflows are now hardened, and **PR tests** and **PR title check** are either disabled or safe to run. If you no longer want the Codespace's storage, you can also select **Delete** in the same menu.
