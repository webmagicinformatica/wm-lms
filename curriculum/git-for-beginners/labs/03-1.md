# Lab: Create a feature branch and fast-forward it into main

**Goal**

You will create a feature branch, add a contact page in two commits (one from the terminal, one from the Source Control view), and merge it into `main`. Because `main` has not moved, Git only moves the pointer forward: a fast-forward merge.

**Where and cost**

- **Where:** a GitHub Codespace on your `my-site` repository, using a free GitHub account. No cloud account is needed.
- **Time:** about 10 minutes.
- **Cost:** Codespaces time comes out of your account's free monthly usage. Stop the Codespace when you finish. The current free usage is listed in the GitHub Codespaces billing documentation.

**Before you start**

- You have finished the labs on setting up Git and building a clean history. You have a `my-site` repository and Git has your name and email.
- You know `git status`, `git add` and `git commit`, and what a branch, HEAD and a fast-forward merge are.

## Open your Codespace and check the starting point

1. Go to `https://github.com/codespaces`.
2. Under **Your codespaces**, click the Codespace for `my-site`. If you have none, open your `my-site` repository and click the green **Code** button. Then open the **Codespaces** tab and click **Create codespace on main**.
3. Wait for the editor to load. Open the terminal with **Terminal > New Terminal** from the menu (the icon with three lines at the top left), or press `` Ctrl+` ``.
4. Check that you are on `main` and that nothing is waiting to be committed:

   ```bash
   git switch main
   git status
   ```

   You should see `On branch main` and `nothing to commit, working tree clean`.
   - If files are listed as modified, commit them with a clear message.
   - If the changes are leftovers you do not want, discard them with `git restore .`.
5. Check that you have no old stash entries with `git stash list`. This should print nothing. If it lists entries from earlier experiments that you are sure you don't need, delete them with `git stash clear`. This deletes them permanently.
6. Find the main heading in `index.html`:

   ```bash
   grep -n "<h1" index.html
   ```

   You should see one or more lines with a line number, for example `12:    <h1>My Site</h1>`. The next lab changes the first `<h1>` line. If nothing is printed, open `index.html` in the editor, add `<h1>My Site</h1>` on a new line just after the `<body>` line, save with `Ctrl+S`, and commit it:

   ```bash
   git add index.html
   git commit -m "Add main heading"
   ```

## A feature branch that fast-forwards

1. Create the branch and switch to it in one command:

   ```bash
   git switch -c feature/contact-page
   ```

   Git prints `Switched to a new branch 'feature/contact-page'`. The branch name in the bottom-left corner of the window (the status bar) now shows `feature/contact-page`.

   *UI alternative:* click the branch name in the status bar. Choose **+ Create new branch...**, type `feature/contact-page` and press Enter.
2. In the **Explorer** view (the top icon in the left bar), hover over the `my-site` folder name and click the **New File** icon. Name the file `contact.html` and press Enter.
3. Paste this content and save with `Ctrl+S`. The heading has a deliberate typo (`Contcat`), which you will fix in a later lab.

   ```html
   <!DOCTYPE html>
   <html lang="en">
   <head>
     <meta charset="utf-8">
     <title>Contact</title>
   </head>
   <body>
     <h1>Contcat us</h1>
   </body>
   </html>
   ```
4. Commit it:

   ```bash
   git add contact.html
   git commit -m "Add contact page"
   ```
5. In `contact.html`, add this line just below the `<h1>` line, then save:

   ```html
     <p>Email us at <a href="mailto:hello@example.com">hello@example.com</a>.</p>
   ```
6. Make the second commit with the Source Control view, so you see both ways of working:
   1. Click the **Source Control** icon in the left bar, or press `Ctrl+Shift+G`.
   2. Under **Changes**, hover over `contact.html` and click **+** (Stage Changes).
   3. In the message box, type `Add contact email`.
   4. Click **Commit**.
7. Look at the pointers before you merge:

   ```bash
   git log --oneline --graph --all -4
   ```

   The top line shows `(HEAD -> feature/contact-page)`. The line two commits below it shows `main`, and usually also `origin/main`. `main` has not moved, which is why the next merge can fast-forward.
8. Switch back to `main` and merge:

   ```bash
   git switch main
   git merge feature/contact-page
   ```

   The output starts with `Updating` and two short hashes. The next line is `Fast-forward`, followed by `contact.html` and a count of changed lines. Git only moved the `main` pointer forward. It created no new commit.
9. Confirm it:

   ```bash
   git log --oneline --graph -3
   ```

   The history is a straight line. The top commit shows `(HEAD -> main, feature/contact-page)`, so both branches point to the same commit.

**Check your work**

You are done when:

- `git log --oneline --graph -3` shows a straight line with `(HEAD -> main, feature/contact-page)` on the top commit, `Add contact email`.
- `git reflog | grep -i merge` includes `merge feature/contact-page: Fast-forward`.

**Clean up**

Stop the Codespace: go to `https://github.com/codespaces`, click the **...** menu next to your `my-site` Codespace and choose **Stop codespace**. Or press `F1` inside it and run `Codespaces: Stop Current Codespace`.

Keep the Codespace and the `feature/contact-page` branch, and leave the `Contcat` typo in place: the next labs use them.
