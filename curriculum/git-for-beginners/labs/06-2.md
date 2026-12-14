# Lab: Squash messy commits with interactive rebase

**Goal**

You will use `git rebase -i` to turn the eight messy commits on `feature/faq` into three clear ones, with good messages, without changing any file.

**Where and cost**

- **Where:** your `my-site` Codespace.
- **Time:** about 10 minutes.
- **Cost:** nothing, within the free monthly Codespaces usage. Stop the Codespace when you finish.

**Before you start**

- Continue in your `my-site` Codespace from **Lab: Build a practice history and recover commits with reflog**. Open a terminal in `/workspaces/my-site`.
- You will rewrite history only on `feature/faq`, a branch that nobody else uses. That follows the golden rule of rebasing: do not rewrite history that other people have built on.
- Git opens each file it needs you to edit in a new VS Code tab. Edit it, save with Ctrl+S (Cmd+S on macOS), then close the tab, and Git carries on.

## Squash eight messy commits into three

1. Switch to the feature branch and make a backup branch:

   ```bash
   git switch feature/faq
   git branch backup/faq
   ```

2. Start an interactive rebase over the last eight commits with `git rebase -i HEAD~8`. A tab named `git-rebase-todo` opens. It lists your eight commits **oldest first**, each line starting with `pick`, a short hash and the message. Some newer Git versions put a `#` before the message.
3. Edit the list so it groups the commits into three. Keep your own hashes. To move a line, press Alt+Up or Alt+Down (Option+Up or Option+Down on macOS):

   ```text
   reword 1a2b3c4 wip
   fixup 2b3c4d5 more
   fixup 4d5e6f7 fix
   reword 3c4d5e6 faq styles
   fixup 6f7a8b9 oops forgot the css link
   fixup 7a8b9c0 colour
   reword 5e6f7a8 changelog
   fixup 8b9c0d1 typo
   ```

   `reword` keeps the commit but lets you rewrite its message. `fixup` folds the commit into the one above it and throws away its message. Save the file and close the tab.
4. Git opens a tab for each `reword` line. In each one, replace the first line, save and close: `wip` becomes `Add the FAQ page`, `faq styles` becomes `Style the FAQ page`, and `changelog` becomes `Add the FAQ page to the changelog`. When the last tab closes, the terminal prints `Successfully rebased and updated refs/heads/feature/faq.`
5. Check the result:

   ```bash
   git log --oneline main..feature/faq
   git diff backup/faq feature/faq
   ```

   The log shows exactly three commits with your new messages. The diff prints nothing: the files are the same, only the history changed.

**If you get lost:** while the rebase is running, `git rebase --abort` puts everything back. If it has finished, run `git reset --hard backup/faq` and start again from step 2.

**Check your work**

You are done when `git log --oneline main..feature/faq` lists exactly three commits, `Add the FAQ page to the changelog`, `Style the FAQ page` and `Add the FAQ page`, and `git diff backup/faq feature/faq` prints nothing.

**Clean up**

Stop the Codespace from github.com/codespaces (**...** menu, **Stop codespace**). Keep the Codespace and the `feature/faq`, `backup/faq` and `release-1.0` branches: the next labs use them.
