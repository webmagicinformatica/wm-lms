# Lab: Backport a fix with cherry-pick

**Goal**

You will copy the support email fix from `main` onto the `release-1.0` branch with `git cherry-pick -x`, so the commit records where it came from, and push the release branch.

**Where and cost**

- **Where:** your `my-site` Codespace, plus a check in the GitHub web UI.
- **Time:** about 7 minutes.
- **Cost:** nothing, within the free monthly Codespaces usage. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Rebase onto main and force-push safely**. Open a terminal in `/workspaces/my-site`. Do not add commits to `main` before this lab: the steps refer to the fix as `main~9`.

## Backport the fix with cherry-pick

1. Switch to the release branch and look at the email address there:

   ```bash
   git switch release-1.0
   grep Email support.html
   ```

   It still shows the typo `helo@example.com`.
2. Find the fix on `main`:

   ```bash
   git log --oneline -1 main~9
   ```

   This should print `Fix the support email address`. In real work you would copy the commit's hash from `git log`. Here, `main~9` is a stable name for the same commit.
3. Copy the fix onto the release branch and record where it came from:

   ```bash
   git cherry-pick -x main~9
   git log -1
   grep Email support.html
   ```

   `git log -1` shows the message `Fix the support email address`, then a blank line, then `(cherry picked from commit ...)` followed by the full hash of the original commit. The `grep` now shows `hello@example.com`.
4. Push the release branch. It already tracks `origin/release-1.0`, so a plain `git push` works.
5. On github.com, switch the branch menu to **release-1.0**, open the commits list and click the top commit. Its message includes the `(cherry picked from commit ...)` line.

**Check your work**

You are done when `git log -1 release-1.0` shows the email fix with its `(cherry picked from commit ...)` line, and the same commit is the newest one on `release-1.0` on github.com.

**Clean up**

Stop the Codespace from github.com/codespaces. Keep the Codespace and all the branches: the next lab works on `main`.
