# Capstone brief: a team release, end to end

Imagine your team lead says version 2.0 of the website ships this week. There are three features. Every change must be reviewed, nothing goes straight to main, and the live site must match the release. That is the capstone: one release of the sample website, run the way a real team would run it.

This brief explains what you start with, what you build, and what each item on the checklist must prove. The capstone does not teach new commands. It asks you to use the ones you know, in the right order.

## What you start with

You start from the `my-site` repository you have built up so far. It already has:

- **A ruleset on main.** Changes arrive through a pull request with one approval. Force pushes are blocked, and history must stay linear.
- **A CODEOWNERS file** that makes you the owner of every `*.html` file. The ruleset requires code owner review.
- **A required status check.** The site check workflow must pass before anything merges.
- **A project board** with Board and Roadmap views.
- **A GitHub Pages site** that publishes from the main branch.

If any of these is missing, finish the earlier labs on rulesets, CI checks and Pages first.

## How each feature moves

Every feature follows the same path:

1. Open an issue for the feature.
2. Create a branch for it, for example `feature/nav-bar`.
3. Make small, clear commits on the branch.
4. Open a pull request whose description says `Closes #<n>`.
5. When the check is green and the review is done, squash and merge. The issue closes itself.

The brief suggests three features: **a navigation bar**, **a projects page** and **a version label in the footer**. The footer label lets you see the version on the live site. The navigation bar and the projects page both change the same lines in the page header of `index.html`. That is the **planted conflict**: the second of those pull requests will conflict after the first one merges.

After all three features are merged, you create the annotated tag `v2.0.0`, publish a release from it with generated notes, and check that the Pages site shows the new version.

## The 12-item checklist

Each item is pass or fail. It helps to read them in five groups.

| # | Group | Check | Evidence |
|---|---|---|---|
| 1 | Plan | The checklist is copied into a tracking issue | Issue link |
| 2 | Plan | Three feature issues, each with a label and the milestone `v2.0.0` | Milestone page link |
| 3 | Build | Each feature is built on its own branch | PR links |
| 4 | Build | Commits are small, with clear messages | Commit list link |
| 5 | Build | One branch is tidied with interactive rebase before its PR | PR link and commit list |
| 6 | Review | Each PR closes its issue with `Closes #<n>` | PR link |
| 7 | Review | Each PR passes the required site check before merge | Workflow run link |
| 8 | Review | Each PR has a code owner review, or a noted bypass | PR link or note |
| 9 | Merge | The planted conflict is resolved and no markers remain | PR link |
| 10 | Merge | Features are squash-merged and main stays linear | History screenshot |
| 11 | Ship | Annotated tag `v2.0.0` and a release with generated notes | Release link |
| 12 | Ship | The Pages site shows `v2.0.0` and matches the merged main | Screenshot |

## Commands you will use

Most of the commands are ones you already know. To tidy a branch, rebase it interactively onto main, then update the pushed branch with `--force-with-lease`, which refuses to overwrite work you have not seen:

```bash
git switch feature/nav-bar
git rebase -i main
git push --force-with-lease
```

After resolving the conflict, search for leftover conflict markers. If `git grep` prints nothing, the files are clean:

```bash
git grep '<<<<<<<'
```

To ship, update main, create and push the annotated tag, then let the GitHub CLI create the release with generated notes:

```bash
git switch main
git pull
git tag -a v2.0.0 -m "Version 2.0.0"
git push origin v2.0.0
gh release create v2.0.0 --generate-notes
```

Notice that there is no force push to main anywhere. The ruleset would reject it, and that is the point.

## Evidence, and reviewing when you work alone

Every tick needs evidence: a link to a pull request, a link to a workflow run, or a screenshot.

A pass means the system did the work. The pull request closed the issue, and the check was green before merge. Closing the issue by hand, or merging over a red check, is a fail.

If you work alone, you cannot approve your own pull request. You have three choices:

- ask a classmate to review,
- use a second GitHub account, or
- use the ruleset bypass for pull requests, which you set up when you locked down main.

Whichever you choose, note it in the checklist. A bypass used silently is a fail. A bypass that is noted and explained is a pass.

Finally, the version on the live site must match the tag. If the page shows an old version, Pages has not caught up yet, or something did not reach main.

## Worked example: the navigation bar

1. Issue: "Add a navigation bar", label `enhancement`, milestone `v2.0.0`.
2. Branch `feature/nav-bar`, created from the issue sidebar or with `git switch -c feature/nav-bar`.
3. Four quick commits while you work, then `git rebase -i main` to squash them into two clear ones. This satisfies check 5.
4. Pull request with `Closes #14` in the description (your number will differ). The site check runs and turns green.
5. Review from a classmate, or the noted bypass. Squash and merge.
6. Later, the projects page PR shows a conflict in the header. You resolve it, run `git grep '<<<<<<<'`, push, wait for the check, and merge.

## Try it

Set up the planning part of the capstone now.

1. On github.com, open `my-site`, go to **Issues > Milestones > New milestone**. Title: `v2.0.0`. Select **Create milestone**.
2. Go to **Issues > New issue**. Title: `Capstone checklist for v2.0.0`. Paste this task list into the description and select **Create**:

```markdown
- [ ] 1. Checklist copied into a tracking issue
- [ ] 2. Three feature issues with a label and milestone v2.0.0
- [ ] 3. Each feature on its own branch
- [ ] 4. Small commits with clear messages
- [ ] 5. One branch tidied with interactive rebase
- [ ] 6. Each PR closes its issue
- [ ] 7. Each PR passes the required site check
- [ ] 8. Code owner review, or a noted bypass
- [ ] 9. Planted conflict resolved, no markers left
- [ ] 10. Squash merges, linear main
- [ ] 11. Tag v2.0.0 and release with generated notes
- [ ] 12. Pages site shows v2.0.0
```

3. Create three issues: `Add a navigation bar`, `Add a projects page` and `Show the site version in the footer`. In each issue's sidebar, set **Labels** to `enhancement` and **Milestone** to `v2.0.0`.
4. Open your project board and confirm the three issues appear. If they do not, use **Add item** to add them.
5. Open the `v2.0.0` milestone and check that it lists three open issues.
6. Clean up: nothing to delete. Keep these issues for the capstone lab. If you opened a Codespace, stop it at github.com/codespaces.

## Common mistakes

- Closing feature issues by hand instead of with `Closes #<n>` in the pull request.
- Rebasing a branch, then pushing with `--force` instead of `--force-with-lease`.
- Leaving conflict markers in `index.html` because the page still looked fine.
- Using the pull request bypass without noting it in the checklist.
- Tagging before the last feature is merged, so the release and the live site do not match.

## Key terms

- **Capstone**: a final project that combines everything you have practised.
- **Tracking issue**: an issue whose task list tracks progress on a larger piece of work.
- **Milestone**: a group of issues and pull requests that share a target, such as a release.
- **Planted conflict**: a merge conflict built into the brief on purpose, so you practise resolving it.
- **Evidence**: a link or screenshot that proves a checklist item is done.
- **Bypass**: a ruleset exception that lets named people merge without meeting every rule.
