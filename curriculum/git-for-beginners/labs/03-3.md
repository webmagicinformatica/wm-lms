# Lab: Park work with git stash and delete merged branches

**Goal**

You will start a piece of work, park it with `git stash` while you fix an urgent typo, bring the work back and commit it. Then you will delete the branches whose work is already in `main`.

**Where and cost**

- **Where:** your `my-site` Codespace, in the browser.
- **Time:** about 10 minutes.
- **Cost:** free, within the Codespaces free monthly usage. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Create a merge conflict and resolve it in VS Code**. Open it from `https://github.com/codespaces`, open a terminal and run `git switch main`. `git status` should show a clean working tree, and `git stash list` should print nothing.

## Park unfinished work with git stash

1. Start a new piece of work on `main`.
   1. In `index.html`, add this line just below the `<h1>` line and save:

      ```html
        <p><a href="hours.html">Opening hours</a></p>
      ```

   2. Create a new file named `hours.html` with this content and save it:

      ```html
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <title>Opening hours</title>
      </head>
      <body>
        <h1>Opening hours</h1>
      </body>
      </html>
      ```
2. Run `git status -s`. You see ` M index.html` (modified) and `?? hours.html` (untracked).
3. Now imagine someone reports the `Contcat us` typo and wants it fixed at once. Your opening hours work is not ready to commit, so stash it. Use `-u` so the new, untracked `hours.html` is stashed too. Without `-u`, Git would leave it in your folder.

   ```bash
   git stash push -u -m "wip: opening hours page"
   git stash list
   git status
   ```

   - `git stash push` prints `Saved working directory and index state On main: wip: opening hours page`.
   - `git stash list` shows `stash@{0}: On main: wip: opening hours page`.
   - `git status` reports a clean working tree.
   - In the Explorer, `hours.html` has disappeared.
4. Fix the typo. Open `contact.html`, change `Contcat us` to `Contact us`, save, and commit:

   ```bash
   git commit -am "Fix typo in contact page heading"
   ```
5. Bring your work back:

   ```bash
   git stash pop
   ```

   Git prints the status with `index.html` modified and `hours.html` untracked. The last line is `Dropped refs/stash@{0}` followed by a hash. `pop` applies the stash and then removes it. `apply` would leave a copy in the list.
6. Run `git stash list` again. It prints nothing.
7. Commit the finished work:

   ```bash
   git add index.html hours.html
   git commit -m "Add opening hours page"
   ```

## Delete merged branches

1. List the branches whose work is already in `main`:

   ```bash
   git branch --merged
   ```

   You see `feature/contact-page`, `feature/hello-heading`, `feature/welcome-heading` and `* main`.
2. Delete the three feature branches:

   ```bash
   git branch -d feature/contact-page feature/welcome-heading feature/hello-heading
   ```

   For each one, Git prints `Deleted branch ... (was ...)`. `-d` only deletes branches that are fully merged, so no work is lost. If Git refuses with `not fully merged`, stop and check which merge you missed. Don't switch to `-D` unless you really mean to throw that work away.
3. Run `git branch` and confirm that only `main` is left.
4. Optional: send your `main` to GitHub so the work is saved outside the Codespace:

   ```bash
   git push
   ```

   The output ends with a line like `abc1234..def5678  main -> main`. Remotes are explained in detail in the lessons on working with GitHub.

**Check your work**

Run these three checks. All three must pass.

1. **One fast-forward and one merge commit in the history.** Run `git log --oneline --graph -9` and `git reflog | grep -i merge`.
   - The graph shows the contact page commits on a straight line with no merge commit for them, and one merge commit (`Merge branch 'feature/hello-heading'`) with two lines joining into it.
   - The reflog output includes `merge feature/contact-page: Fast-forward` and `commit (merge): Merge branch 'feature/hello-heading'`. You will also see `merge feature/welcome-heading: Fast-forward`. That is expected.
2. **No conflict markers left.** `git grep '<<<<<<<'` prints nothing.
3. **No stashed work left behind.** `git stash list` prints nothing.

**Clean up**

Stop the Codespace so it stops using your free monthly allowance:

1. Go to `https://github.com/codespaces`.
2. Next to your `my-site` Codespace, click the **...** menu and choose **Stop codespace**.

*From inside the Codespace:* press `F1` (or `Ctrl+Shift+P`), type `Codespaces: Stop Current Codespace` and press Enter.

Don't delete the Codespace. Later labs continue in it. If you didn't push, your commits exist only inside this Codespace.
