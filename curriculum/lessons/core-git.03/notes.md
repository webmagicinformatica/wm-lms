# Branches and merging

You're halfway through a new search feature when someone asks for a quick fix to the footer. Your unfinished work is spread across several files, and none of it is ready to share. You need a way to keep the two pieces of work apart and bring them together later. That's what branches and merging are for.

## What a branch is and why it matters

A **branch** is a separate line of work inside the same repository. Commits you make on a branch don't affect any other branch until you choose to merge them.

Most repositories start with one branch, usually called `main`. Older repositories often call it `master`. It holds the work everyone agrees on.

In Git, a branch is cheap. It's a movable pointer to a commit, not a copy of your files, so creating one is instant. That's why teams usually create a new branch for each feature or fix, merge it when it's ready, and then delete it.

## How branching and merging work

1. You start on `main` and create a branch, for example `feature/search`. Git switches you onto it.
2. Each commit you make moves `feature/search` forward. `main` stays where it was.
3. You can switch back to `main` at any time. When you switch, Git updates the files in your working folder to match that branch.
4. When the feature is ready, you switch to `main` and merge `feature/search` into it.
5. You delete the branch label, because its commits are now part of `main`.

You always merge *into* the branch you are on. `git merge feature/search` means "bring the work from `feature/search` into my current branch".

## Key commands

| Command | What it does |
|---|---|
| `git branch` | Lists local branches; `*` marks the current one |
| `git switch -c <name>` | Creates a branch and switches to it |
| `git switch <name>` | Switches to an existing branch |
| `git merge <name>` | Merges `<name>` into the current branch |
| `git branch -d <name>` | Deletes a branch that has been merged |
| `git log --oneline --graph --all` | Draws the history of every branch |

You may see `git checkout -b <name>` in older guides. It does the same job as `git switch -c <name>`.

## Two kinds of merge

What `git merge` does depends on whether both branches have moved.

- **Fast-forward.** If `main` has no new commits since you created the branch, Git simply moves `main` forward to the branch's latest commit. No new commit is created and the history stays a straight line. The merge output says `Fast-forward`.
- **Merge commit.** If both branches have new commits, Git combines them and records a **merge commit**. A merge commit has two parents, one from each line of work. Git opens your editor for the merge message; the `--no-edit` option accepts the default message instead.

If both branches changed the same lines, Git can't decide which version to keep and stops with a merge conflict. Conflicts are a topic of their own. For now, keep branches small and short-lived so conflicts stay rare.

## Worked example

This example creates a small repository, works on two branches and merges them. It assumes you have already set `user.name` and `user.email` in Git.

```bash
mkdir branch-demo
cd branch-demo
git init -b main
echo "<h1>Home</h1>" > index.html
echo "<footer>Contact us</footer>" > footer.html
git add .
git commit -m "Add home page and footer"

git switch -c feature/search
echo '<input type="search">' >> index.html
git commit -am "Add search box"

git switch main
echo "<footer>Contact us today</footer>" > footer.html
git commit -am "Fix footer text"

git merge --no-edit feature/search
git log --oneline --graph --all
git branch -d feature/search
```

The branch changes `index.html` and `main` changes `footer.html`, so both lines have moved and they don't touch the same lines. Git creates a merge commit, and `git branch -d` then removes the merged branch label.

## Reading the history graph

`git log --oneline --graph --all` prints one line per commit and draws how the commits connect. `--all` includes every branch, not just the one you're on. Run just before the delete step, the output looks like this (your hashes will be different):

```text
*   7c1d2e4 (HEAD -> main) Merge branch 'feature/search'
|\
| * 3b9a0f1 (feature/search) Add search box
* | 9e4f5a2 Fix footer text
|/
* 1a2b3c4 Add home page and footer
```

- Each `*` is a commit. The newest is at the top.
- The lines on the left show how commits connect. Here, two lines split after the first commit and join again at the merge commit.
- Names in brackets show where each branch points. `HEAD -> main` means you are currently on `main`.

## Try it

1. Run the worked example in a terminal, up to and including `git commit -am "Fix footer text"`.
2. Run `git log --oneline --graph --all` before merging. You should see the two branches as separate lines.
3. Run the merge and the log again, and find the merge commit and its two parents.
4. Delete the branch, then create another with `git switch -c feature/about`, commit a change, switch to `main` and merge it. This time the output says `Fast-forward`, because `main` didn't move.
5. Clean up: leave the folder and delete it with `cd .. && rm -rf branch-demo`.

## Common mistakes

- **Committing on the wrong branch.** The first line of `git status` says `On branch ...`. Check it before you commit.
- **Merging in the wrong direction.** Switch to the branch that should receive the work first, then merge the other branch into it.
- **Switching with uncommitted changes.** Git carries them to the other branch, or refuses to switch if they would be overwritten. Commit first.
- **Forcing a delete too early.** `git branch -d` refuses to delete an unmerged branch. `-D` deletes it anyway, and its commits become hard to find.
- **Long-lived branches.** The longer a branch lives, the more it drifts from `main` and the more likely conflicts become.

## Key terms

- **Branch**: a movable pointer to a commit, used for a separate line of work.
- **main**: the usual name of a repository's default branch.
- **HEAD**: Git's marker for the branch you are currently on.
- **Merge**: bringing the commits of one branch into another.
- **Fast-forward**: a merge where Git only moves the branch pointer forward.
- **Merge commit**: a commit with two parents that joins two lines of work.
