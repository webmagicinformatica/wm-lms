# Branching strategies: GitHub flow, trunk-based and Git flow

Three developers share one repository. One wants a branch for every feature. One wants to commit straight to `main`. One wants separate branches for every release. Any of them can be right. It depends on how often the team ships and how many versions it supports. A **branching strategy** is the team's agreement on how branches are used. Git does not enforce one, so the team has to choose.

## What a branching strategy decides

A good strategy answers four questions:

- Which branches **live long**, and which are short-lived and deleted after merging?
- Where does new work **start**, and where does it merge back?
- How is a **release** prepared?
- How does an **urgent fix** reach users quickly?

If everyone answers these questions the same way, the team argues less and breaks fewer deployments.

## GitHub flow

GitHub flow is the simplest common strategy. There is one long-lived branch, `main`, and it should always be in a state you could deploy.

1. Create a short branch from `main` with a descriptive name.
2. Commit your work and push the branch to GitHub.
3. Open a pull request. Teammates review the change, and automated checks (CI, continuous integration) test it.
4. When the review is approved and the checks pass, merge into `main` and delete the branch.
5. Deploy `main`, often automatically, soon after the merge.

Branches live for hours or days, not weeks. Short branches mean small pull requests, quick reviews and fewer conflicts.

## Trunk-based development

Trunk-based development takes the same idea further. The **trunk** is the main branch, and everyone integrates into it at least once a day.

- Branches are very short, often a few hours of work. Some teams commit small changes to `main` directly.
- Large features are merged in small pieces and hidden behind a **feature flag**. A feature flag is a setting that switches code on or off without a new deployment.
- It depends on fast, reliable automated tests. `main` changes many times a day and must stay healthy.

## Git flow

Git flow is heavier. It was designed for software that is released as numbered versions.

| Branch | Created from | Merged into | Purpose |
|---|---|---|---|
| `main` | (long-lived) | (long-lived) | Released code only, tagged with versions |
| `develop` | (long-lived) | (long-lived) | Integration of finished features |
| `feature/*` | `develop` | `develop` | One feature |
| `release/*` | `develop` | `main` and `develop` | Stabilise and prepare a version |
| `hotfix/*` | `main` | `main` and `develop` | Urgent fix for production |

To prepare a release, you create a release branch from `develop` and fix the last bugs there. Then you merge it into `main` and tag the version. You also merge it back into `develop`, so those fixes are not lost. A hotfix starts from `main` and is merged into both `main` and `develop`.

Git flow still fits when you ship scheduled releases or support several versions at once, for example installed software or mobile apps. For a web app that deploys every day, it usually adds overhead without adding safety.

## Branch naming conventions

Whatever the strategy, consistent names make branches easy to scan and filter:

- A **prefix** for the kind of work: `feature/`, `fix/`, `hotfix/`, `release/`.
- An **issue number**, then a short description: `feature/42-search`, `fix/108-footer-link`.
- **Lowercase** words joined by hyphens. Keep names short.
- Release and hotfix branches carry the version: `release/1.4`, `hotfix/1.4.1`.

## Choosing a strategy

| Question | Points to GitHub flow or trunk-based | Points to Git flow |
|---|---|---|
| How often do you release? | Often, even several times a day | Scheduled, numbered releases |
| How many versions do you support? | One live version | Several versions in use at once |
| What is your safety net? | Strong CI on every change | Time to stabilise each release |

Team size matters too. A small team can simply start with GitHub flow. Large teams can do trunk-based development well, but only with strong CI and feature flags. Write the choice down in your contributing guide so every new teammate branches the same way.

## Worked example: one change in GitHub flow

```bash
git switch -c feature/42-search
git add search.html
git commit -m "Add search box"
git push -u origin feature/42-search
```

You then open a pull request on GitHub, get a review and wait for the checks. After it is merged, tidy up locally:

```bash
git switch main
git pull
git branch -d feature/42-search
```

`git branch -d` deletes the local branch only if Git can see that it was merged. If the pull request was squash-merged, Git may refuse. After you have checked the work is on `main`, `-D` forces the deletion.

## Try it

Simulate Git flow in a scratch repository. You need a terminal with Git installed (a Codespace or your own machine) and `user.name` and `user.email` already configured.

1. Create the repository and a `develop` branch:

```bash
mkdir branching-demo && cd branching-demo
git init -b main
git commit --allow-empty -m "Initial commit"
git switch -c develop
```

2. Build a feature and merge it into `develop`:

```bash
git switch -c feature/42-search
git commit --allow-empty -m "Add search box"
git switch develop
git merge --no-ff feature/42-search -m "Merge feature/42-search"
```

3. Cut a release, merge it into `main`, tag it and merge it back into `develop`:

```bash
git switch -c release/1.1
git commit --allow-empty -m "Bump version to 1.1.0"
git switch main
git merge --no-ff release/1.1 -m "Release 1.1.0"
git tag -a v1.1.0 -m "Version 1.1.0"
git switch develop
git merge --no-ff release/1.1 -m "Merge release/1.1 into develop"
```

4. Ship a hotfix from `main` into both long-lived branches:

```bash
git switch main
git switch -c hotfix/1.1.1
git commit --allow-empty -m "Fix broken footer link"
git switch main
git merge --no-ff hotfix/1.1.1 -m "Hotfix 1.1.1"
git switch develop
git merge --no-ff hotfix/1.1.1 -m "Merge hotfix/1.1.1 into develop"
```

5. Run `git log --oneline --graph --all`. You should see `main` and `develop` side by side. Merge commits join in each feature, release and hotfix branch, and the `v1.1.0` tag sits on `main`. Compare this with GitHub flow, where the graph would show only `main` and short branches.
6. Clean up: `cd .. && rm -rf branching-demo`.

## Common mistakes

- Choosing Git flow for a web app that deploys daily, then fighting the extra merges.
- Letting "short" branches live for weeks, which brings back big, conflict-heavy merges.
- Trying trunk-based development without reliable automated tests or feature flags.
- Forgetting to merge a release or hotfix branch back into `develop`, so the fix disappears in the next release.
- Mixing naming styles (`Feature_Search`, `search-new`), which makes branches hard to find and filter.

## Key terms

- **Branching strategy**: a team agreement on which branches exist, where work starts and merges, and how releases and fixes happen.
- **GitHub flow**: one deployable `main` branch plus short branches merged through pull requests.
- **Trunk-based development**: everyone integrates into the main branch (the trunk) at least daily.
- **Feature flag**: a setting that switches code on or off without a new deployment.
- **Git flow**: a model with `main`, `develop`, feature, release and hotfix branches for versioned releases.
- **Hotfix**: an urgent fix for production code, made on its own branch.
