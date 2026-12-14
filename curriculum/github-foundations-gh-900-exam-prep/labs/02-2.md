# Lab: Create a branch and merge it into main

**Goal**

You create a feature branch, make two commits on it, and merge it back into `main`. You will see that a branch's files exist only on that branch until you merge, and what a fast-forward merge looks like in the history graph.

**Where and cost**

- **Environment:** the terminal of your `gh900-portfolio` codespace.
- **Time:** about 8 minutes.
- **Cost:** uses a few minutes of your free monthly Codespaces allowance. Stop the codespace when you take a break.

**Before you start**

Continue in your `gh900-portfolio` codespace from **Lab: Create your repository and make your first commits**. If it is stopped, open `https://github.com/codespaces` and select it. Make sure the prompt shows `(main)`.

## Create a branch and commit on it

1. Create a branch called `feature/skills` and switch to it:

   ```bash
   git switch -c feature/skills
   ```

   Git prints `Switched to a new branch 'feature/skills'`, and the prompt now shows `(feature/skills)`.

2. Add a skills page and commit it:

   ```bash
   cat > skills.md <<'EOF'
   # Skills

   - Git basics: commit, branch, merge
   EOF
   git add skills.md
   git commit -m "Add skills page"
   ```

3. Make a second commit on the same branch:

   ```bash
   echo "- GitHub Markdown" >> skills.md
   git add skills.md
   git commit -m "Add GitHub Markdown to the skills list"
   ```

## Switch back and merge

4. Switch back to `main` and list the files:

   ```bash
   git switch main
   ls
   ```

   `skills.md` is not listed. It exists only on `feature/skills` so far. The Explorer hides it as well.

5. Merge the feature branch into `main`:

   ```bash
   git merge feature/skills
   ```

   Git prints `Updating ...`, then `Fast-forward`, then a summary showing that `skills.md` was created.
   - A fast-forward merge happens when `main` had no new commits of its own since the branch was made.
   - In that case Git only moves the `main` pointer forward. It does not create a merge commit.

6. Look at the history as a graph:

   ```bash
   git log --oneline --graph --all
   ```

   You see one straight line of commits. `HEAD -> main` and `feature/skills` both point to the top commit, `Add GitHub Markdown to the skills list`.

**Check your work**

- `ls` on `main` now lists `skills.md`.
- `git log --oneline` on `main` shows **Add skills page** and **Add GitHub Markdown to the skills list** above your earlier commits.
- `git branch` lists `feature/skills` and `main`, with `*` next to `main`.

**Clean up**

Keep the codespace and the `feature/skills` branch: the next labs use them, and you push the branch to GitHub later. Your commits are still only in the codespace, so do not delete it. If you take a break, stop it with **Ctrl+Shift+P** (**Cmd+Shift+P** on a Mac) > `Codespaces: Stop Current Codespace`.
