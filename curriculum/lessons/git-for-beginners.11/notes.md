# Tracking branches, fetch vs pull, and pull --rebase

You and a teammate cloned the same repository on Monday. By Wednesday you each have commits the other does not have. You run `git push`, and Git refuses. Nothing is broken. Git is telling you that the copy on GitHub has moved on since you last looked. This page shows you how to read those messages and how to fix a rejected push cleanly.

## Origin and the remote URL

When you clone a repository, Git records where it came from and names that remote `origin`. A remote is a short nickname for a URL. To see it:

```bash
git remote -v
```

You get two lines with the same URL, one for fetch and one for push, for example `origin  https://github.com/my-org/my-site.git (fetch)`.

## Upstream tracking branches

Each local branch can track a branch on a remote. That remote branch is its **upstream**. A cloned `main` already tracks `origin/main`. A branch you create yourself has no upstream until you set one, usually on its first push:

```bash
git push -u origin feature/footer
```

`-u` is short for `--set-upstream`. From then on, a plain `git push` or `git pull` on that branch knows where to go. To see every local branch and what it tracks:

```bash
git branch -vv
```

A line such as `* main 3f2a1c9 [origin/main: ahead 1, behind 2] Add footer` shows the upstream in square brackets, with the counts.

## Reading ahead and behind

Your clone keeps a local copy of each remote branch, called a **remote-tracking branch** (for example `origin/main`). `git status` compares your branch with that copy and counts the commits each side has that the other does not.

| `git status` says | Meaning | What to do |
|---|---|---|
| up to date with 'origin/main' | Same commits as at your last fetch | Fetch to be sure |
| ahead of 'origin/main' by 1 commit | You have a commit to push | `git push` |
| behind 'origin/main' by 2 commits, and can be fast-forwarded | Commits are waiting for you | `git pull` |
| have diverged, and have 1 and 2 different commits each | Both sides have new work | `git pull --rebase`, then push |

The important detail: `origin/main` only changes when you fetch or pull. If you have not fetched for a while, `git status` can say "up to date" when GitHub has new commits.

## Fetch, then inspect

`git fetch` downloads new commits and updates `origin/main`. It never changes your branch or your files, so it is safe to run at any time, and it lets you look before you act:

```bash
git fetch
git status
git log --oneline main..origin/main
git diff main origin/main
```

`main..origin/main` means "commits on `origin/main` that are not on `main`". The diff shows the actual changes.

## Pull: fetch, then integrate

`git pull` runs a fetch and then integrates the new commits into your current branch. If you have no new commits of your own, Git simply moves your branch forward (a fast-forward). If both sides have new commits, Git must either merge or rebase. When you have not chosen, recent versions of Git stop and ask you to pick one.

A simple way to remember the difference: **fetch is collecting the post and reading it; pull is collecting it and acting on it straight away.**

## Why many teams prefer pull --rebase

A merge pull on a diverged branch creates an extra merge commit that only records that you synced. When every developer does this every day, the history fills with noise.

`git pull --rebase` sets your local commits aside, brings in the remote commits, then replays your commits on top. The result is a **linear history**: one straight line of commits that is easier to read, review and search. Your replayed commits get new hashes, which is fine because you have not pushed them yet.

To make it your default:

```bash
git config --global pull.rebase true
```

Whatever you choose, agree one setting as a team.

## When a push is rejected

If GitHub has commits you do not have, your push cannot simply move `main` forward, so Git rejects it:

```text
error: failed to push some refs to 'https://github.com/my-org/my-site.git'
hint: Updates were rejected because the remote contains work that you do not
hint: have locally.
```

The line marked rejected ends with `fetch first` if you have not fetched those commits yet, or `non-fast-forward` if you fetched but did not integrate them. The fix is the same:

```bash
git pull --rebase
git push
```

If the rebase stops on a conflict, edit the file, run `git add <file>`, then `git rebase --continue`. To back out, run `git rebase --abort`. Do not use `git push --force` here: it replaces the remote branch with yours and deletes your teammate's commits.

## Worked example

Asha and Ravi start from the same `main`. Ravi pushes two commits. Asha commits one change and runs `git push`, which is rejected. She runs `git fetch` and `git status`: diverged, 1 and 2 different commits each. She runs `git pull --rebase`, so Ravi's two commits come in and her commit is replayed on top. `git status` now says ahead by 1. She pushes, and `git log --oneline --graph` shows three commits in a straight line, with no merge commit.

## Try it

1. Open your `my-site` repository in a Codespace. Run `git remote -v` and `git branch -vv` and find `origin` and the upstream.
2. Clone a second copy to play the teammate (replace `YOUR-USERNAME`): `git clone https://github.com/YOUR-USERNAME/my-site.git ~/teammate`
3. In the teammate copy, commit and push a change: `cd ~/teammate && echo "Teammate note" >> README.md && git commit -am "Add teammate note" && git push`
4. Go back with `cd /workspaces/my-site` and run `git status`. It still says up to date. Run `git fetch`, then `git status` again: now behind by 1.
5. Make your own commit: `echo "Local note" > notes.txt && git add notes.txt && git commit -m "Add notes file"`. `git status` now says diverged.
6. Run `git push` and read the rejection. Then run `git pull --rebase` and `git push`. Check `git log --oneline --graph -5`: a straight line.
7. Clean up: run `rm -rf ~/teammate`, then stop the Codespace at github.com/codespaces. The two practice commits can stay in `my-site`.

## Common mistakes

- Trusting "up to date" without running `git fetch` first.
- Using `git push --force` to get past a rejected push, which deletes other people's commits.
- Forgetting `-u` on a new branch's first push, then seeing Git say there is no tracking information when you pull.
- Running `git pull --rebase` with uncommitted changes. Git refuses; commit or stash them first.

## Key terms

- **Remote**: a named link to another copy of the repository, such as `origin`.
- **Upstream**: the remote branch a local branch tracks.
- **Remote-tracking branch**: your local copy of a remote branch, such as `origin/main`, updated by fetch.
- **Ahead / behind**: commits your branch has that the upstream does not, and the reverse.
- **Fast-forward**: moving a branch pointer forward when there is no diverging work.
- **Linear history**: a history with no merge commits, one straight line.
