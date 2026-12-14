# Lab: Ignore secrets and stage from the Source Control view

**Goal**

You will add a `.gitignore` so files that must never be committed stay out of Git, prove that a fake secrets file is ignored, and commit only the ignore file. Then you will make a change with the VS Code Source Control view and see that it agrees with the terminal.

**Where and cost**

- **Environment:** your `my-site` Codespace, in the browser. The first part is in the terminal, the second in the VS Code interface.
- **Time:** about 10 minutes.
- **Cost:** free, within the Codespaces free monthly usage. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Stage part of a file and write focused commits**. Open it from `https://github.com/codespaces`, open a terminal, and check that `git status` says `nothing to commit, working tree clean`.

## Ignore files that must never be committed

1. Open (or create) the ignore file:

   ```bash
   code .gitignore
   ```

   If the template already has a `.gitignore`, the editor opens it. Otherwise you get an empty file that is created when you save.
2. Add these three lines at the end of the file, each on its own line:

   ```gitignore
   node_modules/
   .env
   .DS_Store
   ```

   The trailing slash in `node_modules/` matches a folder with that name. `.env` and `.DS_Store` match files with those exact names in any folder.
3. Save the file.
4. Create a fake secrets file. The value is not a real key:

   ```bash
   echo "API_KEY=not-a-real-key" > .env
   ```

5. Run `git status`. You should see `.gitignore`, either as modified or as untracked. `.env` does **not** appear anywhere in the output.
6. Ask Git why `.env` is hidden:

   ```bash
   git check-ignore -v .env
   ```

   Git prints `.gitignore`, the line number of the `.env` pattern, the pattern itself and the file name. That shows which rule matched.
7. Commit only the ignore file:

   ```bash
   git add .gitignore
   git commit -m "Ignore dependencies, env files and macOS metadata"
   ```

   Do not use `git add .env`. If you ever did, Git would refuse because the file is ignored. Never force it.

## Compare with the VS Code Source Control view

1. Open the Source Control view. Click the branch-shaped icon in the Activity Bar on the left, or press **Ctrl+Shift+G** (**Cmd+Shift+G** on macOS). It shows no changes yet. Depending on your VS Code version, a graph of recent commits may also appear in this view.
2. Open `about.html` and add `<p>More pages are coming soon.</p>` just above `</body>`, then save.
3. In Source Control, `about.html` appears under **Changes** with an `M`. Click the file name to see a side-by-side diff, which shows the same lines as `git diff`.
4. Hover over `about.html` and click the **+** icon (**Stage Changes**). The file moves to **Staged Changes**.
5. In the terminal, run `git status -s`. You should see `M  about.html`, with the `M` in the first column, which means staged. The view and the terminal agree.
6. Unstage the file from the terminal:

   ```bash
   git restore --staged about.html
   ```

   In Source Control the file moves back under **Changes**. If it does not, click the refresh icon at the top of the view.
7. Click **+** again to stage the file. In the message box at the top, type `Mention upcoming pages on the about page`, then click **Commit**.
8. In the terminal, run `git log --oneline -1`. It shows the commit you just made in the interface. After the commit, VS Code may show a **Sync Changes** or **Publish** button. You can leave it for now. Syncing with GitHub is covered when we look at remotes.

**Check your work**

You are done when:

- `git status` says `nothing to commit, working tree clean`, and `.env` does not appear, even though the file still exists. To confirm it exists but is ignored, run `git status --ignored`: `.env` is listed only under **Ignored files**.
- `git log --oneline -2` shows "Mention upcoming pages on the about page" and "Ignore dependencies, env files and macOS metadata".

**Clean up**

Keep the `.env` file for now; it is ignored, so it does no harm. Stop the Codespace: open the Command Palette with **Ctrl+Shift+P** (**Cmd+Shift+P** on macOS) and run `Codespaces: Stop Current Codespace`, or use the **...** menu next to it on `https://github.com/codespaces` and choose **Stop codespace**.

Do not delete the Codespace. Your commits exist only there, and the next lab continues from them.
