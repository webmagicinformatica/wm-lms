# Lab: Push your branches and compare with GitHub

**Goal**

You push `main` and your three other branches from the codespace to GitHub. Then you compare what the terminal shows with what the GitHub web UI shows: the branch list, the commit history and the merge commit with two parents. Finally you stop and delete the codespace, keeping the repository for later labs.

**Where and cost**

- **Environment:** your `gh900-portfolio` codespace terminal and the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** uses a few minutes of your free monthly Codespaces allowance. The clean-up deletes the codespace, so it stops using your allowance.

**Before you start**

Continue in your `gh900-portfolio` codespace from **Lab: Create and resolve a merge conflict**. Make sure the prompt shows `(main)`.

## Push to GitHub

1. Push `main`:

   ```bash
   git push origin main
   ```

   The output ends with a line like `abc1234..9c4e7b2  main -> main`. The codespace already has permission to push to this repository, so Git does not ask for a password.

2. Push the other three branches:

   ```bash
   git push origin feature/skills intro-practice intro-labs
   ```

   You see `* [new branch]` once for each branch. GitHub may also print a link suggesting a pull request. You can ignore it for now.

## Compare the terminal with the GitHub UI

3. In the terminal, run `git branch -a`. It lists the four branch names, both as local branches and as `remotes/origin/...` branches.
4. On github.com, open the **Code** tab of `gh900-portfolio`. Click the branch selector (it shows **main**), then **View all branches**, or click the **Branches** link next to the selector.
   - You should see four branches: `main`, `feature/skills`, `intro-practice` and `intro-labs`.
   - The three merged branches show **0** commits ahead of `main`, because all of their work is already in `main`.
5. On the **Code** tab, click the **Commits** link with the clock icon, above the file list. The list is newest first. Compare it with `git log --oneline` in the terminal: the same commit messages and the same short IDs.
6. Click **Merge branch 'intro-labs'** in the commit list. Near the top, the commit page shows **2 parents**, with both short IDs. The changes shown for `about.md` are the line you resolved by hand.
7. Optional: open **Insights > Network**. This network graph is GitHub's version of `git log --graph`, with the same split and join that the terminal showed.

**Check your work**

On the **Commits** page of `main` on GitHub you can see all of these:

- **Add skills page** and **Add GitHub Markdown to the skills list**, the merged feature commits.
- **Reword intro: daily practice** and **Reword intro: one lab at a time**.
- **Merge branch 'intro-labs'**, the conflict-resolution merge commit, with 2 parents.

**Clean up**

Keep the `gh900-portfolio` repository and its branches, because later labs use them. Remove only the codespace.

1. Confirm that nothing would be lost with `git status`. It should say `Your branch is up to date with 'origin/main'` and `nothing to commit, working tree clean`. If it does not, repeat steps 1 and 2 first.
2. Stop the codespace: press **Ctrl+Shift+P** (**Cmd+Shift+P** on a Mac), type `Codespaces: Stop Current Codespace` and press **Enter**.
3. Delete it: go to `https://github.com/codespaces`, click the **...** menu next to the `gh900-portfolio` codespace, choose **Delete**, and confirm. The codespace disappears from the list.

**CLI fallback**, from a computer where the GitHub CLI is signed in:

```bash
gh auth refresh -h github.com -s codespace
gh codespace list
gh codespace stop -c <codespace-name>
gh codespace delete -c <codespace-name>
```

The first command adds the codespace permission to your sign-in, if you have not done this before. Copy the name from the first column of `gh codespace list`. Running `gh codespace list` again should no longer show it.
