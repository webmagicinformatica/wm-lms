# First repository: init, add, commit, log, diff

You change a few files, something stops working, and you cannot remember what they looked like this morning. Copying the folder to a backup with a date in its name helps for a while, but it soon becomes a mess. A Git repository solves this properly. It keeps a named, dated snapshot every time you ask it to, and it lets you compare any version with any other.

This lesson covers the five commands you will use every day: `git init`, `git status`, `git add`, `git commit`, and the two inspection commands `git log` and `git diff`.

## What a repository is

A **repository** is a project folder that Git is watching. Git keeps the whole history of the project in a hidden folder called `.git`, inside your project folder. Your own files stay where they are. Git only reads them when you ask it to.

If you delete the `.git` folder, the history is gone, but your current files stay.

## The basic loop

| Command | What it does |
|---|---|
| `git init` | Creates a new repository (the `.git` folder) in the current folder |
| `git status` | Shows which files are new, changed or staged |
| `git add <file>` | Stages a file's current version for the next commit |
| `git commit -m "message"` | Records everything staged as one commit |
| `git log` | Lists commits, newest first |
| `git diff` | Shows line-by-line changes that are not staged yet |

Your work moves through three places:

- **Working folder** (also called the working tree): the files you edit, exactly as you see them in your editor.
- **Staging area**: a waiting room for your next commit. `git add` copies the current version of a file here. Nothing is saved in history yet.
- **Repository**: `git commit` turns everything staged into a permanent snapshot, with your name, the date, your message and a unique ID called a **hash**.

## Starting a repository with git init

Run `git init` once, inside the folder you want to track. Git replies with a line that starts `Initialized empty Git repository in` followed by the path to the new `.git` folder. Depending on your settings, the first branch is called `main` or `master`.

`git status` is the command you will run most often. In a new repository with one new file, it says you are on your branch, that there are no commits yet, and it lists the file under **Untracked files**. Untracked means Git can see the file but is not recording it.

## Recording a snapshot: add and commit

Recording takes two steps:

1. `git add hello.txt` stages one file. `git add .` stages every change in the current folder and below.
2. `git commit -m "Add hello file"` records the staged changes. The `-m` option gives the message on the command line. Without it, Git opens your editor for the message.

Git prints the branch, a short form of the hash and your message, then a summary such as `1 file changed, 1 insertion(+)`.

Git needs your name and email before it can commit. If they are not set, the commit stops and Git asks who you are. Set them once:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## Inspecting: log and diff

`git log` lists commits, newest first. Each entry shows the full hash, the author, the date and the message. `git log --oneline` squeezes each commit onto one line: a short hash and the message. If the log is longer than the screen, Git shows it one page at a time. Press `q` to leave.

`git diff` shows which lines changed. The output names the file, and each added line starts with `+`. Removed lines start with `-`.

Learners often mix up `git status` and `git diff`:

| `git status` | `git diff` |
|---|---|
| Which files changed | Which lines changed |
| Lists untracked files | Ignores untracked files |
| Shows staged and unstaged changes | Shows unstaged changes by default |

Because plain `git diff` compares your working folder with the staging area, it goes quiet after `git add`. Use `git diff --staged` to see what is staged and about to be committed.

## Worked example

```bash
mkdir hello-git
cd hello-git
git init
echo "Hello, Git" > hello.txt
git status
git add hello.txt
git commit -m "Add hello file"
git log --oneline
echo "Second line" >> hello.txt
git diff
git add hello.txt
git commit -m "Add a second line"
git log --oneline
```

What you should see:

- After `git init`: the `Initialized empty Git repository` line.
- After `git status`: no commits yet, and `hello.txt` under untracked files.
- After the first commit: the summary `1 file changed, 1 insertion(+)`, and one line in the log.
- After `git diff`: the line `+Second line` near the end of the output.
- After the second commit: two lines in the log, with `Add a second line` at the top.

## Try it

You need a terminal with Git installed, on your own machine or in a cloud development environment.

1. Set your name and email with `git config --global` if you have not done so before.
2. Run the worked example above, one command at a time, and read every output.
3. Run `git status` after each command and notice how its message changes.
4. Change the first line of `hello.txt` in an editor, run `git diff`, and find the `-` and `+` lines.
5. Run `git add hello.txt`, then `git diff` (empty), then `git diff --staged` (the change appears). Commit it.
6. Run `git log` without options, then press `q` to leave.
7. Clean up: run `cd ..` and then `rm -rf hello-git`. In PowerShell, use `Remove-Item -Recurse -Force hello-git`.

## Common mistakes

- **Running `git init` in the wrong folder**, such as your home folder. Git then watches everything under it. Always check where you are with `pwd` first.
- **Committing without staging.** If nothing is staged, Git refuses to commit and says so. Run `git add` first.
- **Expecting `git diff` to show staged changes.** After `git add`, use `git diff --staged`.
- **Deleting the `.git` folder to start again.** This throws away the whole history of the project.
- **Vague messages** such as "update". Say what the commit does, so the log stays useful.

## Key terms

- **Repository**: a folder tracked by Git, with its history stored in `.git`.
- **Working folder (working tree)**: the files you edit.
- **Staging area**: where `git add` puts changes for the next commit.
- **Commit**: a recorded snapshot with an author, date, message and hash.
- **Hash**: the unique ID of a commit; logs often show a short form.
- **Untracked file**: a file Git can see but has never been told to record.
- **Diff**: a line-by-line view of what changed.
