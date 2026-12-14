# Lab: Add CODEOWNERS, use a saved reply and squash merge

**Goal**

You finish the GitHub flow you started with an issue. You add a CODEOWNERS file on the pull request branch, answer in the pull request with a saved reply, and squash and merge. The issue closes by itself, and `main` gains exactly one new commit.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** nothing on a free personal account. If you use the optional CLI fallback in a codespace, it uses part of your free monthly Codespaces usage.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Open a pull request and review it with a suggestion**. You need issue **N**, pull request **M** and its branch. Replace `YOUR-USERNAME` with your username.

## Add a CODEOWNERS file

1. On the **Code** tab, make sure the branch selector shows your issue branch, not `main`. Adding the file on the branch puts it into the same squashed commit.
2. Select **Add file > Create new file** and type `.github/CODEOWNERS`. Typing the `/` turns `.github` into a folder.
3. Paste this content:

   ```text
   # Default owner for everything in this repository
   * @YOUR-USERNAME
   ```
4. Commit it with the message `Add CODEOWNERS`, keeping **Commit directly to the ... branch**.
5. Open the committed file. If GitHub can't match a line to a user or team, it marks that line with an error. Fix the username if you see one.

What CODEOWNERS does here:

- GitHub reads CODEOWNERS from the pull request's **base** branch, so it requests reviews from code owners only after this file is on `main`.
- You are the author, so GitHub would not request a review from you anyway.
- Code owner reviews become **required** only when a branch protection rule or ruleset asks for them.

## Create and use a saved reply

6. Select your profile picture > **Settings**. Under **Code, planning, and automation**, select **Saved replies**.
7. Fill in **Saved reply title:** `Thanks for the PR` and **Saved reply body:** `Thanks for the pull request. I have checked the change against the linked issue and it is ready to merge.` Select **Add saved reply**. Saved replies belong to your account, so they work in any repository.
8. Open pull request M (**Pull requests** > `Add a skills section`) on the **Conversation** tab.
9. In the comment box toolbar at the bottom, select the **Saved replies** icon (a curved reply arrow), or press `Ctrl` + `.` (`Cmd` + `.` on macOS). Choose `Thanks for the PR`, then select **Comment**.

## Squash and merge

10. Confirm the merge box says the branch has no conflicts with the base branch.
11. Select the arrow next to the merge button and choose **Squash and merge**. If it is missing, enable **Settings > General > Pull Requests > Allow squash merging**.
12. Select **Squash and merge**. The title is usually the pull request title and number, for example `Add a skills section (#6)`. You can shorten the body to one line, such as `Adds skills.md and CODEOWNERS. Closes #5.`
13. Select **Confirm squash and merge**. The pull request shows **Merged**.
14. Select **Delete branch**. A **Restore branch** button stays available on the pull request if you ever need it.

**Optional CLI fallback**, in a codespace on the issue branch after the suggestion was committed:

```bash
git pull
mkdir -p .github
printf '* @YOUR-USERNAME\n' > .github/CODEOWNERS
git add .github/CODEOWNERS
git commit -m "Add CODEOWNERS"
git push
gh pr merge --squash --delete-branch
```

`gh pr merge` asks you to confirm the commit message, merges, deletes the remote and local branch, and switches you back to `main`. The saved reply has no CLI equivalent.

**Check your work**

- **The issue was closed by the merged pull request.** Under **Issues** > **Closed**, issue N shows as closed, and its timeline says it was closed as completed in pull request M. `Portfolio v1` shows 1 closed item.
- **`main` shows one squashed commit.** The newest commit on `main`, such as `Add a skills section (#6)`, contains `skills.md`, the suggested wording and `.github/CODEOWNERS`. The three branch commits do not appear separately.
- The feature branch is gone from the branch selector, and the conversation shows your saved-reply comment.

**Clean up**

No clean-up is needed: the feature branch was deleted when you merged. Keep the repository, the issue, the milestone, the `enhancement` label and `.github/CODEOWNERS`. Later labs build on them.

The saved reply is harmless to keep. To remove it, go to **Settings > Saved replies** and select **Delete** next to `Thanks for the PR`. If you used a codespace, stop it from `https://github.com/codespaces` so it stops using your free monthly allowance.
