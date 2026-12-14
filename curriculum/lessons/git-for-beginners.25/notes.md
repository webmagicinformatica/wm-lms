# Interview questions on Git and GitHub

An interviewer asks you to explain the difference between merge and rebase. You have done both many times, yet the answer comes out in a tangle. Knowing Git and explaining Git are different skills, and the second one needs practice.

These ten questions come up often in developer and DevOps interviews. Each one has a short model answer that you can say in under a minute. Every answer is built from work you have already practised.

## A shape for every answer

Interviewers listen for clear thinking more than for memorised definitions. Give each answer four parts:

1. **Define it** in one sentence.
2. **Say why it matters** for the team or the history.
3. **Give a real example.** Your capstone repository is a good source, because you can point to an actual pull request, ruleset or release.
4. **Name the trade-off or the risk.** This shows that you know when not to use something.

## The ten questions at a glance

| Question | Short answer |
|---|---|
| Git vs GitHub? | Git is a local tool; GitHub hosts repositories and adds collaboration |
| What is the staging area? | Where you prepare the next commit |
| Fetch vs pull? | Fetch downloads; pull fetches, then merges or rebases |
| What is a branch? | A movable pointer to a commit |
| Merge vs rebase? | Merge keeps history as it happened; rebase makes it linear |
| How do you resolve a conflict? | Edit, remove the markers, stage, commit, check |
| How do you recover a lost commit? | Find it in the reflog and create a branch at it |
| Reset vs revert? | Reset rewrites history; revert adds an undo commit |
| How do you protect main? | A ruleset: pull requests, approvals, checks, no force pushes |
| You committed a secret. What now? | Rotate it first, then clean history |

## The basics

**Git vs GitHub.** Git is a version control tool. It runs on your machine and records snapshots of your project. GitHub hosts Git repositories and adds collaboration: pull requests, issues, Actions and permissions. You can use Git without GitHub.

**The staging area.** It sits between your working tree and the repository. You add exactly the changes you mean, even part of a file with `git add -p`. Then `git commit` records only what is staged.

**Fetch vs pull.** `git fetch` downloads new commits and updates remote-tracking branches such as `origin/main`, but it leaves your work alone. `git pull` is a fetch followed by a merge, or by a rebase if you ask for one with `--rebase` or the `pull.rebase` setting.

**What a branch is.** A branch is a movable pointer to a commit, and `HEAD` points to the branch you are on. When you commit, the pointer moves forward. That is why branches are cheap to create.

## History questions

**Merge vs rebase.** A merge joins two histories and may add a merge commit with two parents. A rebase replays your commits on a new base, so the history is linear, but the commits get new hashes. Add the golden rule: do not rebase commits that others have built on. If you must update your own pushed branch, use `git push --force-with-lease`. It refuses if someone else pushed first.

**Resolving a conflict.** Git stops and marks the file with `<<<<<<<`, `=======` and `>>>>>>>`. You edit the file to the result you want, remove the markers, stage it and commit. Then say how you checked the result, and that `git merge --abort` backs you out. Small, short-lived branches make conflicts rarer.

**Recovering a lost commit.** `git reflog` records where `HEAD` has been. Find the commit you lost and create a branch at it. The reflog is local to your clone, and its entries expire after a while.

**Reset vs revert.** Reset moves the branch pointer back, so it rewrites history. `--soft` keeps the changes staged, `--mixed` (the default) keeps them unstaged, and `--hard` throws them away. Revert adds a new commit that undoes an earlier one. History stays intact, and nobody who already pulled is affected. Use reset for your own local commits before you push, and revert for anything already on a shared branch.

## Team questions

**Protecting main.** Use a ruleset or a branch protection rule. Require a pull request with approval and passing status checks, and block force pushes and deletions. Add a `CODEOWNERS` file so the right reviewers are requested.

**A committed secret.** Treat it as compromised and rotate it first. Then clean it from history, because deleting the file in a new commit leaves it in older commits. Secret scanning and push protection on GitHub help you catch leaks early.

## Worked example: rescue after a hard reset

Someone runs a hard reset, and two commits disappear from the branch:

```bash
git reset --hard HEAD~2
git reflog
```

In the reflog, entry `HEAD@{0}` is the reset itself. Entry `HEAD@{1}` is where the branch was just before it. Create a branch at that entry, and both commits are back:

```bash
git switch -c rescue HEAD@{1}
git log --oneline
```

## Try it

1. In a Codespace or any terminal, create a practice repository: `mkdir interview-practice && cd interview-practice && git init`
2. Make three commits: `for n in 1 2 3; do echo "line $n" >> notes.txt; git add notes.txt; git commit -m "Add line $n"; done`. If Git asks who you are, set `user.name` and `user.email` as you did during setup.
3. Run `git reset --hard HEAD~2`. `git log --oneline` now shows one commit.
4. Run `git reflog`, then `git switch -c rescue HEAD@{1}`. `git log --oneline` shows all three commits again.
5. Pick three questions from the table. Answer each one aloud with a one-minute timer, using the four-part shape.
6. Clean up: `cd .. && rm -rf interview-practice`

## Common mistakes

- Reciting a definition with no example. Tie each answer to something you have done.
- Suggesting a hard reset and a force push to undo a commit on a shared branch. Use revert.
- Saying that fetch and pull do the same thing.
- Saying that deleting a leaked secret in a new commit is enough. Rotate it first.
- Using `--force` when `--force-with-lease` would protect a teammate's work.

## Key terms

- **Staging area**: where you prepare the exact contents of the next commit.
- **Remote-tracking branch**: a local record of a remote branch, such as `origin/main`, updated by fetch.
- **Reflog**: a local log of where `HEAD` and your branches have pointed.
- **Revert**: a new commit that undoes an earlier commit without rewriting history.
- **Ruleset**: a set of GitHub rules that controls how changes reach a branch.
