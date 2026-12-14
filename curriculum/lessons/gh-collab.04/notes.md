# Forks and contributing to open source

You find a typo in the documentation of an open source tool you use every day. You want to fix it, but you don't have permission to push to that repository. Most people who use a project can't push to it. A fork lets you contribute anyway.

## What a fork is

A **fork** is your own copy of someone else's repository. It is stored on GitHub under your account. Because the copy is yours, you can create branches and push commits to it freely.

Think of it as a photocopy of a recipe book. You can scribble in your copy as much as you like, then send the author a neat suggestion. The author decides whether to use it.

A fork remembers where it came from. The original repository is called the **upstream**, and GitHub keeps the link between the two. That link lets you open a pull request from your fork back to the original. It also lets you sync new changes from the original into your fork.

## Fork vs branch

| | Branch | Fork |
|---|---|---|
| Where it lives | Inside the same repository | A separate repository under your account |
| Access you need | Write access to the repository | Read access only (any public repository) |
| Typical use | Teammates on the same project | Outside contributors, open source |
| How changes go back | Pull request between branches | Pull request from your fork to upstream |

Inside a team, you usually work on branches. When you have no write access, you fork. Either way, your changes travel back as a pull request. The maintainers (the people who look after the project) review it, then merge it or close it.

## The fork workflow

1. On the upstream repository's page, select **Fork**. Check the owner and the repository name. You can keep the option to copy only the default branch. Select **Create fork**.
2. Clone your fork, not the original, to your computer or a Codespace. Your fork becomes the remote called `origin`.
3. Add a second remote called `upstream` that points at the original repository.
4. Create a branch, make your change and push the branch to `origin`.
5. Open a pull request from your fork's branch to the upstream repository.

Nothing in the original repository changes until a maintainer merges your pull request.

```bash
git clone https://github.com/your-username/octo-app.git
cd octo-app
git remote add upstream https://github.com/octo-org/octo-app.git
git remote -v
```

`git remote -v` lists two remotes, each with a fetch line and a push line: `origin` for your fork and `upstream` for the original project.

If you use the GitHub CLI, `gh repo fork octo-org/octo-app --clone` creates the fork, clones it and adds the `upstream` remote for you.

## Keeping your fork in sync

The upstream project keeps moving while you work. Your fork does not update itself.

- **On GitHub:** open your fork's page, select **Sync fork**, then **Update branch**. Your fork's branch may have commits that upstream doesn't have. In that case GitHub can't simply update it and offers other choices. See the GitHub documentation on syncing a fork.
- **With the GitHub CLI:** `gh repo sync your-username/octo-app` updates your fork from its parent.
- **From the terminal:**

```bash
git fetch upstream
git switch main
git merge --ff-only upstream/main
git push origin main
```

`--ff-only` is a safety net. The merge only goes ahead if Git can simply move `main` forward. That works as long as you never commit to your fork's `main`. Keep `main` as a clean mirror of upstream, and do every piece of work on its own branch.

## Opening a pull request from a fork

1. Push your branch to `origin`. GitHub usually shows a **Compare & pull request** banner.
2. Check the top of the form. The **base repository** should be the upstream project with its `main` branch. The **head repository** should be your fork with your branch.
3. Make sure the option that allows edits by maintainers is ticked. Maintainers can then push small fixes to your branch instead of asking you for each change. This option is available for forks owned by a personal account.
4. Respond to review comments. New commits you push to the same branch appear in the pull request automatically.

## Read the house rules first

- **CONTRIBUTING.md** is the contributing guide. It explains how to set up the project, how to name branches and what a good pull request looks like. It can live in the repository root, in `docs/` or in `.github/`. GitHub links to it when people open an issue or a pull request.
- **CODE_OF_CONDUCT.md** describes how people are expected to treat each other, and how to report problems.
- The **good first issue** label marks small, well described tasks for newcomers. In the Issues tab, filter with `is:issue is:open label:"good first issue"`.

Leave a comment on an issue before you start, so two people don't fix the same thing.

## Worked example

You want to fix a typo in the README of `octo-org/octo-app`. You have already forked it:

```bash
git clone https://github.com/your-username/octo-app.git
cd octo-app
git remote add upstream https://github.com/octo-org/octo-app.git
git fetch upstream
git merge --ff-only upstream/main
git switch -c fix-readme-typo
# edit README.md, then:
git add README.md
git commit -m "Fix typo in installation section"
git push -u origin fix-readme-typo
```

On GitHub, open the pull request with base `octo-org/octo-app` and `main`, and head `your-username/octo-app` and `fix-readme-typo`.

## Try it

1. Choose a small public repository you use. On its page, select **Fork**, then **Create fork**.
2. In a terminal or a Codespace, clone your fork, add the `upstream` remote and run `git remote -v`. You should see four lines: fetch and push for `origin`, and fetch and push for `upstream`.
3. Run `git fetch upstream`, then `git merge --ff-only upstream/main`. If the default branch has another name, use that name instead of `main`. Your fork is new, so Git reports that it is already up to date.
4. On your fork's page, open **Sync fork**. GitHub shows that your branch is not behind upstream.
5. Open the project's CONTRIBUTING and CODE_OF_CONDUCT files. Filter its issues by the good first issue label.
6. Open a pull request only if you have a real improvement the project would want.
7. Clean up: on your fork, go to **Settings > General**, scroll to **Danger Zone** and select **Delete this repository**. Then delete the local folder. Deleting your fork does not affect the upstream repository.

## Common mistakes

- You clone the upstream repository instead of your fork, and then get a permission error when you push.
- You commit to your fork's `main`. Sync can no longer fast-forward, and later pull requests can pick up unrelated commits.
- You leave your own fork as the base repository, so the pull request opens against your fork.
- You branch from a stale fork and get conflicts you could have avoided. Sync before you branch.
- You skip the contributing guide and open a large change nobody asked for. Comment on an issue first.

## Key terms

- **Fork:** your own copy of another repository on GitHub, linked to the original.
- **Upstream:** the original repository a fork was made from. It is also the usual name of the remote that points to it.
- **Origin:** the default remote name for the repository you cloned. In this workflow, that is your fork.
- **Maintainer:** a person who looks after a project and reviews and merges contributions.
- **good first issue:** a label for small tasks suited to new contributors.
