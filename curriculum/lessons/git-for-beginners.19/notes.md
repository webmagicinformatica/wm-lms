# Detached HEAD, wrong branch and other common rescues

You check out an old commit to look around, fix a typo, commit, and switch back to `main`. The fix seems to have vanished. Or you notice that your last commit went onto `main` instead of a feature branch. Situations like these feel alarming, but Git rarely loses committed work. Most rescues take one or two commands once you know what happened.

## Before you fix anything

- **Read `git status`.** It tells you which branch you are on, or that you are on no branch at all.
- **Look at the graph** with `git log --oneline --graph --all` to see where every branch points.
- **Ask: has this been pushed?** If the commits exist only on your machine, you can rewrite them (for example with `reset`). If others may have them, add new commits instead (for example with `revert`).
- **Remember the reflog.** `git reflog` records every place `HEAD` has been, so a commit you think you lost is usually still listed there.

## Detached HEAD

Normally `HEAD` points to a branch, and the branch points to a commit. In **detached HEAD** state, `HEAD` points straight at a commit with no branch in between. You get there by checking out a commit hash or a tag, for example `git checkout <hash>` or `git switch --detach <hash>`.

Looking around is safe. The risk is that any commit you make belongs to no branch. When you switch away, nothing points to it, so it drops out of `git log` and seems to disappear. Git warns you that you are leaving commits behind and prints their hash.

Fix it while you are still detached:

```bash
git switch -c rescue
```

This creates a branch at your current commit, so the work is safe. If you already switched away, find the hash in the reflog (or in Git's warning) and point a branch at it:

```bash
git reflog
git branch rescue <hash>
```

Note that `git stash` does not help here: it saves uncommitted changes, not commits.

## Worked example: committed on the wrong branch

You meant to start `feature/footer` but committed on `main`, and you have **not pushed**. Move the commit; don't redo it:

```bash
git status                     # make sure the working tree is clean
git branch feature/footer      # new branch points at your commit
git reset --hard HEAD~1        # move main back one commit
git switch feature/footer      # carry on with your work
```

Use `HEAD~3` for three commits, or `git reset --hard origin/main` to make `main` match the remote again. Two warnings:

- `reset --hard` throws away uncommitted changes. That is why you check `git status` first.
- If `main` was already pushed, don't reset it. Revert the commits on `main` instead.

## Diverged branches after a rebase

You rebase a branch you already pushed, and `git status` says something like:

```text
Your branch and 'origin/feature/footer' have diverged,
and have 3 and 3 different commits each, respectively.
```

This is expected. A rebase rewrites commits, so they get new hashes, while the remote still holds the old ones.

- **Don't run `git pull`.** It would merge the old copies with the new ones, and every change would appear twice.
- **If the branch is yours alone**, check `git log --oneline origin/feature/footer` to confirm the remote holds only your old commits, then push with `git push --force-with-lease`. It replaces the remote branch, but refuses if someone pushed to it since you last fetched.
- **If teammates use the branch**, talk to them first. Rewriting shared history is the real problem.

## Delete untracked files safely

`git clean` deletes **untracked** files: files Git has never stored. Git has no copy of them, so they cannot be recovered from Git.

| Command | What it does |
|---|---|
| `git clean -n` | Dry run: lists what would be deleted |
| `git clean -f` | Deletes untracked files |
| `git clean -fd` | Also deletes untracked folders |
| `git clean -fx` | Also deletes ignored files such as `.env` |
| `git clean -i` | Asks about each file |

Always run `-n` first and read the list.

## Bring back one file

To get one file back as it was in an older commit, find the commit, then restore from it:

```bash
git log --oneline -- index.html
git restore --source=HEAD~3 index.html
```

Only that file changes; the rest of your working tree stays as it is. Review it, then commit it like any other change. Add `--staged --worktree` to stage it at the same time. To bring back a deleted file, restore from the parent of the commit that deleted it: `git restore --source=<hash>~1 path/to/file`.

## Undo a bad merge

| Situation | Command |
|---|---|
| Conflicts, merge not finished | `git merge --abort` |
| Merge finished, not pushed | `git reset --hard ORIG_HEAD` |
| Merge already pushed | `git revert -m 1 <merge-hash>` |

Before a merge, Git saves your previous position in `ORIG_HEAD`. Rebase and reset update it too, so if you have run one of those since, use the reflog to find the right commit.

`git revert -m 1` keeps parent 1 of the merge, the branch you merged into, and adds a new commit that undoes the rest. It is safe on shared branches. One catch: after the revert, Git still treats that branch's commits as merged. To merge the branch again later, revert the revert first.

## Try it

Use your `my-site` repository in a Codespace, or any practice repository with a few commits. Don't push anything during these steps.

1. Run `git switch --detach HEAD~1`, edit `index.html` and commit. Read `git status`, then run `git switch -c rescue`.
2. Run `git switch main`, make a small commit there, then run `git branch oops-fix` and `git reset --hard HEAD~1`. Check the result with `git log --oneline --graph --all`.
3. Create a file called `junk.txt`, run `git clean -n`, read the list, then run `git clean -f`.
4. Run `git restore --source=HEAD~2 index.html`, look at `git diff`, then run `git restore index.html` to put it back.
5. Clean up: run `git switch main`, then `git branch -D rescue oops-fix`, and stop the Codespace.

## Common mistakes

- Running `git pull` after rebasing a pushed branch, which duplicates every commit.
- Running `reset --hard` with uncommitted changes you wanted to keep.
- Running `git clean -fdx` without a dry run and losing `.env` or other ignored files.
- Resetting commits that are already on a shared branch instead of reverting them.
- Trying to merge a branch again after reverting its merge, without reverting the revert.

## Key terms

- **Detached HEAD**: `HEAD` points directly at a commit instead of a branch.
- **Reflog**: your local record of every place `HEAD` has been.
- **ORIG_HEAD**: a ref where Git saves your previous position before a merge, rebase or reset.
- **Untracked file**: a file in your folder that Git has never stored.
- **Diverged**: your local branch and its remote each have commits the other does not.
- **Mainline parent**: the parent of a merge commit that `revert -m` keeps.
