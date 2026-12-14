# Merge conflicts, calmly

You merge a branch and, instead of a quiet success, Git prints `CONFLICT` and stops. Some of your files now contain rows of arrows and equals signs. Nothing is broken. Git has combined everything it safely could, and it is asking you to make one decision it cannot make for you.

## What a merge conflict is

A merge conflict happens when two branches have changed the same lines of the same file in different ways since the point where they split. That common starting point is called the **merge base**. Git compares each branch with the merge base. If only one side changed a line, Git takes that change. If both sides changed it differently, Git cannot know which version you want, so it stops and asks you.

A few facts make conflicts less mysterious:

- Changes to **different lines**, even in the same file, are combined automatically.
- A **fast-forward** merge never conflicts. It only moves the branch pointer, so there is nothing to combine. Conflicts happen only in three-way merges.
- The same markers appear when a conflict happens during a rebase, a cherry-pick or `git stash pop`. What you learn here applies to all of them.

| Conflict type | What happened | What `git status` shows |
|---|---|---|
| Content | Both branches changed the same lines | `both modified` |
| Modify/delete | One branch edited a file, the other deleted it | `deleted by us` or `deleted by them` |
| Add/add | Both branches created a file with the same name and different contents | `both added` |

## What Git does when it stops

When a merge stops on a conflict:

1. Every file Git could combine is already merged and staged.
2. Each conflicted file is left in your working tree with **conflict markers** around the disputed lines.
3. The merge stays **in progress** until you finish it or abort it.

`git status` tells you where you are:

```text
On branch main
You have unmerged paths.
  (fix conflicts and run "git commit")
  (use "git merge --abort" to abort the merge)

Unmerged paths:
  (use "git add <file>..." to mark resolution)
        both modified:   README.md
```

## Reading conflict markers

```text
<<<<<<< HEAD
# Team Handbook
=======
# Project Guide
>>>>>>> feature/rename
```

- `<<<<<<< HEAD` starts **your side**: the branch you are on, the one you are merging into (often called "ours").
- `=======` divides the two versions.
- Below it is the **incoming side**, the branch you are merging in (often called "theirs"). It ends at `>>>>>>>` followed by that branch's name.

If you run `git config --global merge.conflictStyle diff3`, Git also shows the original text from the merge base, between a `|||||||` line and `=======`. Seeing what the line was before either change often makes the right answer clear.

## Resolving: the steps

1. Run `git status` and note every file under **Unmerged paths**.
2. Open each file and edit the marked region until it says what you want. You might keep your side, keep the incoming side, keep both, or write something new.
3. Delete all three marker lines.
4. Run `git add <file>`. For a conflicted file this does more than stage it: it tells Git the conflict is resolved.
5. Repeat for each file. When nothing is left under Unmerged paths, run `git commit`. Git has already prepared a message such as `Merge branch 'feature/rename'`. Accept it in the editor, or use `git commit --no-edit`. `git merge --continue` does the same job.

## Verify before you commit

Git trusts `git add` as your signal that a file is resolved. It does not check for leftover markers. If you stage a file with markers still in it, they are committed as part of the file. Check first:

```bash
git diff --check
git grep -n '<<<<<<<'
```

`git diff --check` warns about leftover conflict markers and whitespace errors. `git grep` searches the tracked files for the marker text. No output from either is what you want.

After you commit, `git log --oneline --graph` should show a merge commit with two parents. If the project has tests, or a page you can open, run them before you push. A file without markers can still be wrong.

## Backing out with git merge --abort

If the conflict is bigger than you expected, or you need to ask the person who wrote the other change, run:

```bash
git merge --abort
```

Your branch goes back to exactly how it was before the merge started. You can talk to a teammate and try again later. Commit or stash your own changes before you merge: if there were uncommitted changes when the merge started, abort cannot always restore them cleanly.

## Worked example

On `main`, the README heading was changed to `# Team Handbook`. On a branch called `feature/rename`, the same heading became `# Project Guide`.

```bash
git switch main
git merge feature/rename
```

Git prints:

```text
Auto-merging README.md
CONFLICT (content): Merge conflict in README.md
Automatic merge failed; fix conflicts and then commit the result.
```

You decide the heading should be `# Team Guide`. You replace the whole marked region with that one line, then finish and verify:

```bash
git diff --check
git add README.md
git commit --no-edit
git log --oneline --graph
```

The graph shows the merge commit joining both lines of history.

## Try it

You need Git with `user.name` and `user.email` already set.

1. Create a practice repository with one commit:
   ```bash
   mkdir conflict-practice && cd conflict-practice
   git init -b main
   echo "# Team Notes" > README.md
   git add README.md
   git commit -m "Add README"
   ```
2. Change the same line on two branches:
   ```bash
   git switch -c feature/rename
   echo "# Project Guide" > README.md
   git commit -am "Rename heading to Project Guide"
   git switch main
   echo "# Team Handbook" > README.md
   git commit -am "Rename heading to Team Handbook"
   ```
3. Run `git merge feature/rename`. You should see the CONFLICT message. Run `git status`, then open `README.md` and read the markers.
4. Run `git merge --abort`. `git status` should now report a clean working tree.
5. Merge again, edit the heading, remove the markers and run `git diff --check` (no output means clean). Then run `git add README.md` and `git commit --no-edit`, and look at `git log --oneline --graph`.
6. Clean up: `cd .. && rm -rf conflict-practice`.

## Common mistakes

- **Committing with markers still in the file.** Git does not stop you. Run `git diff --check` before you stage.
- **Keeping one side without reading the other.** The other change was made for a reason. Read both, and ask its author if you are unsure.
- **Running `git add .` too early.** It marks every file as resolved, including ones you have not looked at yet. Add files one at a time.
- **Forgetting the merge is still in progress.** Until you commit or abort, `git status` keeps reporting unmerged paths.
- **Deleting the folder and cloning again.** This can lose local work. `git merge --abort` is the safe way out.

## Key terms

- **Merge conflict**: Git cannot combine two changes to the same lines and asks you to decide.
- **Merge base**: the last commit both branches share; Git compares each side with it.
- **Conflict markers**: the `<<<<<<<`, `=======` and `>>>>>>>` lines Git writes into a conflicted file.
- **Ours and theirs**: your current branch (`HEAD`) and the incoming branch being merged.
- **Unmerged path**: a file with an unresolved conflict, listed by `git status`.
- **git merge --abort**: cancels an in-progress merge and returns the branch to its state before the merge.
