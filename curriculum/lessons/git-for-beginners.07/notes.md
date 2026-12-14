# HEAD and branch pointers: what a branch really is

You create a branch, switch to it, make a commit, and main stays exactly where it was. Git copied no files, but your work is still kept apart. To see why, you need two ideas. A branch is a pointer. HEAD tells Git which pointer you are using.

## A branch is a pointer to a commit

Every commit has a unique ID called a **hash**. Every commit also records the commit that came before it, called its **parent**. If you follow the parents back, you get your history.

A **branch** is simply a name that points to one commit. Git stores it as a tiny file under `.git/refs/heads/` that holds that commit's hash. Git sometimes packs many of these into one file, `.git/packed-refs`, but the idea is the same.

Think of a branch as a sticky note on a commit. This has some useful consequences:

- Creating a branch copies no files, so it is instant and costs almost nothing.
- When you commit on a branch, Git moves that branch's note forward to the new commit. That is why a branch seems to "grow".
- Two branches can point at the same commit.

## HEAD: the "you are here" marker

Git keeps one more pointer, called **HEAD**. It is the "you are here" marker on the map. Normally HEAD points to a branch, not straight to a commit. You can see this yourself:

```bash
cat .git/HEAD
```

If you are on main, the output is `ref: refs/heads/main`. When you commit, Git moves the branch that HEAD points to. HEAD comes along with it, because it points to that branch.

HEAD can also point straight at a commit. This is called **detached HEAD**. We deal with it when we look at common rescues.

## What moves when you run a command

| Command | Branch pointers | HEAD |
|---|---|---|
| `git branch feature` | A new pointer, `feature`, on the current commit | Does not move |
| `git switch feature` | No change | Moves to `feature`; your files change to match |
| `git commit` | The branch HEAD points to moves to the new commit | Follows that branch |
| `git branch -d feature` | The `feature` pointer is removed | Does not move |

Notice that `git branch` with a name only creates a branch. It does not switch to it.

## Creating and switching: git switch and git checkout

- `git switch <name>` moves HEAD to an existing branch.
- `git switch -c <name>` creates a branch at the current commit and switches to it in one step.
- `git switch -` takes you back to the branch you were on before.

Older guides use `git checkout <name>` and `git checkout -b <name>`. They do the same jobs. However, `checkout` also restores files and does several other jobs. That is why the newer `git switch` command was added just for changing branches. For restoring files there is `git restore`.

Sometimes a switch would overwrite your uncommitted changes. In that case Git refuses and tells you which files are in the way. Commit or stash them first.

## Listing and deleting branches

`git branch` lists your local branches. A star (`*`) marks the one HEAD points to. `git branch -v` also shows the last commit on each branch.

To delete a branch:

- `git branch -d <name>` is the **safe delete**. Sometimes the branch has commits that are not merged into the current branch, or into its upstream if it tracks one. Then Git refuses with a "not fully merged" error.
- `git branch -D <name>` is the **force delete**. It removes the branch even if its work is not merged.

Deleting a branch removes only the pointer, not the commits. But commits that no branch points at are easy to lose. Git keeps a record of where pointers have been, called the reflog. This means you can often recover them for a while; we come back to this when we look at recovering mistakes. Use `-D` with care.

Git also will not delete the branch you are currently on. Switch to another branch first.

## Naming branches

Branch names are free text, but teams usually agree on a pattern:

- a prefix for the kind of work: `feature/` for new work, `fix/` for bug fixes
- a short description in lowercase words joined by hyphens: `feature/contact-page`, `fix/footer-typo`
- optionally, an issue number that links the branch to its work: `fix/12-footer-typo`
- no spaces, and nothing very long

## Worked example

Start on main in the sample site, and create a branch for a contact page:

```bash
git branch
git switch -c feature/contact-page
cat .git/HEAD
```

`git branch` prints `* main`. `git switch -c` prints `Switched to a new branch 'feature/contact-page'`. `cat .git/HEAD` now prints `ref: refs/heads/feature/contact-page`. At this moment, both branches point at the same commit.

Now commit, and look at the graph:

```bash
echo "<h1>Contact</h1>" > contact.html
git add contact.html
git commit -m "Add contact page"
git log --oneline --graph --all
```

The top line shows your new commit, labelled `(HEAD -> feature/contact-page)`. The line below it shows the previous commit, labelled `(main)`. The feature branch moved. Main stayed where it was.

## Try it

1. Open a terminal in any repository with at least one commit and check out `main`. For example, use `my-site` in a Codespace.
2. Run `git branch -v` and `cat .git/HEAD`. Note the current branch.
3. Run `git switch -c fix/pointer-test`. Then run `git rev-parse main fix/pointer-test`. It prints two hashes, and they are the same.
4. Make a commit:

```bash
echo "test" > pointer-test.txt
git add pointer-test.txt
git commit -m "Test pointer move"
```

5. Run `git rev-parse main fix/pointer-test` again. Now the hashes differ, because only your branch moved.
6. Run `git switch main`. Notice that `pointer-test.txt` disappears from your folder, because main never had it. Then run `git branch -d fix/pointer-test`. Git refuses, because the branch is not fully merged.
7. Clean up: run `git branch -D fix/pointer-test`. Then run `git branch` to confirm that only `main` is left.

## Common mistakes

- Expecting `git branch <name>` to switch you to the new branch. It only creates it. Use `git switch -c` to create and switch.
- Thinking a branch is a copy of your files. It is a pointer. Switching changes the files in your working tree to match its commit.
- Reaching for `-D` as soon as `-d` refuses. The refusal usually means some work is not merged yet, so check first.
- Trying to delete the branch you are on. Switch away first.
- Mixing naming styles, such as `Feature_Contact Page` and `fix-footer`. Agree on one pattern with your team.

## Key terms

- **Hash**: the unique ID of a commit.
- **Parent**: the commit that came before a commit.
- **Branch**: a movable, named pointer to a commit.
- **HEAD**: the pointer to your current branch, or to a commit when it is detached.
- **`git switch -c`**: create a branch and switch to it in one step.
- **Safe delete and force delete**: `git branch -d` and `git branch -D`.
