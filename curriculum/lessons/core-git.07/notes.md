# Rebase, reset, revert and recovering mistakes

You commit something you regret. A commit has a bug, or you committed too much, or you undid two commits when you meant one. Git gives you several ways to undo work, and they are not interchangeable. Some rewrite history. One only adds to it. The right choice depends on one question: has anyone else got these commits yet?

## Local history and shared history

- **Local history** is commits that exist only on your machine. You have not pushed them, so you can rewrite them freely.
- **Shared history** is commits you have pushed to a branch that other people pull from. If you rewrite those commits, your copy and your teammates' copies disagree. They get confusing errors or duplicate commits.

The rule: **rewrite local history, add to shared history.**

| Command | What it does to history | Safe on a shared branch? |
|---|---|---|
| `git reset` | Moves the branch pointer back; later commits drop off the branch | No |
| `git rebase` | Replays commits on a new base as new commits with new hashes | No, for commits others already have |
| `git revert` | Adds a new commit that undoes an earlier one | Yes |

## git reset: move the branch back

`git reset <commit>` moves your current branch pointer, and HEAD with it, to an earlier commit. HEAD is Git's marker for "where you are now". The commits after that point are no longer on the branch. The mode decides what happens to the changes those commits contained.

| Mode | Branch pointer | Staging area | Working tree (your files) |
|---|---|---|---|
| `--soft` | Moves | Changes kept, staged | Unchanged |
| `--mixed` (the default) | Moves | Changes unstaged | Unchanged |
| `--hard` | Moves | Reset | Changes discarded |

```bash
git reset --soft HEAD~1   # undo the last commit, keep its changes staged
git reset HEAD~1          # undo the last commit, keep its changes unstaged
git reset --hard HEAD~1   # undo the last commit and throw its changes away
```

`HEAD~1` means one commit before the current one.

Be careful with `--hard`. It also discards uncommitted edits to tracked files. Those edits were never committed, so Git cannot bring them back. Run `git status` first.

## git revert: undo by adding a commit

```bash
git revert 9f8e7d6
```

Revert creates a new commit that applies the opposite changes of the commit you name. The original commit stays where it is, so history only grows. Your teammates simply pull the new commit, and nothing they have is rewritten. That is why revert is the safe undo for shared branches. Git opens your editor for the message; `--no-edit` accepts the default. To revert a merge commit, add `-m 1` to say which parent to keep.

## git rebase: replay your commits on a new base

Say your feature branch started from `main`, and `main` has moved on since. While on your branch, run:

```bash
git switch feature
git rebase main
```

Git sets your commits aside, moves your branch to the tip of `main`, then replays each commit on top, one by one. The result is a straight line of history, as if you had started from the latest `main`.

Each replayed commit is a new commit with a new hash. If you had already pushed the old ones, you would have to force push, and anyone holding the old commits is out of step. So rebase your own work that nobody else has built on.

If a conflict stops the rebase, fix the files, stage them with `git add`, and run `git rebase --continue`. To give up and go back to where you started, run `git rebase --abort`.

## Recovering with reflog

The **reflog** (reference log) is a local record of every place HEAD has pointed: commits, resets, rebases, checkouts and switches. When a reset or a bad rebase makes commits disappear, they are usually still in the repository. They are just not on a branch any more, and the reflog shows their hashes.

```bash
git reflog
```

The newest entry is `HEAD@{0}`, your current position. `HEAD@{1}` is where you were one move before, and so on. To recover, either move your branch back with `git reset --hard HEAD@{1}`, or put a new branch on the lost commit with `git branch rescue <hash>`.

Limits to know:

- It is local only. It is not pushed and not included when someone clones.
- Entries expire. By default Git keeps them for 90 days, and 30 days for entries that point at commits no longer on any branch (see `gc.reflogExpire` in `git help config`). Do not wait months to recover something.
- It only records commits. Edits you never committed, then lost to a hard reset, are not in it.

## Worked example

On a local branch you meant to undo one commit, but you typed `git reset --hard HEAD~2`. Two commits are gone from `git log`.

```bash
git reflog
```

The output starts with a line such as `3c4d5e6 HEAD@{0}: reset: moving to HEAD~2`, followed by `9f8e7d6 HEAD@{1}: commit: Add form validation`. The second line is where your branch was just before the mistake.

```bash
git reset --hard HEAD@{1}
git log --oneline
```

The log shows both commits again. If those commits had already been pushed and you needed to undo one of them for the team, you would run `git revert` on it and push instead.

## Try it

You need Git installed with `user.name` and `user.email` configured.

1. Create a practice repository: `mkdir undo-practice && cd undo-practice && git init`
2. Make three commits:
   ```bash
   for n in 1 2 3; do echo "line $n" >> notes.txt; git add notes.txt; git commit -m "Add line $n"; done
   ```
3. Run `git log --oneline`. You see three commits.
4. Run `git reset --soft HEAD~1`, then `git status`. `notes.txt` is staged. Commit it again: `git commit -m "Add line 3 again"`.
5. Run `git reset --hard HEAD~2`, then `git log --oneline`. Only one commit is left.
6. Run `git reflog`. `HEAD@{1}` is the "Add line 3 again" commit. Run `git reset --hard HEAD@{1}` and check that `git log --oneline` shows three commits.
7. Run `git revert HEAD --no-edit`. The log now has four commits, and `cat notes.txt` shows only lines 1 and 2.
8. Clean up: `cd ..` and `rm -rf undo-practice`.

## Common mistakes

- Running `git reset --hard` with uncommitted edits you still wanted. Check `git status` first.
- Resetting or rebasing a branch others have pulled, instead of reverting.
- Assuming a commit is lost forever after a reset. Check `git reflog` first.
- Looking for reflog entries in a fresh clone. The reflog lives only in the repository where the moves happened.
- Struggling through a confusing rebase instead of running `git rebase --abort` and starting again.

## Key terms

- **HEAD**: Git's marker for your current position, usually the current branch.
- **Branch pointer**: the reference that names a branch's latest commit.
- **Reset**: moves the branch pointer to another commit, in soft, mixed or hard mode.
- **Revert**: a new commit that undoes an earlier commit.
- **Rebase**: replays commits on top of a new base, creating new commits.
- **Reflog**: a local log of every position HEAD has had.
- **Shared history**: commits that other people already have.
