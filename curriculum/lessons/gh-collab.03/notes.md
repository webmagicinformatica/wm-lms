# Merge methods: merge commit, squash and rebase

A pull request has been reviewed and every check is green. You reach for the merge button, and next to it is a small arrow with three choices: **Create a merge commit**, **Squash and merge** and **Rebase and merge**. All three put the same code on the base branch. The base branch is the branch you merge into. What changes is the history: how many commits land, whether a merge commit appears, and whether the original commits survive.

This matters because your team reads history every day. You use it with `git log` and `git blame`, in release notes, and when you need to revert a bad change.

## The three methods

| Method | What lands on the base branch | History shape |
| --- | --- | --- |
| Create a merge commit | Every commit from the branch, plus one new merge commit with two parents | Branching; the branch stays visible |
| Squash and merge | One new commit that holds all the changes | Linear; one commit per pull request |
| Rebase and merge | Every commit from the branch, replayed one by one on top of the base | Linear; no merge commit |

### Create a merge commit

GitHub keeps every commit from the head branch unchanged, with the same hashes. The head branch is the branch your pull request comes from. GitHub then adds a merge commit whose two parents are the tip of the base branch and the tip of the head branch. This works like `git merge --no-ff` on your own machine: you get a merge commit even when a fast-forward would be possible. The default message looks like `Merge pull request #42 from my-org/feature/footer`.

- **Good for:** a full record of the branch, with the original hashes.
- **Cost:** the graph gets busy, and small commits such as "fix typo" stay in history.

### Squash and merge

GitHub combines all the changes into a single new commit on the base branch. That commit has one parent. GitHub suggests a message based on the pull request, and you can edit it before you confirm. The branch's individual commits do not become part of the base branch history.

- **Good for:** one clear commit per pull request, which is easy to read and easy to revert.
- **Cost:** the step-by-step commits are gone from the base branch. Git also no longer sees the branch as merged, because its commits are not ancestors of the base branch.

### Rebase and merge

GitHub replays each commit from the branch, one by one, on top of the latest base branch. No merge commit is created, so history stays in a straight line. GitHub's rebase always creates new commits with new hashes, even when the branch was already up to date. If the commits cannot be replayed cleanly because of conflicts, GitHub cannot rebase and merge. Update or rebase the branch yourself, push it, and try again.

- **Good for:** linear history that keeps each meaningful step.
- **Cost:** messy commits land exactly as they are, and the hashes change.

## The same pull request, merged three ways

Take pull request #42 with three commits on `feature/footer`. Here is the base branch after each method, as `git log --oneline --graph` shows it. The hashes are illustrative.

```text
# Create a merge commit
*   9f3c2a1 Merge pull request #42 from my-org/feature/footer
|\
| * c3d4e5f Add footer links
| * b2c3d4e Fix footer spacing
| * a1b2c3d Add footer
|/
* 7e8f9a0 Update README

# Squash and merge
* 5d6e7f8 Add footer (#42)
* 7e8f9a0 Update README

# Rebase and merge
* e4f5a6b Add footer links
* d3e4f5a Fix footer spacing
* c2d3e4f Add footer
* 7e8f9a0 Update README
```

Squash and rebase both give a straight line. Only the merge commit keeps the shape of the branch.

## Choosing which methods are allowed

A repository admin decides which options appear in the merge menu. Go to **Settings > General** and scroll to the **Pull Requests** section. There you will find three checkboxes:

- **Allow merge commits**
- **Allow squash merging**
- **Allow rebase merging**

Untick a method and it disappears from the merge menu. At least one must stay enabled. The same section also lets you choose the default commit message for merge commits and squash commits.

Rulesets can also **require linear history** on a branch, which blocks merge commits on that branch. That belongs with branch protection rules and rulesets.

## Automatically deleting head branches

In the same Pull Requests section, tick **Automatically delete head branches**. After a pull request is merged, GitHub deletes its head branch, so old branches do not pile up. If you need a branch back, the merged pull request page has a **Restore branch** button. Your local copy is not touched. Run `git fetch --prune` to remove stale remote-tracking branches, then delete the local branch yourself.

## Merge queues, in one sentence

A merge queue lines up approved pull requests and tests each one against the latest base branch, together with the changes queued ahead of it, before merging, so a busy branch stays green. Availability depends on your plan and the repository's visibility, so check the current documentation.

## Choosing one default for your team

- **Squash** fits when you have many small pull requests and commit quality varies. You get one commit per change.
- **Rebase** fits when your team writes clean, meaningful commits and wants each one on the base branch.
- **Merge commit** fits when you need the exact record of a branch with its original hashes, for example when you merge a long-lived release branch back.

Pick one, untick the others so nobody chooses the wrong one by accident, and write the rule in your contributing guide.

## Try it

1. In a repository you own, open the branch menu on the **Code** tab, type `practice/squash` and select **Create branch**.
2. On that branch, edit `README.md` three times with the pencil icon. Commit each edit to `practice/squash` with a short message.
3. Open a pull request from `practice/squash` into `main`.
4. Select the arrow next to the merge button, choose **Squash and merge**, edit the message if you like, and select **Confirm squash and merge**.
5. Open the commit history of `main` (the **Commits** link on the Code tab). You should see one new commit.
6. Repeat with a branch called `practice/rebase` and **Rebase and merge**. You should see three new commits and no merge commit.
7. Optional: clone the repository and run `git log --oneline --graph` to see the same shapes.
8. Clean up: delete both practice branches (or select **Delete branch** on each pull request). If you created a repository only for this, delete it from **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Committing more work on a branch after it was squash merged. The old changes show up again in the next pull request. Start a fresh branch from the updated base.
- Being surprised when `git branch -d` refuses to delete a squash-merged branch. Check that the pull request merged, then use `git branch -D`.
- Expecting **Rebase and merge** to keep the original commit hashes. It never does.
- Leaving all three methods enabled with no team agreement, so history mixes styles.
- Squashing a pull request that mixes unrelated changes into one commit. Split the work into separate pull requests instead.

## Key terms

- **Base branch:** the branch a pull request merges into.
- **Head branch:** the branch a pull request comes from.
- **Merge commit:** a commit with two parents that joins two lines of history.
- **Squash merge:** combining all of a pull request's changes into one new commit.
- **Rebase merge:** replaying each commit on top of the base branch, with new hashes.
- **Linear history:** a history with no merge commits, readable as one straight line.
- **Merge queue:** a queue that tests approved pull requests against the latest base before merging them.
