# Linking work: closing keywords, cross-references and saved replies

You merge a pull request that fixes a bug. A week later someone asks why the bug report is still open. Nobody closed it, because nobody remembered it was there. GitHub can connect issues and pull requests so that finished work closes its own issue. It also makes the path from problem to fix easy to follow. And it can save you from typing the same comment again and again.

## Why linking matters

An issue describes work to do. A pull request proposes the change that does that work. When the two are linked:

- the issue closes automatically when the pull request is merged, so your issue list stays accurate
- anyone reading the issue can see which pull request fixed it, and the other way round
- milestones and project boards that track the issue stay up to date without manual work

## Closing keywords

A **closing keyword** is a word that GitHub recognises in front of an issue reference. You put it in a pull request description or in a commit message.

| Keyword | Other accepted forms |
|---|---|
| close | closes, closed |
| fix | fixes, fixed |
| resolve | resolves, resolved |

Rules to remember:

- **Where:** in the pull request description or in a commit message. A keyword in an ordinary comment does not close anything.
- **When:** the issue closes only when the pull request is merged into the repository's **default branch** (often `main`). If the pull request targets another branch, such as `develop`, the issue is not closed by the keyword.
- **Commit messages:** a commit whose message says `Fixes #12` closes issue 12 when that commit reaches the default branch.
- **Several issues:** use the keyword in front of each one, for example `Closes #12, closes #15`.
- Keywords are not case-sensitive, and a colon after the keyword is accepted (`Fixes: #12`).

When the issue closes, its timeline shows the pull request that closed it.

## Linking from the Development panel

Every issue has a **Development** section in its right-hand sidebar. From there you can:

- **Create a branch** for the issue. GitHub suggests a branch name based on the issue number and title, lets you choose the repository and the source branch, and links the new branch to the issue. A pull request opened from that branch is linked to the issue as well.
- **Link an existing pull request or branch** by selecting it from a list, without editing any description. You need write access to the repository to do this.

A pull request linked this way behaves like one with a closing keyword: when it merges into the default branch, the linked issue closes. Pull requests have a Development section too, so you can make the link from either side.

## Cross-references

Not every link should close something. When you type a reference in a comment, an issue or a pull request, GitHub creates a **cross-reference**:

- `#12` refers to issue or pull request 12 in the same repository.
- `my-org/octo-app#7` refers to number 7 in another repository: the owner, a slash, the repository name, then `#` and the number.

GitHub turns the reference into a link. The referenced item records a mention in its timeline, so people reading it can follow the trail back. A plain reference never closes anything. To close an issue in another repository, combine the two forms: `Fixes my-org/octo-app#7`.

## Saved replies

Some answers come up all the time: "Please add the steps to reproduce this" or "Thanks, this looks like a duplicate". A **saved reply** stores that text so you can insert it in one step.

- Create saved replies in **Settings > Saved replies** (open Settings from your profile picture). Give each one a title and write the body in Markdown.
- Insert one from the saved replies button in the comment toolbar on an issue or pull request, or press `Ctrl` + `.` (`Cmd` + `.` on a Mac) and choose from the list.
- Saved replies belong to your personal account, not to a repository, so you can use them wherever you comment.

Saved replies are not the same as issue templates. Templates shape new issues for everyone who opens one in a repository. Saved replies are your own shortcuts for comments.

## Worked example

Asha opens issue 12, "Add a skills section", in her portfolio repository. In the issue's Development section she chooses **Create a branch** and accepts the suggested name. She edits a file on that branch and opens a pull request into `main` with this description:

```markdown
Add a skills section to the portfolio page

Closes #12
```

The issue's Development section now lists the pull request. When Asha merges it into `main`, issue 12 closes on its own, and the issue timeline shows which pull request closed it. If she had opened the pull request against a `develop` branch instead, issue 12 would have stayed open.

Later she fixes a typo in a shared project owned by her team. Her pull request description says `Fixes my-org/octo-app#7`, so that issue in the other repository closes when her pull request is merged into its default branch.

## Try it

Use a test repository you own, for example `gh900-portfolio`.

1. Open the **Issues** tab, select **New issue**, enter the title `Try a closing keyword` and submit it. Note the issue number.
2. In the issue sidebar, under **Development**, select **Create a branch**. Keep the suggested name and `main` as the source, then select **Create branch**.
3. On the **Code** tab, switch to the new branch. Select **Add file > Create new file**, name it `linking-notes.md`, type one line of text and select **Commit changes**.
4. Open a pull request from that branch into `main`. In the description, type `Closes #` followed by your issue number. Create the pull request.
5. Go back to the issue and check that the pull request appears under **Development**.
6. On the pull request, select **Merge pull request**, then **Confirm merge**. Open the issue again: it is now closed, and its timeline names the pull request.
7. Open **Settings > Saved replies** and add a reply titled `Thanks` with a short thank-you message. On the closed issue, insert it from the comment toolbar and post the comment.
8. Clean up: select **Delete branch** on the merged pull request, delete `linking-notes.md` from `main` if you don't want to keep it, and delete the test saved reply in **Settings > Saved replies**.

## Exam tips

- Closing keywords (close, fix, resolve and their forms) work in a pull request description or a commit message, and the issue closes only on merge into the **default branch**.
- A keyword in an ordinary comment, or a plain `#12` reference, links without closing anything.
- For an issue in another repository, the reference format is `owner/repo#number`.
- The issue's **Development** section can create a branch for the issue or link an existing pull request.
- Saved replies are personal comment shortcuts; do not confuse them with issue templates, which structure new issues in a repository.

## Key terms

- **Closing keyword:** a word such as closes, fixes or resolves that links a pull request to an issue and closes the issue on merge into the default branch.
- **Default branch:** the repository's main line of work, often `main`, that pull requests usually target.
- **Development section:** the part of an issue or pull request sidebar that shows and creates linked branches and pull requests.
- **Cross-reference:** a link created by typing `#number` or `owner/repo#number`, recorded as a mention in the target's timeline.
- **Saved reply:** a reusable comment stored in your personal account settings.
