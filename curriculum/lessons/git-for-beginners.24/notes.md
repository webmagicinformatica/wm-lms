# Capstone walk-through: the reference solution

You've finished the capstone: three features, reviewed pull requests, a release and a live site. The checklist says pass. A more useful question comes next: would a teammate be happy to take over this repository? Comparing your work with a reference solution is the quickest way to find out. You see the same task done carefully, and you can explain each difference.

## What the finished repository looks like

The reference uses three small features: a projects page, navigation links and a footer. Your features may be different, and that's fine. What matters is the shape.

| Area | What the reference shows | Evidence |
|---|---|---|
| Planning | A checklist issue and three feature issues, each with a label and the milestone `v2.0.0`, on the project board | The board and the milestone page |
| Branches | One branch per feature, such as `feature/footer`, created from an up-to-date main | The branch list |
| Commits | Small commits with short, imperative subjects; one branch tidied with interactive rebase | The pull request's Commits tab |
| Pull requests | One per issue, with `Closes #n`, a passing site check and a code owner review | PR links |
| History | A linear main: one squashed commit per feature | `git log --oneline --graph` |
| Release | An annotated tag `v2.0.0` on main after the last merge, a release with generated notes, and the Pages site serving that code | The Releases page and the live URL |

## One feature, start to finish

Here is the footer feature in the reference:

1. The issue "Add a footer" is on the board with a label and the `v2.0.0` milestone.
2. The branch `feature/footer` is created from main after `git pull`, so it starts from the latest code.
3. The work goes into two or three focused commits. Small typo fixes are folded in with interactive rebase before the pull request opens.
4. The branch is pushed and a pull request opens against main. Its description contains `Closes #n`, so merging it closes the issue.
5. Two gates guard the merge. The required site check (the HTML and link checks) must pass, and the code owner for `*.html` must approve.
6. The pull request is squash merged, and the head branch is deleted.

On a solo account you cannot approve your own pull request. The reference records in the checklist which route it used: a classmate, a second account, or the ruleset bypass for pull requests.

## Why each ruleset setting is there

Each setting on main removes a real risk. If you can explain this table, you understand the capstone.

| Setting | Risk it removes |
|---|---|
| Require a pull request | Changes with no description, review or linked issue |
| One approval | A mistake that only a second reader would notice |
| Require code owner review | Approval from someone who doesn't know those files |
| Required status check (site check) | A broken link or broken page reaching main |
| Block force pushes | Shared history being rewritten under teammates |
| Require linear history | A main that is hard to read, revert or search with `git bisect` |
| Bypass for pull requests only | A solo owner who cannot merge, without allowing direct pushes |

Linear history and squash merging fit together. Each squash merge adds one commit to main, so the graph stays a straight line and each commit maps to one pull request.

## Worked example: the planted conflict and the release

After the first feature merges, the navigation branch conflicts with main, because both changed the same lines in `index.html`. Only you work on that branch, so the reference updates it with a rebase:

```bash
git switch feature/nav-links
git fetch origin
git rebase origin/main
```

Git stops at the conflict. Resolve it in the VS Code merge editor. Then check that no conflict markers remain before you continue:

```bash
git grep -n '<<<<<<<'
git add index.html
git rebase --continue
git push --force-with-lease
```

`git grep` prints nothing when the files are clean. The rebase rewrote the branch, so a force push is needed. `--force-with-lease` refuses if someone else pushed to the branch since you last fetched. The ruleset blocks force pushes to main, not to your own feature branch. The site check runs again, and once it passes and the review is in, the pull request is squash merged.

Merging main into the branch would also work, because the squash merge still adds a single commit to main. The reference rebases because nobody else builds on that branch.

When all three features are in, tag main and publish the release:

```bash
git switch main
git pull
git tag -a v2.0.0 -m "Version 2.0.0"
git push origin v2.0.0
gh release create v2.0.0 --generate-notes
```

The generated notes list the pull requests merged since the previous release. Finally, open the Pages site and confirm it shows the new version.

## Common mistakes

- **Commits named `wip` or `fix`.** They tell a reviewer nothing. Tidy them with interactive rebase before the pull request.
- **No `Closes #n` line.** The issue stays open after the merge and the milestone never completes. Closing keywords only work when the pull request merges into the default branch.
- **A plain `--force`.** It can overwrite a teammate's commits. Use `--force-with-lease`, and only on a branch you own.
- **Conflict markers left in a file.** Search with `git grep` before you continue or commit.
- **A tag in the wrong place.** A tag made on a feature branch, or before the last merge, points the release at the wrong code. A lightweight tag also has no tagger or message.
- **Missing evidence.** Nobody can check a ticked item that has no PR link, run link or screenshot.

## Try it

Compare your own capstone with the reference.

1. Open a Codespace on `my-site` and run `git switch main`, `git pull` and `git log --oneline --graph -n 10`. You should see a straight line with one commit per feature. GitHub usually adds the pull request number to each squash commit subject.
2. Run `git show v2.0.0`. An annotated tag shows a `Tagger` line and your message before the commit. If you see only the commit, the tag is lightweight.
3. Run `git describe --tags`. On the tagged commit it prints `v2.0.0`.
4. Open each feature issue and check that its timeline shows it was closed by a pull request.
5. Open **Settings > Rules > Rulesets**, open your main ruleset and compare each setting with the table above.
6. Open the Releases page and your Pages URL, and confirm they match the merged main.
7. Clean up: stop the Codespace at github.com/codespaces.

## Key terms

- **Reference solution**: one careful way to complete the task. Use it for comparison; it is not the only right answer.
- **Squash merge**: combines a pull request's commits into one new commit on the base branch.
- **Linear history**: a branch history with no merge commits, drawn as a straight line.
- **Code owner**: a person or team named in CODEOWNERS whose review is required for matching files.
- **Required status check**: a check that must pass before a pull request can merge.
- **`--force-with-lease`**: a force push that refuses if the remote branch changed since you last fetched.
- **Annotated tag**: a tag object with a tagger, a date and a message.
