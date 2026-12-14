# Lab: Squash and merge a pull request that closes its issue

**Goal**

You will commit the suggested change, squash and merge the pull request, and check that the issue closed itself and that `main` gained a single commit for the whole branch.

**Where and cost**

- **Where:** the GitHub web UI. A CLI version of the whole flow is given at the end.
- **Time:** about 8 minutes.
- **Cost:** nothing.

**Before you start**

Continue in `my-site` from **Lab: Open a draft pull request and suggest a change**. Open the "Add a footer" pull request. You need the issue number `<n>`.

## Commit the suggestion, squash and merge, and check the issue

1. On **Files changed** (or **Conversation**), find your suggestion and click **Commit suggestion**. Keep the message `Update index.html`, or type `Fix typo in footer`, and click **Commit changes**. The branch now has two commits.
2. Check the merge settings once. Go to **Settings > General > Pull Requests** and make sure **Allow squash merging** is ticked. While you are there, tick **Automatically delete head branches** so merged branches tidy themselves up.
3. Return to the pull request's **Conversation** tab. In the merge box, click the arrow next to the merge button and choose **Squash and merge**.
4. Click **Squash and merge**. The commit title is usually the pull request title followed by its number, for example `Add a footer (#4)`. Keep it, then click **Confirm squash and merge**.
5. If the branch was not deleted automatically, click **Delete branch**.
6. Open the issue `#<n>`. It should show as **Closed**, with a note that it was closed by your pull request. Open **Issues > Milestones**: `v1.1` should show as complete.
7. Go to the **Code** tab on `main` and click the commit count (the clock icon). The newest commit is a single `Add a footer (#...)` commit. Your two branch commits were combined into one.

## CLI version of the issue-to-merge flow

You don't need to run this now. It shows how the last three labs look from a terminal where the GitHub CLI (`gh`) is signed in, inside a clone of `my-site`. The milestone `v1.1` must already exist.

```bash
gh issue create --title "Add a footer" --body "Every page needs a short footer." --label enhancement --milestone "v1.1" --assignee "@me"
ISSUE=3   # replace with the issue number printed above
gh issue develop "$ISSUE" --checkout
# edit index.html, then:
git commit -am "Add footer to home page"
git push -u origin HEAD
gh pr create --draft --title "Add a footer" --body "Closes #$ISSUE"
gh pr ready
gh pr merge --squash --delete-branch
```

Each `gh` command prints a link to what it created. The last one reports that the pull request was squashed and merged, and that the branch was deleted.

**Check your work**

You are done when:

- Issue `#<n>` "Add a footer" is **Closed**, and its timeline says it was closed by your merged pull request.
- The commit history of `main` in `my-site` shows one squashed commit for the footer, even though the branch had two commits.

**Clean up**

Nothing to remove. Keep `my-site`, its issue form, labels and milestone, because you will use them again in the capstone.
