# Lab: Stage part of a file and write focused commits

**Goal**

You will make several changes to `my-site`, stage only part of a file with `git add -p`, compare `git diff` with `git diff --staged`, and turn the changes into three small commits with clear messages.

**Where and cost**

- **Environment:** a GitHub Codespace on your `my-site` repository, in the browser. All the work is in the terminal.
- **Time:** about 12 minutes.
- **Cost:** free on a personal GitHub account, within the Codespaces free monthly usage. A running Codespace uses that allowance, so stop it when you finish. For the current free usage and how billing works, check the GitHub Codespaces billing documentation.

**Before you start**

- Complete **Lab: Configure Git in a Codespace** first. You need a `my-site` repository created from the course template, and you need to know how to open it in a Codespace.
- Nothing is pushed to GitHub in this lab.
- When `git log` or `git diff` fill the screen, Git shows the output one page at a time. Press `q` to return to the prompt.

## Open your Codespace and read `git status`

1. In your browser, go to `https://github.com/codespaces`.
2. Under your Codespaces, find the one for `my-site` and click its name to open it. If you have none, go to your `my-site` repository, click the green **Code** button, open the **Codespaces** tab and click **Create codespace on main**.
3. Wait for the editor to load. If no terminal is open, open one from the menu (the three-line icon at the top left): **Terminal > New Terminal**.
4. Check that you are in the repository folder with `pwd`. You should see `/workspaces/my-site`.
5. Check that Git knows who you are:

   ```bash
   git config user.name
   git config user.email
   ```

   Each command prints one line: your name, and your GitHub noreply address. If either prints nothing, set it again. Replace the example values with your own name and noreply address from **Settings > Emails** on GitHub:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "12345678+your-username@users.noreply.github.com"
   ```

6. Run `git status` and read every line. You should see `On branch main`, `Your branch is up to date with 'origin/main'.` and `nothing to commit, working tree clean`.

## Make changes and stage only part of a file

1. Create an about page. Paste this whole block into the terminal and press Enter:

   ```bash
   cat > about.html <<'EOF'
   <!DOCTYPE html>
   <html lang="en">
   <head>
     <meta charset="utf-8">
     <title>About</title>
   </head>
   <body>
     <h1>About this site</h1>
     <p>This site is a practice project for learning Git.</p>
   </body>
   </html>
   EOF
   ```

   The command prints nothing. `ls` now lists `about.html`.
2. Open the home page in the editor with `code index.html`.
3. Make two changes that are far apart in the file:
   - **Change 1, near the top:** replace the text between `<title>` and `</title>` with `My Site | Home`.
   - **Change 2, near the bottom:** on a new line just above `</body>`, add `<footer><p>Built while learning Git.</p></footer>`. If the page already has a footer, add `<p>Built while learning Git.</p>` inside it instead.
4. Save the file with **Ctrl+S** (**Cmd+S** on macOS).
5. Run `git status -s`. You should see ` M index.html` (modified, not staged) and `?? about.html` (untracked, meaning Git has never stored it).
6. Stage only the title change:

   ```bash
   git add -p index.html
   ```

   Git shows the first change as a "hunk": the lines you removed start with `-` and the lines you added start with `+`. The prompt starts with something like `(1/2) Stage this hunk` and ends with a list of letters in square brackets.
   - For the title hunk, type `y` and press Enter.
   - For the footer hunk, type `n` and press Enter.

   If Git shows both changes in a single hunk, type `s` to split it into smaller hunks, then answer `y` for the title and `n` for the footer.
7. Run `git status -s` again. You should now see `MM index.html`. The first `M` means some changes to the file are staged, and the second `M` means other changes are still unstaged. `about.html` is still `??`, because `git add -p` only works on files Git already tracks.
8. Compare the two diffs:

   ```bash
   git diff
   git diff --staged
   ```

   `git diff` shows only the footer, which is unstaged. `git diff --staged` shows only the title, which is what the next commit will contain.

## Commit in small, clear steps

1. Commit the staged title change:

   ```bash
   git commit -m "Change the home page title"
   ```

   Git prints the branch, a short commit hash, your message and `1 file changed`.
2. Run `git diff --staged`. It prints nothing, because the staging area now matches the last commit.
3. Commit the footer as its own change:

   ```bash
   git add index.html
   git commit -m "Add a footer to the home page"
   ```

4. Commit the new page as a third change:

   ```bash
   git add about.html
   git commit -m "Add an about page"
   ```

   The output includes `create mode 100644 about.html`, which shows the file is new.
5. Run `git status`. You should see `nothing to commit, working tree clean`. The status will also say your branch is ahead of `origin/main` by 3 commits. That is expected, because you have not pushed anything.

**Check your work**

You are done when:

- `git log --oneline -4` shows your three commits on top, newest first: "Add an about page", "Add a footer to the home page" and "Change the home page title".
- `git status` says `nothing to commit, working tree clean`.
- `git diff --staged` prints nothing.

**Clean up**

Stop the Codespace so it stops using your free monthly usage. In the Codespace, open the Command Palette with **Ctrl+Shift+P** (**Cmd+Shift+P** on macOS), type `Codespaces: Stop Current Codespace` and press Enter. Or go to `https://github.com/codespaces`, click the **...** menu next to the `my-site` Codespace and choose **Stop codespace**.

Do not delete the Codespace. Your three commits exist only there, and the next lab continues from them.
