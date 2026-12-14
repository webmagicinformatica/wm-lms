# The three areas in practice: status, add, restore and diff --staged

You have edited three files. One change is finished, one is half done, and one is a quick experiment. If you commit everything at once, your history mixes finished work with unfinished work. Git solves this with a middle step between editing and committing: the **staging area**. Once you can see the three areas and move changes between them on purpose, you can build each commit exactly the way you want.

## The three areas

| Area | What it is | Parcel analogy |
|---|---|---|
| Working tree | The files in your project folder that you open and edit | Your desk |
| Staging area (also called the index) | A list of exactly what the next commit will contain | The open box |
| Repository | Every commit you have saved, stored in the hidden `.git` folder | Sealed, labelled parcels |

Think of packing a parcel. You pick things up from your desk and place them in the box one at a time. Nothing is sent until you seal and label the box. Sealing and labelling is the commit.

## How changes move between the areas

- `git add <file>` copies a change from the working tree into the staging area.
- `git commit` saves everything in the staging area as a new commit in the repository.
- `git restore --staged <file>` takes a file out of the staging area and puts back the version from the last commit. Your edits in the working tree stay where they are.
- `git restore <file>` replaces the file in your working tree with the staged copy. If you staged nothing, that is the last committed copy. Unstaged edits are thrown away, and Git cannot bring them back.

## Reading git status

`git status` tells you, at any moment, what is staged, what is changed but not staged, and which files Git is not tracking yet. It also prints hints with the commands you might want next:

```text
On branch main
Changes to be committed:
  (use "git restore --staged <file>..." to unstage)
        new file:   about.html

Changes not staged for commit:
  (use "git add <file>..." to update what will be committed)
  (use "git restore <file>..." to discard changes in working directory)
        modified:   index.html
```

`git status -s` gives a short format with two columns before each file name. The **left column is the staging area** and the **right column is the working tree**.

| Code | Meaning |
|---|---|
| `??` | Untracked: Git has never been told about this file |
| `A ` | New file, staged |
| `M ` | Modified, and the change is staged |
| ` M` | Modified, but not staged |
| `MM` | Modified: one change staged, another change not staged |
| `D ` | Deletion staged |
| `R ` | Rename staged |

## Three sizes of git add

- `git add about.html` stages one file.
- `git add .` stages every change in the current folder and everything below it, including new files and deleted files.
- `git add -p index.html` (p for patch) shows each **hunk**, a block of nearby changed lines, and asks whether to stage it. Common answers are `y` (stage), `n` (skip), `s` (split into smaller hunks) and `q` (quit). Type `?` to see all the choices.

`git add -p` only offers changes to files Git already tracks. Add a brand-new file by name first.

## git diff vs git diff --staged

| Command | Compares | Shows |
|---|---|---|
| `git diff` | Working tree with staging area | Changes you have not staged yet |
| `git diff --staged` | Staging area with last commit | What the next commit will hold |

`--cached` is another name for `--staged`. If `git diff` prints nothing, everything is staged. If `git diff --staged` prints nothing, your next commit would be empty.

## Removing and renaming

Removing and renaming also go through the staging area.

- `git rm old.html` deletes the file and stages the deletion in one step.
- `git rm --cached secrets.txt` stops tracking the file but leaves it on your disk. This helps when you committed something by mistake; when we look at keeping secrets out of Git and `.gitignore`, you will see the full clean-up.
- `git mv about.html about-us.html` renames the file and stages the change.

Git does not store renames. It notices them because the content of the old and new file is the same or very similar, and shows `renamed:` in `git status`.

## Worked example

You changed two separate parts of `index.html` and created `about.html`. Only the new page and the heading change are ready.

```bash
$ git status -s
 M index.html
?? about.html

$ git add about.html
$ git add -p index.html     # answer y for the heading hunk, n for the other
$ git status -s
A  about.html
MM index.html

$ git diff --staged         # the new page and the heading change
$ git diff                  # the other, unfinished change
$ git commit -m "Add about page and new heading"
```

After the commit, `git status -s` shows ` M index.html`: the unfinished change is still in your working tree, ready for a later commit.

## Try it

You need Git installed and your name and email set. A Codespace works well.

1. Create a practice repository:
   ```bash
   mkdir three-areas && cd three-areas && git init
   printf 'line one\nline two\n' > notes.txt
   git add notes.txt && git commit -m "Add notes"
   ```
2. Change the file and create a new one:
   ```bash
   echo 'line three' >> notes.txt
   echo 'buy milk' > todo.txt
   git status -s
   ```
   You should see ` M notes.txt` and `?? todo.txt`.
3. Stage only `notes.txt` with `git add notes.txt`, then run `git diff --staged` (shows `line three`) and `git diff` (shows nothing, because `todo.txt` is untracked).
4. Unstage it with `git restore --staged notes.txt` and run `git status -s` again. The line goes back to ` M`.
5. Rename and remove: `git add . && git commit -m "Add todo"`, then `git mv todo.txt tasks.txt` and `git rm notes.txt`. Run `git status` and read the `renamed:` and `deleted:` lines.
6. Clean up: `cd .. && rm -rf three-areas`.

## Common mistakes

- Running `git restore <file>` when you meant `git restore --staged <file>`. The first one discards your edits.
- Expecting `git diff` to show staged changes. Use `git diff --staged` before you commit.
- Editing a file after staging it and forgetting to stage it again. `MM` in `git status -s` warns you.
- Using `git rm` when you only wanted Git to stop tracking a file. Add `--cached` to keep it on disk.
- Running `git add -p` and wondering why a new file is missing. Add new files by name first.

## Key terms

- **Working tree**: the project files on your disk that you edit.
- **Staging area (index)**: the list of changes that will go into the next commit.
- **Repository**: the saved commits, kept in the `.git` folder.
- **Untracked file**: a file Git has never been asked to track.
- **Hunk**: a block of nearby changed lines that `git add -p` offers as one unit.
