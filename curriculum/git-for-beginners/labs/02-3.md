# Lab: Fix a commit message with --amend and read the history

**Goal**

You will make two more commits, fix a typo in the last commit message with `git commit --amend`, and see why the commit gets a new hash. Then you will read the history you built with `git log --graph`, `git show` and `git blame`.

**Where and cost**

- **Environment:** your `my-site` Codespace, in the browser. All the work is in the terminal.
- **Time:** about 12 minutes.
- **Cost:** free, within the Codespaces free monthly usage. Stop the Codespace when you finish.

**Before you start**

- Continue in your `my-site` Codespace from **Lab: Ignore secrets and stage from the Source Control view**. Open it from `https://github.com/codespaces` and open a terminal.
- When `git log`, `git show` or `git blame` fill the screen, press `q` to return to the prompt.

## Make two more commits and fix a message with `--amend`

1. Open `index.html` again (`code index.html`). On a new line just above your footer, add `<p><a href="about.html">About this site</a></p>`, then save.
2. Commit it:

   ```bash
   git add index.html
   git commit -m "Link to the about page from the home page"
   ```

3. Open `about.html` (`code about.html`). On a new line just above `</body>`, add `<p>Contact: hello@example.com</p>`, then save.
4. Commit it with a deliberate typo in the message:

   ```bash
   git add about.html
   git commit -m "Add contact detials to the about page"
   ```

5. Note the hash of the last commit:

   ```bash
   git log --oneline -1
   ```

   Write down or copy the short hash shown at the start of the line.
6. Fix the message:

   ```bash
   git commit --amend -m "Add contact details to the about page"
   ```

7. Run `git log --oneline -1` again. The message is corrected and the hash is **different**. `--amend` does not edit the old commit. It replaces it with a new one. This is safe here only because the commit exists only in your Codespace. Do not amend a commit that others have already pulled.

## Explore the history

1. Show the history as a graph:

   ```bash
   git log --oneline --graph
   ```

   You should see one `*` per commit in a straight line, with your newest commit at the top and the template's commit at the bottom. The line is straight because all your work is on one branch.
2. Show the commit before the latest one:

   ```bash
   git show HEAD~1
   ```

   `HEAD` is your latest commit, and `HEAD~1` is the one before it. You should see "Link to the about page from the home page", with your name, a date, and a diff that adds the link line to `index.html`. Try `git show HEAD~2` as well, which shows the commit you made in the Source Control view.
3. See who last changed each line of the home page:

   ```bash
   git blame index.html
   ```

   Each line starts with a short commit hash, an author and a date. The title, footer and link lines point to your new commits. The other lines point to the commit that came from the template.

## Optional: keep a copy of your commits on GitHub

Your commits exist only inside this Codespace. GitHub automatically deletes Codespaces that stay unused for a long time (check the Codespaces documentation for the retention period). To keep a copy of your work on GitHub, run:

```bash
git push
```

Git prints a few lines that end with `main -> main`. You will learn what this does when we look at remotes.

**Check your work**

Run these three commands in the `my-site` folder:

```bash
git log --oneline
git status
git diff --staged
```

You are done when:

- `git log --oneline` shows **at least five** commits with clear, imperative messages. You should have the template's commit plus seven of your own from this section's labs, including "Add contact details to the about page" with the typo fixed.
- `git status` says `nothing to commit, working tree clean`, and `.env` does not appear. `git status --ignored` lists it only under **Ignored files**.
- `git diff --staged` prints nothing.

**Clean up**

1. Optional: delete the fake secrets file with `rm .env`. It is ignored, so keeping it does no harm.
2. Stop the Codespace so it stops using your free monthly usage. Choose one way:
   - In the Codespace, open the Command Palette with **Ctrl+Shift+P** (**Cmd+Shift+P** on macOS), type `Codespaces: Stop Current Codespace` and press Enter.
   - Or go to `https://github.com/codespaces`, click the **...** menu next to the `my-site` Codespace and choose **Stop codespace**.

Do not delete the Codespace if you skipped the optional push. Your commits exist only there, and the next labs build on this repository.
