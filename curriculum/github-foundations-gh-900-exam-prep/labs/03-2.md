# Lab: Write a Markdown README and a linked issue

**Goal**

You give your `gh900-portfolio` README a heading structure, a table, a highlighted code block and a task list. Then you open an issue that links to a commit and mentions you, and optionally find it again in GitHub Mobile.

**Where and cost**

- Environment: the GitHub web UI in your browser. The optional part uses the GitHub Mobile app.
- Time: about 15 minutes.
- Cost: nothing on a free personal account.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Turn on 2FA and create a read-only token**. Replace `YOUR-USERNAME` with your GitHub username wherever you see it.

## Write the README in the web editor

1. Open `https://github.com/YOUR-USERNAME/gh900-portfolio`, click **README.md**, then the pencil icon (**Edit this file**).
2. Replace all the text with this:

````markdown
# gh900-portfolio

My practice repository for the GitHub Foundations (GH-900) exam.

## About

I build this repository step by step while I study Git and GitHub.

## Skills

| Skill | Level | Practised in |
|---|---|---|
| Git basics | Learning | Codespaces |
| Markdown | Learning | Web editor |
| Pull requests | Not started | GitHub UI |

## Example command

```bash
git log --oneline --graph --all
```

## Study checklist

- [x] Create the repository
- [x] Turn on two-factor authentication
- [ ] Open a pull request
- [ ] Publish a GitHub Pages site
````

3. Click the **Preview** tab and check: the `|` rows render as a table with a bold header row; the code block shows colour highlighting because you named the language `bash`; the checklist shows two ticked and two empty boxes.
4. If something looks wrong, look for the usual causes: a missing blank line before the table or code block, a missing `|---|` separator row, or a space missing inside `[ ]`.
5. Click **Commit changes...**. Enter **Commit message:** `Add skills table, code example and checklist to README`, select **Commit directly to the `main` branch**, and click **Commit changes**.
6. Return to the **Code** tab. The README renders below the file list. You can't tick its checkboxes: in a file you edit the text. In issues they are interactive.

**Fallback (terminal):** save the content above as `README.md` in a codespace or clone, then run `git add README.md`, `git commit -m "Add skills table, code example and checklist to README"` and `git push`. The push ends with `main -> main`.

## Open an issue with auto-linked references

7. On the **Code** tab, click the commit count link above the file list (for example **9 Commits**). Next to your README commit, click the copy icon (**Copy full SHA**). The full SHA is 40 characters long.
8. Click **Issues**, then **New issue**. Title: `Review the new README`. In the description, paste this, replacing `PASTE-FULL-SHA-HERE` and `YOUR-USERNAME`:

```markdown
The README was updated in commit PASTE-FULL-SHA-HERE.

@YOUR-USERNAME please check that the table and code block render correctly.

- [ ] Check the table on a small screen
- [ ] Add a second code example
```

9. Switch to **Preview**. The SHA is shortened to seven characters and shown as a monospace link, and `@YOUR-USERNAME` is a bold link to your profile.
10. Click **Create** (on some versions, **Submit new issue**).
11. In the issue, click the short SHA link. It opens the commit page with your README change. Go back.
12. Tick the first checkbox in the issue. It saves at once, because task lists in issues are interactive.

**Fallback (GitHub CLI):** in a clone, `git rev-parse HEAD` prints the latest SHA. Then:

```bash
gh issue create --repo YOUR-USERNAME/gh900-portfolio \
  --title "Review the new README" \
  --body "The README was updated in commit PASTE-FULL-SHA-HERE. @YOUR-USERNAME please check that the table renders correctly."
```

The command prints the URL of the new issue.

## Optional: find the issue in GitHub Mobile

13. Install **GitHub** by GitHub from the Apple App Store or Google Play, open it and sign in to GitHub.com, including your 2FA check. If GitHub offers to use the app as an extra two-factor method, you can accept. It doesn't replace your authenticator app.
14. Open **Inbox**. GitHub usually doesn't notify you about your own actions, so the issue may not appear. If not, go to **Home** > **Issues**, or search for `gh900-portfolio`, and open **Review the new README**.
15. Check that the commit link, the @mention and the task list render in the app too.

**Check your work**

- The README on the **Code** tab shows a rendered table, a colour-highlighted `bash` code block and a task list.
- The issue **Review the new README** shows the SHA as a short link that opens your README commit, and your @mention links to your profile.

| What you see | Likely cause and fix |
|---|---|
| The table shows as plain text | The separator row is missing, or there is no blank line before the table. |
| The code block has no colours | The language name after the opening backticks is missing or misspelled. |
| The SHA is not a link | Part of the SHA is missing. Copy it again with **Copy full SHA**. |
| The @mention is not a link | The username is misspelled, or there is a space after `@`. |

**Clean up**

Nothing to delete. Keep the README and the issue in `gh900-portfolio`, because later labs build on them. If you installed GitHub Mobile, you can keep it signed in.
