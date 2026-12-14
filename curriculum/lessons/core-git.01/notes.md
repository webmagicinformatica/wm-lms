# Why version control, and how Git thinks: snapshots, not diffs

You open a shared folder and find `report_final.docx`, `report_final_2.docx` and `report_really_final.docx`. Which one is current? What changed between them, and who changed it? If you have ever lived with a folder like that, you already know the problem that version control solves.

This page explains what a version control system does, how Git differs from older tools, and the four ideas you need before typing your first Git command: commits, the working tree, the staging area and the repository.

## What version control is

A **version control system** (VCS) records changes to a set of files over time. Instead of a pile of copies, you get one project with a full history. That history gives you:

- **A record of every change.** You can see what the project looked like at any saved point.
- **A way back.** If something breaks, you can return one file, or the whole project, to an earlier version.
- **Authorship.** Each saved change carries the author, the date and a message that explains why it was made.
- **Parallel work.** Several people can work on the same project at the same time without overwriting each other.

Version control is most common for source code, but it works for any text-based files: configuration, documentation, infrastructure definitions and websites.

## Centralised and distributed version control

Older systems were **centralised**: one server held the history, and you checked files out from it. Git is **distributed**: when you clone a repository, you get a full copy of its history on your own machine.

| | Centralised | Distributed (Git) |
|---|---|---|
| Where the history lives | On one central server | In every full clone |
| Working without a network | Most actions need the server | Committing, viewing history and comparing versions work offline |
| If the server is lost | History can be lost with it | Any full clone can restore the project |

Teams that use Git still usually agree on one shared copy, often on a hosting service. That shared copy is a convention, not a technical requirement.

## Snapshots, not diffs

Many older tools stored each version as a list of **differences** (diffs) from the version before. To rebuild a file, they replayed those changes one after another.

Git thinks differently. Each time you commit, Git records a **snapshot**: a picture of what every tracked file looks like at that moment. Each new commit is a complete picture of the project, linked to the commit before it.

That does not mean Git copies every file every time. If a file has not changed, Git stores its content once and the new snapshot simply points to the same stored content. When you ask Git what changed, for example with `git diff`, it compares two snapshots and works out the differences on demand.

Behind the scenes, Git also compresses its storage to save space. That is a storage detail. The model you work with, and the one that explains how Git commands behave, is always snapshots.

## What a commit contains

A **commit** is one saved snapshot plus some information about it:

- **A snapshot** of all the files Git is tracking.
- **Author, date and message**: who made it, when, and why.
- **A link to its parent**: the commit that came before it. Following parent links backwards gives you the project's history.
- **A hash**: a unique ID made of letters and numbers, calculated from the commit's contents. By default it is a 40-character SHA-1 hash. Change anything in the commit and the hash changes. You will usually see a short form, the first few characters.

## The three areas

Git works with three areas. Understanding them explains almost every message `git status` prints.

| Area | What it is | How changes get there |
|---|---|---|
| Working tree | The folder of files you can see and edit | You edit files |
| Staging area (also called the index) | The next commit, being prepared | `git add` |
| Repository | The database of commits, kept in the hidden `.git` folder | `git commit` |

The staging area is the step that surprises people. It lets you choose exactly which changes go into the next commit, so each commit can stay small and focused on one change, even if you edited several things.

## A worked example

In a new, empty folder:

```bash
git init

echo "Hello" > notes.txt
git add notes.txt
git status

git commit -m "Add notes file"
git log --oneline
```

- `git init` prints a line starting `Initialized empty Git repository` and creates the hidden `.git` folder.
- After `git add`, `git status` lists `new file: notes.txt` under **Changes to be committed**. The file is staged.
- `git commit` saves the snapshot. The output shows the branch name (`main` or `master`, depending on your settings), a short hash and your message.
- `git log --oneline` shows the commit as one line: a short hash and the message.

If Git stops and asks who you are, set your name and email with `git config` and commit again.

## Try it

Use a Bash terminal: Linux, macOS, Git Bash on Windows, or a cloud development environment with Git installed.

1. Create and enter a practice folder: `mkdir git-demo && cd git-demo`
2. Run `git init`. Then run `ls -la` and find the `.git` folder.
3. If you have not set your identity yet, set it for this repository only:
   ```bash
   git config user.name "Your Name"
   git config user.email "you@example.com"
   ```
4. Run `echo "Hello" > notes.txt`, then `git status`. The file is listed as **Untracked**.
5. Run `git add notes.txt` and `git status` again. It is now under **Changes to be committed**.
6. Run `git commit -m "Add notes file"`, then `git status`. It reports nothing to commit and a clean working tree.
7. Run `echo "World" >> notes.txt` and then `git diff`. You see the added line, marked with `+`.
8. Stage and commit it: `git add notes.txt` then `git commit -m "Add second line"`.
9. Run `git log --oneline`. You see two commits, newest first, each with its own short hash.
10. Clean up: `cd .. && rm -rf git-demo`. This deletes the folder, including `.git` and its history.

## Common mistakes

- **Expecting `git commit` to save every edit.** Only staged changes go into the commit. Unstaged edits stay in the working tree.
- **Deleting the `.git` folder as clutter.** It *is* the repository. Delete it and the whole history of that copy is gone; the files remain, but Git no longer tracks them.
- **Thinking Git stores fragile chains of diffs.** Each commit is a full snapshot, so any commit can be restored directly.
- **Mixing up Git and a hosting service.** Git runs on your machine and works offline. Hosting services keep a shared copy and add collaboration features.
- **Making one huge commit at the end of the day.** Small, focused commits are easier to review, explain and undo.

## Key terms

- **Version control system (VCS):** software that records changes to files over time.
- **Distributed version control:** every full clone holds the complete history.
- **Snapshot:** a record of what every tracked file looks like at one moment.
- **Commit:** a saved snapshot with author, date, message, parent link and hash.
- **Hash:** the unique ID of a commit, calculated from its contents.
- **Working tree:** the files you see and edit.
- **Staging area (index):** where you prepare the next commit.
- **Repository:** the database of commits, stored in the `.git` folder.
