# Fast-forward vs three-way merges

You run `git merge` twice in one afternoon. The first time, Git prints `Fast-forward` and no new commit appears. The second time, it opens your editor and asks for a merge commit message. You typed the same command both times. The difference comes from the shape of your history. Once you can see that shape, you can predict what a merge will do before you run it.

## Two ways a merge can go

When you merge a branch into your current branch (usually `main`), Git asks one question: has the current branch moved since the other branch was created?

- **No.** The other branch simply continues from where `main` stops. Git moves the `main` pointer forward to the branch tip. This is a **fast-forward**.
- **Yes.** Each branch has commits the other does not have. Git combines the work and records the result in a new **merge commit**. This is a **three-way merge**.

The command is the same. The history decides the result.

## Fast-forward: Git just moves the pointer

A branch is only a pointer to a commit. Say `main` points at commit C1. You create `feature/footer` and add commits C2 and C3. Nobody commits to `main` in the meantime.

When you switch to `main` and run `git merge feature/footer`, Git sees that C3 is straight ahead of C1. It moves `main` to C3 and stops.

- No new commit is created.
- Nothing is combined, so there can be no conflict.
- The history stays a straight line. Afterwards, the graph shows no sign that a branch existed.

## Three-way merge: a commit with two parents

Now you create `feature/contact` from `main` and commit a contact page. Meanwhile, you fix a typo directly on `main`. The histories have split, so there is no straight line for the pointer to follow.

Git looks at three commits:

1. the tip of your current branch (the typo fix);
2. the tip of the branch you are merging (the contact page);
3. their **merge base**: the most recent common ancestor, where the two lines split.

Git compares each tip with the merge base, combines both sets of changes and creates a merge commit. A merge commit has **two parents**: the previous tip of `main` (the first parent) and the tip of the merged branch (the second parent). Git opens your editor with a default message such as `Merge branch 'feature/contact'`. Save and close it, and `main` moves to the new commit.

If both branches changed the same lines, Git cannot combine them on its own and stops with a conflict. That is a topic of its own.

## Keeping a record with --no-ff

A fast-forward can hide information you may want: which commits belonged to one feature, and when it joined `main`. The `--no-ff` option tells Git to create a merge commit even when a fast-forward is possible.

| Command | What happens |
|---|---|
| `git merge feature/x` | Fast-forwards if it can, otherwise makes a merge commit |
| `git merge --no-ff feature/x` | Always makes a merge commit |
| `git merge --ff-only feature/x` | Fast-forwards, or refuses and changes nothing |
| `git merge --no-edit feature/x` | Accepts the default merge message without opening the editor |

The cost of `--no-ff` is one extra commit for every merge. Some teams like that record; others prefer a straight line. Pick one approach and use it consistently.

## Reading the graph afterwards

`git log --oneline --graph` draws the history as text. Add `--all` to include every branch.

```text
*   c41d8a2 Merge branch 'feature/contact'
|\
| * 7e5f019 Add contact page
* | 2b9c3e1 Fix typo in heading
|/
* 9b7e2d0 Add footer links
* 5d3a8f6 Add footer
* 3f2a1c4 Add home page
```

- Each `*` is a commit.
- Where two lines meet at one `*`, that commit is a merge commit.
- The footer commits form a straight line: they arrived by fast-forward.

To confirm that a commit has two parents, run `git show --no-patch HEAD`. A merge commit shows a `Merge:` line with both parent hashes. `git log --merges` lists only merge commits.

## Cleaning up with git branch --merged

After a merge, the branch name still exists. `git branch --merged` lists the branches whose work is already in your current branch. Those are safe to delete with `git branch -d`. Git refuses `-d` for a branch that is not fully merged, which protects unmerged work. `git branch --no-merged` shows the opposite list.

## Worked example

```bash
git switch main
git merge feature/footer
# Updating 3f2a1c4..9b7e2d0
# Fast-forward

git merge --no-edit feature/contact
# Merge made by the 'ort' strategy.

git branch --merged
#   feature/contact
#   feature/footer
# * main
```

The first merge prints `Updating`, two short hashes and `Fast-forward`, then a summary of the changed files. It only moved the pointer. The second merge combined two lines of work, and Git names the merge strategy it used (current versions of Git use one called `ort`). Both feature branches are now listed as merged.

## Try it

1. In a Codespace or any terminal where Git is configured, create a practice repository:

```bash
mkdir ~/ff-demo && cd ~/ff-demo
git init -b main
echo "<h1>Home</h1>" > index.html
git add index.html
git commit -m "Add home page"
```

2. Add a branch with one commit and merge it. You should see `Fast-forward`.

```bash
git switch -c feature/footer
echo "<footer>Footer</footer>" >> index.html
git commit -am "Add footer"
git switch main
git merge feature/footer
```

3. Make the history split:

```bash
git switch -c feature/contact
echo "<h1>Contact</h1>" > contact.html
git add contact.html
git commit -m "Add contact page"
git switch main
echo "<p>Welcome</p>" >> index.html
git commit -am "Add welcome text"
```

4. Run `git merge --no-edit feature/contact`. Git reports `Merge made by` and a strategy name. There is no conflict because the branches changed different files.
5. Run `git log --oneline --graph --all`, then `git show --no-patch HEAD`, and find the `Merge:` line.
6. Run `git branch --merged`, then `git branch -d feature/footer feature/contact`.
7. Clean up: `cd ~ && rm -rf ~/ff-demo`.

## Common mistakes

- Expecting a merge commit after every merge, then wondering where the branch went in the graph. Fast-forwards leave none; use `--no-ff` if you want one.
- Merging while on the wrong branch. A merge always lands on the branch you are on, so check `git status` first.
- Using `git branch -D` to silence the "not fully merged" message. Check `git branch --merged` first.
- Treating a refused `--ff-only` merge as a fault. It means `main` has moved, so a fast-forward is not possible.

## Key terms

- **Fast-forward**: a merge that only moves the branch pointer forward; no new commit.
- **Three-way merge**: a merge that combines two tips using their merge base.
- **Merge base**: the most recent common ancestor of two branches.
- **Merge commit**: a commit with two parents that joins two lines of history.
- **--no-ff**: an option that always creates a merge commit.
