# Git terms the exam expects you to know

A GH-900 question might ask whether a fork is a Git feature or a GitHub feature, or what happens to your files when you run `git fetch`. The answer options often use words that sound almost the same. If you can define each term in one clear sentence, those questions become simple.

This page builds a short glossary on top of one picture: a chain of commits with a few labels pointing at them.

## Distributed vs centralised version control

In **centralised** version control, such as Subversion, one server holds the project history. Each person works on a copy of the files and talks to that server to commit or read the history.

Git is **distributed**. Every clone holds the full history. You can commit, create branches and read the log without a network connection, and you share work by exchanging commits with other copies.

A helpful picture is a shared photo album where everyone keeps a full copy of the whole album. People add new pages, and the old pages stay as they were. Sharing work means swapping the new pages with each other.

## The building blocks

| Term | One sentence |
|---|---|
| Repository | Your project's files plus their full history, which Git keeps in a hidden folder called `.git`. |
| Commit | A snapshot of your tracked files at one moment, with an author, a message and a link to the commit before it (its parent). |
| Commit ID | A unique hash, often called the SHA, that identifies each commit. |
| Branch | A movable label that points at one commit and moves forward when you commit on it. |
| HEAD | A pointer to where you are, usually the branch you have checked out, so your next commit lands there. |

Two points are worth repeating. A branch is **not** a copy of your files, which is why creating one is instant: a new branch called `feature` simply points at the same commit as `main`. And commits are like album pages: you add new ones rather than editing old ones.

If you check out a single commit instead of a branch, HEAD points straight at that commit. Git calls this a **detached HEAD**.

## Remotes and origin

A **remote** is a named link to another copy of the repository, usually on GitHub. When you clone, Git copies the whole repository and names that source **origin**. `origin` is only a default name, not a special server. `git remote -v` shows the URL Git uses to fetch and push.

## Clone vs fork

| Clone | Fork |
|---|---|
| A Git operation | A GitHub feature |
| Puts a full copy on your computer | Puts a copy in your GitHub account |
| Works with any Git server | Stays linked to the original repository |

You fork when you can't push to a project but want to propose changes. Then you clone your fork to work on it locally. The original repository is often called **upstream**.

## Fetch vs pull

- `git fetch` downloads new commits from a remote and updates your **remote-tracking branches**, such as `origin/main`. It does not touch your own branch or your files.
- `git pull` is a fetch followed by an integrate step: a merge, or a rebase if you choose that in your settings.

Fetch is the safe way to look before you change anything.

## Merge vs rebase at a high level

- A **merge** joins two branches. When both have moved on, Git adds a **merge commit** with two parents. History is kept as it happened.
- A **rebase** replays your commits on top of another branch. Git writes them as new commits with new IDs, which gives a straight, linear history.

Avoid rebasing commits that other people already have, because their copies still contain the old IDs.

## What a pull request adds on top of Git

Git itself has no pull requests. A **pull request** is a GitHub feature built on top of branches. It proposes merging one branch into another, usually into `main`. Around that proposal, GitHub adds a discussion, line-by-line review comments and status checks from automated tests. When reviewers approve and the checks pass, someone merges it, and GitHub records the merge in the history.

## Worked example

Here the terms appear in a normal session. `my-org/octo-app` is an example name.

```bash
git clone https://github.com/my-org/octo-app.git
cd octo-app
git remote -v

git fetch origin
git log --oneline main..origin/main

git pull
```

- `git clone` copies the full history and names the source `origin`. `git remote -v` prints two lines for `origin`: one for fetch and one for push.
- `git fetch origin` downloads new commits and updates `origin/main`. Your `main` is unchanged.
- `git log --oneline main..origin/main` lists commits that arrived on `origin/main` but are not yet on your `main`.
- `git pull` fetches again and integrates those commits into your current branch.

## Try it

You need Git installed locally, or you can use the terminal in a codespace. If Git has never been set up on the machine, first run `git config --global user.name "Your Name"` and `git config --global user.email "you@example.com"`.

1. Create a practice repository with `main` as its first branch:
   ```bash
   mkdir terms-demo && cd terms-demo
   git init -b main
   echo "hello" > notes.txt
   git add notes.txt
   git commit -m "First commit"
   ```
2. Create a branch and commit on it:
   ```bash
   git switch -c feature
   echo "more" >> notes.txt
   git commit -am "Second commit"
   ```
3. Look at the graph with `git log --oneline --graph --all`. You should see two commits. The newer one is labelled `HEAD -> feature`, and the older one is labelled `main`.
4. Run `cat .git/HEAD`. It prints `ref: refs/heads/feature`, which shows HEAD pointing at your branch.
5. Run `git switch main` and then `cat .git/HEAD` again. It now prints `ref: refs/heads/main`.
6. Run `git remote -v`. It prints nothing, because this repository has no remote yet.
7. Clean up: run `cd ..` and then `rm -rf terms-demo` to delete the practice folder.

## Exam tips

- Sort each term into Git or GitHub. Clone, fetch, pull, merge and rebase are Git. Forks and pull requests are GitHub features.
- "Distributed" means every clone has the full history, so you can commit offline. Expect an option claiming you always need the server to commit; that describes centralised systems.
- Fetch never changes your working files. If a question says "see the changes without changing my branch", the answer is fetch, not pull.
- A branch is a pointer to a commit, not a copy of the files. HEAD marks the branch you are on.
- `origin` is just the default name of the remote you cloned from.

## Key terms

- **Distributed version control**: every copy holds the full history.
- **Repository**: files plus history, stored in `.git`.
- **Commit**: a snapshot with an author, message, parent and unique ID.
- **Branch**: a movable pointer to a commit.
- **HEAD**: a pointer to where you are, usually a branch.
- **Remote / origin**: a named link to another copy; `origin` is the default name after cloning.
- **Clone / fork**: a local Git copy / a GitHub copy in your account linked to upstream.
- **Fetch / pull**: download only / download and integrate.
- **Merge / rebase**: join branches with a merge commit / replay commits as new ones for a linear history.
- **Pull request**: a GitHub proposal to merge one branch into another, with discussion, review and checks.
