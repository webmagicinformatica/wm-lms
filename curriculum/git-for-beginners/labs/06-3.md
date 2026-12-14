# Lab: Rebase onto main and force-push safely

**Goal**

You will replay your three clean commits on top of the latest `main`, resolve a conflict during the rebase, and update the remote branch safely with `git push --force-with-lease`.

**Where and cost**

- **Where:** your `my-site` Codespace, plus a check in the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** nothing, within the free monthly Codespaces usage. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Squash messy commits with interactive rebase**. Open a terminal in `/workspaces/my-site` and run `git switch feature/faq`.

## Rebase onto main and resolve the conflict

1. Your branch still starts from an old point on `main`. Replay your three commits on top of the latest `main`:

   ```bash
   git rebase main
   ```

   The first two commits apply cleanly. On the third, Git stops and prints `CONFLICT (content): Merge conflict in CHANGELOG.md`, followed by a line saying it could not apply `Add the FAQ page to the changelog`.
2. Run `git status`. It says you are currently rebasing `feature/faq` and lists `CHANGELOG.md` under **Unmerged paths**.
3. Open the file with `code CHANGELOG.md`. Under `## Unreleased` you will see the conflict markers:

   ```text
   <<<<<<< HEAD
   - Fix the support email address
   =======
   - Add an FAQ page
   >>>>>>> 3f9e2a1 (Add the FAQ page to the changelog)
   ```

   During a rebase, the **current** side (`HEAD`) is `main`, plus any of your commits already replayed. The **incoming** side is the commit being replayed. This is the opposite of what many people expect.
4. Both entries are correct, so keep both. Above the markers, click **Accept Both Changes**. Check that the section now reads:

   ```text
   ## Unreleased

   - Fix the support email address
   - Add an FAQ page
   ```

   Save the file.
5. Mark the conflict as resolved and continue:

   ```bash
   git add CHANGELOG.md
   git rebase --continue
   ```

   A tab opens with the commit message. Leave it as it is and close the tab. The terminal prints `Successfully rebased and updated refs/heads/feature/faq.` To skip the editor, run `GIT_EDITOR=true git rebase --continue` instead.
6. Run `git log --oneline --graph -5`. Your three FAQ commits sit on top of `Add a review note`, the latest commit on `main`, with no fork in the graph.

## Force-push safely

1. Try a normal `git push`. Git rejects it: the tip of your current branch is behind its remote counterpart. The remote branch still holds the eight old commits, and your new commits have different hashes.
2. Push with a lease:

   ```bash
   git push --force-with-lease
   ```

   The output ends with `feature/faq -> feature/faq (forced update)`. `--force-with-lease` only overwrites the remote branch if it is still where your last fetch saw it. If a teammate had pushed in the meantime, Git would refuse, whereas plain `--force` would delete their work.
3. On github.com, open the **Code** tab of `my-site`, select **feature/faq** in the branch menu, and click the commits link above the file list (the clock icon). The three clean commits are at the top, and the eight messy ones are gone.

**Check your work**

You are done when:

- `git log --oneline main..feature/faq` lists exactly three commits, on top of the latest `main`.
- `git status` on `feature/faq` says the branch is up to date with `origin/feature/faq`.
- The commit list for `feature/faq` on github.com shows the three clean commits.

**Clean up**

Stop the Codespace from github.com/codespaces. Keep the Codespace and the `release-1.0`, `feature/faq` and `backup/faq` branches: the next labs use them.
