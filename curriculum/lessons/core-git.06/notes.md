# Pull requests and code review

You have fixed a bug on your own branch, and it works on your machine. Before it reaches the main branch, your team needs a way to see the change, talk about it and agree that it is ready. On GitHub, that way is a pull request.

## What a pull request is

A pull request (often shortened to PR) is a request to merge the commits on one branch into another branch.

- The **base** branch is the branch you want to change, usually `main`.
- The **compare** branch, also called the **head** branch, holds your work.

Git itself has no pull requests. They are a feature of the hosting service. GitLab calls the same idea a merge request.

Around that request, a pull request gives you:

- a page to **discuss** the change and comment on single lines
- automated **checks**, such as tests, that run before anything is merged
- a lasting **record** of what changed and why

## How a pull request works

1. Create a branch and make small commits.
2. Push the branch to GitHub.
3. Open the pull request. Choose the base branch, write a title, and explain what you changed and why. After you push a new branch, GitHub usually shows a **Compare & pull request** banner on the repository page.
4. Reviewers read the changes and leave comments.
5. If they ask for a fix, push more commits to the same branch. The pull request follows the branch, so it updates itself. You do not open a new pull request.
6. When the review is approved and the checks pass, someone merges it, and the branch can be deleted.

Every step is visible on the pull request page, which has four tabs:

| Tab | What you find there |
|---|---|
| Conversation | The description, comments, the review summary and the merge button |
| Commits | Every commit on the branch |
| Checks | Results of automated checks |
| Files changed | The diff, where you review line by line |

## Reviewing a pull request

Reviewing happens on the **Files changed** tab. Click any line to comment on it, and gather your comments into one review. When you submit the review, you pick one of three states:

- **Comment**: feedback without a decision.
- **Approve**: the change is ready to merge.
- **Request changes**: something must be fixed before merging.

One rule surprises people: you cannot approve your own pull request. You can comment on it, but approval has to come from someone else.

If you are the author, reply to each comment, push your fixes to the same branch, and ask the reviewer to look again.

Good review habits:

- Review the code, not the person.
- Be specific: point to the line and explain the problem.
- Ask questions rather than give orders ("Could this be null here?").
- Keep each pull request small enough to read in one sitting.

## Merging with a clear history

When you merge, GitHub asks how. The method decides what your main branch history looks like.

| Method | What happens to history |
|---|---|
| Create a merge commit | Keeps every commit from the branch and adds a merge commit that joins the two |
| Squash and merge | Combines all the branch's commits into one new commit on main |
| Rebase and merge | Replays each commit on top of main, with no merge commit |

Many teams like squash and merge, because main then reads as one clean line per change. The repository settings decide which of these options your team can use.

Whichever method you use, delete the branch once it is merged. GitHub shows a **Delete branch** button after the merge, and the pull request page keeps the full conversation, so nothing is lost.

## Worked example

You have fixed a broken link in a footer. Create a branch, commit and push:

```bash
git switch -c fix/footer-link
git add footer.html
git commit -m "Fix broken link in footer"
git push -u origin fix/footer-link
```

The `-u` option sets the upstream, so Git knows where the branch lives on GitHub.

Now open the pull request. You can use the green button on GitHub, or the GitHub CLI:

```bash
gh pr create --base main --title "Fix broken link in footer" --body "Closes #12"
```

The body contains a closing keyword. When this pull request is merged into the default branch, issue #12 closes by itself. `Fixes #12` and `Resolves #12` work the same way.

After a reviewer approves and the checks pass, you can merge from the browser, or from the branch with the CLI:

```bash
gh pr merge --squash --delete-branch
```

This squashes the branch into one commit on main and deletes the branch.

## Try it

You need a free GitHub account.

1. On github.com, select **+ > New repository**. Repository name: `pr-practice`. Tick **Add a README file**, then select **Create repository**.
2. Open `README.md` and select the pencil icon (**Edit this file**). Add one line of text.
3. Select **Commit changes**, choose **Create a new branch for this commit and start a pull request**, name the branch `docs/update-readme`, and select **Propose changes**.
4. Check that base is `main` and compare is `docs/update-readme`. Write a short description of what and why, then select **Create pull request**.
5. Open the **Files changed** tab, click a line and leave a comment. Submit your review as a comment. Notice that you cannot approve your own pull request.
6. Edit `README.md` again on the `docs/update-readme` branch and commit. Watch the **Commits** tab update.
7. On the **Conversation** tab, choose **Squash and merge** from the merge button, confirm, then select **Delete branch**.
8. Clean up: go to **Settings > General**, scroll to **Danger Zone** and select **Delete this repository**.

## Common mistakes

- Opening a new pull request for every fix instead of pushing to the same branch.
- Large pull requests that mix unrelated changes and are hard to review.
- An empty description, so reviewers must guess why the change exists.
- Choosing the wrong base branch, which shows many unexpected changes.
- Leaving merged branches behind until nobody knows which ones matter.

## Key terms

- **Pull request**: a request to merge commits from one branch into another, with a page for discussion, review and checks.
- **Base branch**: the branch the pull request changes, usually `main`.
- **Compare (head) branch**: the branch that holds the proposed work.
- **Review state**: Comment, Approve or Request changes.
- **Closing keyword**: a word such as `Closes` followed by an issue number, which closes that issue when the pull request merges into the default branch.
- **Squash and merge**: a merge method that combines a branch's commits into one new commit.
