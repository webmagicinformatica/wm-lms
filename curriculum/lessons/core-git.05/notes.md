# Remotes and GitHub: clone, push, pull and fetch

You have a few commits on your laptop. A teammate wants to see them, but right now they live in one folder on one machine. To share work, your repository needs a link to another copy, usually one hosted on GitHub. That link is called a remote. Four commands move commits along it: `clone`, `push`, `fetch` and `pull`.

## What a remote is

A **remote** is a short name that points to another copy of the same repository. The name stands for a URL. The URL can be an HTTPS address, or an SSH address if you have set up an SSH key:

- HTTPS: `https://github.com/my-org/octo-app.git`
- SSH: `git@github.com:my-org/octo-app.git`

When you clone a repository, Git creates a remote for you and names it `origin`. `origin` is a convention, not a special word. You could call a remote anything.

Git is distributed. Your copy and the copy on GitHub each hold the full history. Remotes are how the two copies exchange the commits the other one is missing.

List your remotes with:

```bash
git remote -v
```

Each remote appears twice, once with `(fetch)` and once with `(push)`, showing the URL Git uses in each direction.

## The four commands

| Command | Direction | What it changes |
|---|---|---|
| `git clone <url>` | GitHub to you | Creates a new folder with every commit, sets up `origin` and checks out the default branch |
| `git push` | You to GitHub | Sends your new commits and moves the branch on GitHub to match yours |
| `git fetch` | GitHub to you | Downloads new commits and updates remote-tracking branches such as `origin/main`; your files stay the same |
| `git pull` | GitHub to you | Runs a fetch, then combines `origin/main` into your current branch, so your files change |

By default, `git pull` combines the commits with a merge. Depending on your Git version and settings, it may ask you to choose between merging and rebasing when both sides have new commits.

## Remote-tracking branches and the upstream

A **remote-tracking branch** such as `origin/main` is Git's memory of where `main` was on the remote the last time you talked to it. You don't commit to it. It moves only when you fetch, pull or push.

The **upstream** of a branch is the remote-tracking branch it is compared with and synced with by default. When your `main` has `origin/main` as its upstream, `git status` can tell you whether you are ahead or behind, and a plain `git push` or `git pull` knows where to go. `git clone` sets the upstream for the default branch for you. For a branch you created locally, `git push -u` sets it on the first push.

## Worked example: connect an existing project

You have a local project called `octo-app` with a few commits. On GitHub, you create a new, **empty** repository named `octo-app`, with no README, .gitignore or license, so its history does not clash with yours. Then:

```bash
git remote add origin https://github.com/my-org/octo-app.git
git remote -v

git branch -M main
git push -u origin main

git push
```

- `git remote add origin <url>` creates the link, and `git remote -v` confirms it.
- `git branch -M main` renames your current branch to `main`, in case it has another name.
- `git push -u origin main` sends your commits and sets `origin/main` as the upstream. Git prints a line saying that `main` is set up to track `origin/main`.
- After that, a plain `git push` or `git pull` is enough.

If the repository already exists on GitHub, skip all of this and clone it. Clone sets up `origin` and the upstream for you:

```bash
git clone https://github.com/my-org/octo-app.git
cd octo-app
```

## Fetch, look, then pull

A teammate pushes a fix to `main`. You can bring it in step by step:

```bash
git fetch origin
git status

git log --oneline main..origin/main

git pull
```

After the fetch, `git status` says something like "Your branch is behind 'origin/main' by 1 commit, and can be fast-forwarded." Your files have not changed yet. `main..origin/main` means "commits in `origin/main` that are not in `main`", so the log shows exactly what arrived.

When you are happy, `git pull` brings the commits into your branch. Because only GitHub had new work, Git simply moves your branch forward. This is called a **fast-forward**.

If you and a teammate both changed the same lines, the pull can stop with a conflict for you to resolve before you continue.

## When a push is rejected

Sooner or later, `git push` answers with `! [rejected]` and a hint that the remote contains work that you do not have locally. GitHub has commits that your branch does not. Accepting your push would drop those commits from the branch, so Git refuses.

The fix:

1. Run `git pull` to combine their commits with yours.
2. Resolve any conflict and commit.
3. Run `git push` again.

Forcing the push (`git push --force`) makes it go through, but it deletes your teammate's commits from the branch on GitHub. Keep force pushes for when you truly mean to rewrite history.

## Try it

You need a GitHub account and Git authentication already set up (an HTTPS token, an SSH key or `gh auth login`). A terminal on your own machine is simplest.

1. On GitHub, select **+** then **New repository**. Repository name: `remote-practice`. Leave the README, .gitignore and license options off, then select **Create repository**.
2. In a terminal:
   ```bash
   mkdir remote-practice && cd remote-practice
   git init -b main
   echo "# Remote practice" > README.md
   git add README.md
   git commit -m "Add README"
   ```
3. Connect and push, replacing `YOUR-USERNAME` with your GitHub username:
   ```bash
   git remote add origin https://github.com/YOUR-USERNAME/remote-practice.git
   git remote -v
   git push -u origin main
   ```
   Refresh the repository page on GitHub. Your README is there.
4. On GitHub, open `README.md`, select the pencil icon, add a line, and commit the change.
5. Back in the terminal, run `git fetch`, then `git status`. It reports that you are behind by one commit. Run `cat README.md`: your new line is not there yet.
6. Run `git log --oneline main..origin/main` to see the commit, then `git pull`. Git reports a fast-forward, and `cat README.md` now shows the new line.
7. Clean up: on GitHub, open the repository's **Settings**, scroll to **Danger Zone** and select **Delete this repository**. Then remove the local folder with `cd .. && rm -rf remote-practice`.

## Common mistakes

- **Creating the GitHub repository with a README when you already have local commits.** The two histories are unrelated, and your first push is rejected. Create the repository empty instead.
- **Expecting `git fetch` to change your files.** It only updates `origin/main`. Use `git pull` to bring the commits into your branch.
- **Forgetting `-u` on the first push of a new branch.** Without an upstream, a plain `git push` or `git pull` doesn't know where to go, and `git status` can't show ahead or behind.
- **Force-pushing past a rejected push.** Pull, resolve, then push.

## Key terms

- **Remote**: a named URL for another copy of the repository.
- **origin**: the conventional name for the remote you cloned from.
- **Remote-tracking branch**: a branch such as `origin/main` that records where the remote's branch was at your last fetch, pull or push.
- **Upstream**: the remote-tracking branch your branch syncs with by default.
- **Fast-forward**: moving a branch forward to a newer commit when there is nothing to combine.
