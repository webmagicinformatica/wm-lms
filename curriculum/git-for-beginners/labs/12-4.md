# Capstone lab, part 4: Merge the footer and resolve the planned conflict

**Goal**

You will merge the footer pull request, then open the FAQ pull request, resolve the planned conflict in the navigation list, and merge it once the site check passes again.

**Where and cost**

- **Environment:** the GitHub web UI, with a Codespace fallback for the conflict.
- **Time:** about 15 minutes.
- **Cost:** free within the free monthly Codespaces usage.

**Before you start**

Continue from **Capstone lab, part 3: Tidy the Projects branch and merge its pull request**. You need the issue numbers `#V` and `#F`, and your evidence note.

## Merge the footer pull request

Use the steps from part 3 (**Open the pull request**, **Wait for the required check**, **Get the review**, **Squash and merge**) for `feature/footer-version`:

1. Select **Pull requests > New pull request**, set **base:** `main` and **compare:** `feature/footer-version`, and create it with the title `Show the site version in the footer` and the description line `Closes #V`.
2. Wait for the site check to pass, and copy the run link from **Details** into your note.
3. Get the review, or use the bypass after the check passes. Note which one you used.
4. Select **Squash and merge**, keep a clear title such as `Show the site version in the footer (#22)`, confirm, and select **Delete branch**.
5. Confirm that issue `#V` shows **Closed**, and move its card to **Done** if it did not move on its own.

## Open the FAQ pull request and resolve the conflict

1. Open a pull request for `feature/faq-page` the same way, with the title `Add an FAQ page` and `Closes #F`.
2. The pull request shows **This branch has conflicts that must be resolved**. Both the Projects branch and the FAQ branch added a different line at the same place in the navigation list.

**In the browser**

1. On the FAQ pull request, select **Resolve conflicts**.
2. In `index.html`, find the conflict markers. The text between `<<<<<<<` and `=======` is your FAQ branch. The text between `=======` and `>>>>>>>` is `main`.
3. Keep both links and delete all three marker lines, so the list ends like this:

   ```html
   <li><a href="projects.html">Projects</a></li>
   <li><a href="faq.html">FAQ</a></li>
   ```

4. Select **Mark as resolved**, then **Commit merge**. The site check runs again on the updated branch.

**Fallback in the Codespace**

```bash
git switch feature/faq-page
git fetch origin
git merge origin/main
```

Git reports `CONFLICT (content): Merge conflict in index.html`. Open the file and choose **Accept Both Changes** in VS Code, or open it in the merge editor. Make sure each link is on its own line, then run:

```bash
git add index.html
git commit --no-edit
git grep -n '<<<<<<<'
git push
```

`git grep` prints nothing, which means no markers are left.

## Finish the FAQ pull request

1. Wait for the site check to pass, and copy the run link into your note.
2. Get the review or use the bypass, and note which one.
3. Select **Squash and merge**, keep a clear title such as `Add an FAQ page (#23)`, confirm, and select **Delete branch**.
4. Confirm that issue `#F` shows **Closed**, and that its card is in **Done**.

**Check your work**

You are done when all three feature issues are **Closed**, the commit list of `main` on github.com shows three squash commits in a straight line, each ending with its PR number, and `index.html` on `main` has both the Projects and FAQ links with no conflict markers.

**Clean up**

Nothing to remove. Keep the Codespace and your evidence note: the last part tags the release and ticks the checklist.
