# Lab: Open a pull request and review it with a suggestion

**Goal**

You make the change on your issue branch, open a pull request whose description closes the issue, and review it with a line comment that contains a suggestion. Then you commit the suggestion from the review, the way a teammate's proposed fix gets accepted.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** nothing on a free personal account.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Plan the work in an issue and create a linked branch**. You need the issue number **N** and its branch, for example `5-add-a-skills-section`.

You cannot approve your own pull request, so this lab uses review **comments** and **suggestions**, which you can add to your own pull request.

## Make the change on the branch

1. Select the **Code** tab. Open the branch selector (it shows `main`) and choose your issue branch.
2. Check whether `skills.md` is in the file list.
   - **If not:** select **Add file > Create new file** and type `skills.md`.
   - **If it is:** open it, select the pencil icon (**Edit this file**) and replace its contents.
3. Paste this content:

   ```markdown
   # Skills

   - Git basics: init, add, commit
   - Branching and merging
   - Writing GitHub Markdown
   - Reviewing pull requests
   ```
4. Select **Commit changes...**, enter `Add skills.md`, choose **Commit directly to the `5-add-a-skills-section` branch** (your branch name), and select **Commit changes**.

## Open the pull request

5. A yellow banner shows **Compare & pull request**. Select it. If it has gone, go to **Pull requests > New pull request** and set **base:** `main`, **compare:** your branch.
6. Fill in:
   - **Title:** `Add a skills section`
   - **Description:** `Closes #N`, with your real number, for example `Closes #5`. You can add a line such as `Adds skills.md with my first four skills.`
7. Select **Create pull request**. Note its number; the next lab calls it **M**.
8. In the sidebar, **Development** lists issue N under "Successfully merging this pull request may close these issues." That confirms the closing keyword was recognised. Closing keywords only take effect when the pull request targets the default branch, `main` here.

## Review the change with a suggestion

9. Select the **Files changed** tab.
10. Hover over `- Writing GitHub Markdown` and select the blue **+** next to its line number.
11. In the comment toolbar, select **Add a suggestion** (a small document with plus and minus signs). GitHub inserts a suggestion block containing the line.
12. Edit it so the whole comment reads:

    ````markdown
    Let's say which Markdown features you practised.

    ```suggestion
    - Writing GitHub Markdown: tables, code blocks and task lists
    ```
    ````
13. Select **Add single comment**. A review on your own pull request can only be a comment, so a single comment is simpler than **Start a review**.
14. The comment shows the proposed change as a diff with a **Commit suggestion** button. Select it, keep or edit the message, and select **Commit changes**.
15. **Files changed** now shows the updated line, and the comment is marked as outdated. The **Commits** tab lists two commits.

> If your **Files changed** page looks different, GitHub may be showing a newer review layout. The same actions are there: comment on a line, add a suggestion, commit the suggestion.

**Optional CLI fallback** for steps 1 to 7, in a codespace on the issue branch (the suggestion has no CLI equivalent, so add it in the browser):

```bash
cat > skills.md <<'EOF'
# Skills

- Git basics: init, add, commit
- Branching and merging
- Writing GitHub Markdown
- Reviewing pull requests
EOF
git add skills.md
git commit -m "Add skills.md"
git push -u origin HEAD
gh pr create --base main --title "Add a skills section" --body "Closes #N"
```

`gh pr create` prints the pull request URL.

**Check your work**

- Pull request M is open from your issue branch into `main`, and its **Development** section lists issue N.
- Its **Commits** tab shows two commits, and `skills.md` on the branch contains `- Writing GitHub Markdown: tables, code blocks and task lists`.

**Clean up**

Nothing to delete. Keep the pull request open and the branch in place: the next lab adds CODEOWNERS to it and merges it.
