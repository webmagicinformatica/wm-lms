# Lab: Rescue detached HEAD work and a commit on the wrong branch

**Goal**

You will commit while in detached HEAD and save that work with a new branch. Then you will commit to `main` by mistake, move the commit to a feature branch, and reset `main` before anything is pushed.

**Where and cost**

- **Where:** your `my-site` Codespace.
- **Time:** about 10 minutes.
- **Cost:** free within the free monthly Codespaces usage. Nothing in this lab is pushed.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Walk from a commit to a file's stored contents**. In the terminal, `git status` on `main` must say `up to date with 'origin/main'` and the working tree must be clean.

## Commit in detached HEAD, then rescue it

1. List recent commits with `git log --oneline -5`.
2. Check out a commit two steps back:

   ```bash
   git checkout HEAD~2
   ```

   Git prints a notice that you are in 'detached HEAD' state. In the VS Code status bar at the bottom left, you now see a short commit hash where `main` used to be. HEAD points straight at a commit, not at a branch.
3. Make a change and commit it while detached:

   ```bash
   echo "Notes written in detached HEAD" > notes.txt
   git add notes.txt
   git commit -m "Add notes written in detached HEAD"
   git status
   ```

   `git status` starts with `HEAD detached from` and a hash. No branch points to your new commit yet. If you switched away now, the commit would only be reachable through `git reflog`.
4. Save the work by giving it a branch:

   ```bash
   git switch -c rescue
   ```

   You should see `Switched to a new branch 'rescue'`. The status bar now shows `rescue`.
5. Run `git log --oneline -2`. The top line is `Add notes written in detached HEAD`.
6. Return to main with `git switch main`. `notes.txt` disappears from your Explorer, because it exists only on `rescue`.

## Move a commit off the wrong branch

1. Confirm you are on `main`, then commit something that belongs on a feature branch:

   ```bash
   git branch --show-current
   echo "Draft banner text for the home page" > banner.txt
   git add banner.txt
   git commit -m "Add draft banner text"
   git status
   ```

   `git status` says `Your branch is ahead of 'origin/main' by 1 commit`. That line matters. It tells you the commit is not pushed yet, so it is safe to move.
2. Create a branch that points at this commit. Creating it does not switch to it:

   ```bash
   git branch feature/banner
   ```

3. Move `main` back one commit:

   ```bash
   git reset --hard HEAD~1
   ```

   Git prints `HEAD is now at` followed by the previous commit. `--hard` also throws away uncommitted changes. Your working tree was clean, so nothing is lost. Do this only before you push. Once others have the commit, use `git revert` instead.
4. Verify both branches:

   ```bash
   git status
   git log --oneline -1 main
   git log --oneline -1 feature/banner
   ```

   `main` is `up to date with 'origin/main'` again. `feature/banner` still shows `Add draft banner text`.
5. **UI check:** open the **Source Control** view (the branch icon in the left Activity Bar). Click the branch name in the status bar and choose `feature/banner` from the list. `banner.txt` appears in the Explorer. Switch back to `main` the same way, or run `git switch main`.

**Check your work**

You are done when:

- `git log --oneline -1 rescue` shows `Add notes written in detached HEAD`.
- `git status` on `main` says `up to date with 'origin/main'`, and `git log --oneline -1 feature/banner` shows `Add draft banner text`.

**Clean up**

Keep the `rescue` and `feature/banner` branches for now; they are removed at the end of this section. Stop the Codespace at github.com/codespaces if you are taking a break, and keep it: the next lab continues in it.
