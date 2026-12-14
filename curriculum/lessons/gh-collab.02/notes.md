# Pull requests in depth: drafts, reviewers, suggestions and checks

You open a pull request, and an hour later it has twelve comments, a red check and a reviewer asking for changes. It is easy to feel lost. GitHub gives you a tool for each stage of a pull request. Once you know them, the same steps work for every change you make.

## What a pull request moves through

A pull request (PR) asks to merge one branch into another. It is also the place where the team discusses the change. A well-run pull request usually moves through these stages:

1. Opened as a **draft** while the work is still in progress.
2. Marked **ready for review**, so reviewers are notified.
3. Reviewed: reviewers comment, approve or request changes.
4. Fixed by the author, with automated **checks** running on each push.
5. Review **re-requested**, then approved and merged.

## Drafts: share early, review later

A draft pull request says "this work is visible, but it is not ready for review". To open one, go to the page where you create the pull request, open the menu on the green **Create pull request** button and choose **Create draft pull request**.

- A draft cannot be merged.
- Code owners are not automatically asked to review a draft.
- When the work is ready, select **Ready for review** at the bottom of the Conversation tab. Reviewers are then notified.
- To go back, select **Convert to draft** in the right sidebar, under Reviewers.

Draft pull requests are available in public repositories on every plan. For private repositories, availability depends on your plan, so check the current GitHub documentation.

## Link the issue with a closing keyword

In the pull request description, write a closing keyword followed by the issue number, for example `Closes #12`. `Fixes` and `Resolves` work too. When the pull request merges into the repository's default branch, GitHub closes the issue for you. The link also appears in the **Development** section of the sidebar, where you can add one by hand.

## Pull request templates

A pull request template fills in the description of every new pull request, so each one answers the same questions. Save a Markdown file named `pull_request_template.md` in the `.github` folder (the repository root and the `docs` folder also work). The file must be on the default branch.

```markdown
## What this changes
Describe the change and why it is needed.
Closes #

## How to test
- [ ] Tried it locally
- [ ] Checked the page on a phone
```

If you need several templates, they go in a `.github/PULL_REQUEST_TEMPLATE/` folder; see the GitHub documentation for how contributors pick one.

## Reviewers and review states

Request reviewers from **Reviewers** in the right sidebar: pick a person or a team. If the repository has code owners, GitHub adds them for you. A review is submitted in one of three states:

| State | What it means |
|---|---|
| Comment | Feedback with no verdict |
| Approve | The change is good to merge |
| Request changes | Something must be fixed first |

You cannot approve your own pull request, so approval always comes from someone else. When a repository requires reviews (through a ruleset or branch protection), an outstanding request for changes blocks the merge until that reviewer approves or the review is dismissed.

## The Files changed tab and suggestions

Most review work happens on the **Files changed** tab.

- Tick **Viewed** on each file you have checked. It folds away, and if the author changes it later, GitHub marks it as changed since your last view.
- Select a line, or a range of lines, and write your comment. Choose **Start a review** instead of a single comment, so all your notes arrive together when you select **Submit review** (some layouts label it Review changes).
- If you know the fix, select the suggestion button in the comment toolbar. It wraps the line in a `suggestion` block that you edit to show exactly what the line should say.

````markdown
Please match the heading on the menu page.

```suggestion
<h2>Opening hours</h2>
```
````

The author can select **Commit suggestion** for a single suggestion. With several, it is cleaner to select **Add suggestion to batch** on each one, then **Commit suggestions** once, so they land as one commit.

## Checks and re-requesting review

Many repositories run automated checks, such as a test workflow, on every pull request. Their results appear in the merge box at the bottom of the Conversation tab, and in full on the **Checks** tab.

- When a check fails, select **Details** next to it to open the log and find the failing line.
- A new push runs the checks again. You can also re-run a check that failed by chance.
- After you push your fixes, select the re-request icon next to the reviewer's name in the Reviewers list. The reviewer gets a fresh notification for the next round.

## Worked example: one pull request, two rounds

1. A developer opens a draft pull request that adds an opening hours section to a web page, with `Closes #12` in the description. The checks pass, so they mark it ready for review.
2. **Round one:** the reviewer ticks files as viewed, leaves three suggestions and one comment, and submits the review with **Request changes**.
3. The developer adds the three suggestions to a batch and commits them together, then fixes the commented line in a normal commit and pushes.
4. The checks run again and turn green. The developer re-requests review, and files that changed show up again as not viewed.
5. **Round two:** the reviewer checks only what changed and submits **Approve**. The pull request is approved and green, ready to merge.

## From the terminal (optional)

The GitHub CLI covers the same steps. Replace the reviewer login and the pull request number with your own.

```bash
gh pr create --draft --fill
gh pr ready
gh pr edit --add-reviewer teammate-login
gh pr checks
gh pr review 12 --request-changes --body "Please match the menu heading."
```

`gh pr checks` lists each check and whether it passed. The `gh pr review` command is run by a reviewer, not the author.

## Try it

You need a free GitHub account. Working alone, you can do every step except approve.

1. Create a new public repository named `pr-practice` with a README.
2. Select **Add file > Create new file**, name it `.github/pull_request_template.md`, paste the template above and commit to `main`.
3. On the **Issues** tab, open an issue titled "Add an opening hours section" and note its number.
4. Open `README.md`, select the pencil icon and add a line. Select **Commit changes**, choose **Create a new branch for this commit and start a pull request**, and propose the changes.
5. Fill in the template, put the issue number after `Closes #`, and choose **Create draft pull request** from the button menu.
6. Select **Ready for review**.
7. On **Files changed**, comment on your new line with a suggestion, select **Start a review**, then submit it as **Comment**.
8. Commit the suggestion, merge the pull request and check that the issue closed.
9. Clean up: go to **Settings > General**, scroll to **Danger Zone** and select **Delete this repository**.

## Common mistakes

- Opening a normal pull request for half-done work, so reviewers start too early. Use a draft.
- Using `Closes #12` in a pull request that targets a branch other than the default branch, then wondering why the issue stays open.
- Committing many suggestions one at a time, which fills the history with tiny commits.
- Pushing fixes and waiting, without re-requesting review.
- Ignoring a red check. Open **Details** and read the log.

## Key terms

- **Draft pull request**: a pull request that is visible but cannot be merged until it is marked ready for review.
- **Closing keyword**: a word such as `Closes`, `Fixes` or `Resolves` before an issue number, which closes the issue on merge into the default branch.
- **Review state**: the verdict of a review: comment, approve or request changes.
- **Suggested change**: a review comment containing a `suggestion` block that the author can commit directly.
- **Status check**: an automated result, such as a workflow run, reported on a pull request.
