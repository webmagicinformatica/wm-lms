# Lab: Edit the README on GitHub and fix a rejected push

**Goal**

You will edit the README in the browser with a heading, a task list and a code block. Then the teammate's push is rejected because GitHub has work it doesn't have, and you fix it with `git pull --rebase`. At the end, the history on GitHub is a straight line of three new commits, and both folders are in sync with `origin/main`.

**Where and cost**

- **Environment:** the GitHub web UI and your `my-site` Codespace, about half and half.
- **Time:** about 13 minutes.
- **Cost:** free. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Clone a teammate copy, push and fetch**. Open two terminals: the "original terminal" in `/workspaces/my-site` and the "teammate terminal" in `~/teammate` (`cd ~/teammate`). Replace `<your-username>` with your GitHub username.

## Edit the README in the browser

1. On your `my-site` repository page, on the **Code** tab, click **README.md** in the file list. If there is no README, click **Add file > Create new file** and type `README.md` as the name.
2. Click the pencil icon (**Edit this file**) at the top right of the file.
3. Add this at the end of the file, replacing `<your-username>`:

   ````markdown
   ## Team notes

   - [x] Add a news page
   - [ ] Add an FAQ page
   - [ ] Publish the site

   To get your own copy of the site:

   ```bash
   git clone git@github.com:<your-username>/my-site.git
   ```
   ````

4. Click the **Preview** tab. You should see a heading, a list with checkboxes (one ticked) and a highlighted code block. In a file, you tick a box by editing `[ ]` to `[x]`. Clickable checkboxes are a feature of issues and comments.
5. Click **Commit changes...**. In the dialog, set **Commit message** to `Add team notes to README`, select **Commit directly to the `main` branch**, and click **Commit changes**.

GitHub now has two commits that the teammate folder doesn't have in its files. The teammate doesn't even know the second one exists yet.

## A rejected push, then pull --rebase

1. In the **teammate terminal**, add an FAQ page and commit it:

   ```bash
   cat > faq.html <<'EOF'
   <html lang="en">
   <head><meta charset="utf-8"><title>FAQ</title></head>
   <body><h1>Questions and answers</h1><p>Answers will appear here.</p></body>
   </html>
   EOF
   git add faq.html
   git commit -m "Add FAQ page"
   git status
   ```

   `git status` says `Your branch and 'origin/main' have diverged, and have 1 and 1 different commits each, respectively.` That is as far as your last fetch knows.

2. Try to push with `git push`. The push is refused. You see a line marked `[rejected]` for `main -> main`. The reason in brackets is `fetch first`, because GitHub has a commit (the README edit) that this folder has never seen. You also get `error: failed to push some refs`, and a hint to integrate the remote work first. Nothing was lost. Git refused to overwrite work it doesn't have.
3. Fetch and read the status again:

   ```bash
   git fetch
   git status
   ```

   Now it says the branches have `1 and 2 different commits each`: your FAQ commit on one side, and the news and README commits on the other.

4. Replay your commit on top of GitHub's history:

   ```bash
   git pull --rebase
   ```

   You should see `Successfully rebased and updated refs/heads/main.` There is no conflict, because the two developers changed different files.

5. Look at the result:

   ```bash
   ls
   git log --oneline --graph -5
   ```

   `ls` now shows `news.html` and `faq.html`. The log is a single column of `*` marks with no branching lines: `Add FAQ page` on top, then `Add team notes to README`, then `Add news page`. Your FAQ commit has a new hash, because rebasing creates a new commit on the new base.

6. Push again with `git push`, then run `git status`. It says `Your branch is up to date with 'origin/main'.`

> Fallback: if you used plain `git pull` by mistake, Git either stops and asks how to reconcile divergent branches, or creates a merge commit, depending on your settings. Run `git log --oneline --graph -5`. If you see a merge commit and you haven't pushed it yet, undo it with `git reset --hard ORIG_HEAD`, then run `git pull --rebase`.

> A conflict during `git pull --rebase` means you probably edited the same lines in both folders. Run `git rebase --abort` to go back, or fix the file, `git add` it and run `git rebase --continue`.

## Bring the original folder up to date

1. In the **original terminal**, run `git status`. It still says up to date, because this folder hasn't fetched yet.
2. Fetch, check and pull:

   ```bash
   git fetch
   git status
   git pull
   ```

   `git status` says the branch is behind by 2 commits and can be fast-forwarded. `git pull` prints `Fast-forward` and lists `README.md` and `faq.html`.

3. Run `git rev-parse --short HEAD` in each terminal and compare the hashes.

**Check your work**

You are done when all of these are true:

- On GitHub, open `my-site` and click the commit count or the clock icon (**Commits**) above the file list. The three newest commits are `Add FAQ page`, `Add team notes to README` and `Add news page`, in that order, with no merge commit between them.
- In either terminal, `git log --oneline --graph -4` shows a straight line.
- In both terminals, `git status` says `Your branch is up to date with 'origin/main'.`, and `git rev-parse --short HEAD` prints the same hash.

**Clean up**

1. Delete the lab key from your account. Go to **Settings > SSH and GPG keys**, click **Delete** next to `lab-codespace` and confirm. From now on, nothing can use that key to reach your account.
2. Optional: remove the key files and the teammate clone from the Codespace:

   ```bash
   rm ~/.ssh/id_ed25519 ~/.ssh/id_ed25519.pub
   rm -rf ~/teammate
   ```

3. Stop the Codespace. Go to `github.com/codespaces`, click the **...** menu next to your `my-site` Codespace and choose **Stop codespace**. You can also press `F1` inside the Codespace and run **Codespaces: Stop Current Codespace**.
4. Keep the new commits in `my-site`. Later labs build on them.
