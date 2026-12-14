# Merge vs rebase, and force-pushing safely

You have tidied your feature branch with a rebase. Now you try to push, and Git rejects it. A search online says "just add `--force`". That advice works, but it can also delete a teammate's work without any warning. This lesson shows you when to merge, when to rebase, and how to update a pushed branch safely.

## Merge and rebase do different things to history

Both commands bring work from one branch into another. The difference is what happens to the commits.

- A **merge** joins two histories. Every existing commit stays exactly as it was. When both branches have moved on, Git adds a merge commit with two parents.
- A **rebase** replays your commits, one by one, on top of a new starting point (the *base*). The result is a straight, linear history.

The key detail: a rebase creates **new commits with new hashes**, even when the changes inside them are identical. The old commits are replaced.

| | Merge | Rebase |
|---|---|---|
| Existing commits | Kept as they are | Replaced by new copies |
| History shape | Shows where branches joined | Straight line |
| Safe on shared branches | Yes | No |
| Needs a force push afterwards | No | Yes, if the branch was already pushed |

## The golden rule of rebasing

**Do not rebase commits that other people have already built on.**

If a teammate based work on your old commits and you replace them with new ones, their history and yours no longer match. When they pull, they get duplicate commits and confusing conflicts.

In practice:

- Rebase your own, unshared commits freely.
- On shared branches such as `main`, use merge or revert instead.
- Rewriting your own feature branch is usually fine, even after pushing, as long as nobody else commits to it, or they know it is coming.

## Updating a feature branch before a pull request

A common and safe use of rebase is to bring your feature branch up to date with `main` before you open a pull request. The pull request then shows only your changes, and you solve conflicts before review instead of during it.

```bash
git switch feature/contact-page
git fetch origin
git rebase origin/main
```

If a commit conflicts, Git stops. Fix the file, stage it and continue:

```bash
git add index.html
git rebase --continue
```

If things go wrong, `git rebase --abort` returns the branch to where it was before you started.

## Why a rebased branch needs a force push

GitHub still has your old commits on the branch. Your local branch now has new commits that do not build on them. A normal push would remove the old commits, so Git rejects it as a non-fast-forward push. To replace the remote branch, you need a force push. The question is which kind.

## `--force` vs `--force-with-lease`

- `git push --force` says: make the remote branch match mine, no matter what is there. Any commit pushed by someone else since you last fetched is removed from the remote.
- `git push --force-with-lease` first checks that the remote branch is still where your remote-tracking branch (for example `origin/feature/contact-page`) says it was when you last fetched. If someone has pushed since then, the push is refused and Git reports "stale info".

One caution: the lease compares against your last fetch. If you run `git fetch` and do not look at what arrived, the lease passes anyway and you can still overwrite new work. Always inspect after fetching. Newer versions of Git also offer `--force-if-includes` to add an extra check; see the official `git push` documentation for details.

## Block force pushes on main with a ruleset

Good habits help, but the safest `main` is one where force pushes are impossible. On GitHub, you do this with a branch ruleset:

1. Open the repository, then **Settings > Rules > Rulesets**.
2. Choose **New ruleset > New branch ruleset**.
3. Give it a name, set **Enforcement status** to **Active**.
4. Under **Target branches**, choose **Add target > Include default branch**.
5. Under rules, tick **Block force pushes** (and usually **Restrict deletions**).

Any force push to `main` is now rejected by GitHub with a message that names the rule, even with `--force-with-lease`. Feature branches stay outside the ruleset, so you can still tidy and update them.

## Worked example

Asha and Ravi share `feature/contact-page`.

1. Ravi pushes commit R to the branch.
2. Asha, who has not fetched, rebases the branch onto `main` and runs `git push --force`. Commit R disappears from GitHub. Nobody is warned. Ravi still has R on his machine, so it can be recovered, but only if someone notices.
3. Replay the same story with `git push --force-with-lease`. Git sees that the remote branch moved since Asha's last fetch and refuses the push.
4. Asha runs `git fetch`, inspects the new commit with `git log HEAD..origin/feature/contact-page`, brings Ravi's work into her branch, and pushes again with the lease. Nothing is lost.

## Try it

This uses a local bare repository to play the role of GitHub, so you need only a terminal (a Codespace works well).

1. Create the shared repository and Asha's clone:

```bash
cd /tmp
git init --bare -b main shared.git
git clone shared.git asha
cd asha
echo "v1" > page.txt
git add page.txt
git commit -m "Add page"
git push -u origin main
git switch -c feature
echo "asha" >> page.txt
git commit -am "Asha: add line"
git push -u origin feature
```

2. Let Ravi push a commit to the same branch:

```bash
cd /tmp
git clone -b feature shared.git ravi
cd ravi
echo "ravi" > ravi.txt
git add ravi.txt
git commit -m "Ravi: add file"
git push
```

3. Back as Asha, rewrite your commit without fetching, then push with the lease:

```bash
cd /tmp/asha
git commit --amend -m "Asha: add a line to the page"
git push --force-with-lease
```

The push is rejected and Git reports "stale info", because the branch moved.

4. Now try a plain force push and check the remote:

```bash
git push --force
git log origin/feature --oneline
```

The push succeeds and Ravi's commit is no longer on the shared branch. Run `git log --oneline` in `/tmp/ravi` to see that it still exists only on his machine.

5. Clean up:

```bash
rm -rf /tmp/shared.git /tmp/asha /tmp/ravi
```

## Common mistakes

- Rebasing `main` or another shared branch, then force-pushing it for everyone.
- Using `--force` out of habit when `--force-with-lease` would have protected a teammate.
- Running `git fetch` just before a lease push without looking at what arrived, which defeats the check.
- Rebasing a branch someone else is working on without telling them first.
- Leaving `main` without a ruleset, so one mistaken force push can rewrite it.

## Key terms

- **Rebase**: replaying commits on top of a new base, creating new commits with new hashes.
- **Golden rule of rebasing**: do not rebase history others have built on.
- **Force push**: a push that replaces the remote branch even when it is not a fast-forward.
- **`--force-with-lease`**: a force push that is refused if the remote branch moved since your last fetch.
- **Remote-tracking branch**: your local record of where a remote branch was, such as `origin/main`.
- **Ruleset**: a set of GitHub rules applied to branches or tags, such as **Block force pushes**.
