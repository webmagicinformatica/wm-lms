# Lab: Create a secret gist and read its revisions

**Goal**

You share a small Markdown snippet as a secret gist, edit it once and read its revision history. You will see that "secret" means unlisted, not private, and that a gist is a small Git repository of its own.

**Where and cost**

- **Environment:** the GitHub web UI (gist.github.com). An optional check uses `git` in a terminal.
- **Time:** about 7 minutes.
- **Cost:** nothing on a free personal account.

**Before you start**

Continue signed in from **Lab: Turn on Discussions and start a wiki**. Do not put anything private in the gist: anyone who has the link to a secret gist can read it.

## Create the secret gist

1. Select **+** (top right of any GitHub page) > **New gist**, or go to `https://gist.github.com`.
2. Fill in:
   - Gist description: `GH-900 Git cheat sheet`
   - Filename including extension: `git-cheatsheet.md`
   - Content:

     ```markdown
     # Git cheat sheet

     - `git status` shows what has changed
     - `git add <file>` stages a change
     - `git commit -m "message"` records a snapshot
     ```
3. Check the green button. If it reads **Create public gist**, open the arrow next to it and choose **Create secret gist**. Then select **Create secret gist**.
4. Copy the page URL from your browser and keep it. You need it in clean-up.

## Edit it and read the revisions

5. Select **Edit** (top right of the gist).
6. Add one line at the end of the file:

   ```markdown
   - `git log --oneline` lists commits, one per line
   ```
7. Select **Update secret gist**.
8. Select the **Revisions** tab. It shows two revisions. The newer one shows the line you added as a change.

**Optional terminal check.** A gist is also a Git repository. Take the gist ID from the URL (the long string after your username) and run:

```bash
GIST_ID=paste-your-gist-id-here
git clone "https://gist.github.com/${GIST_ID}.git" my-gist
cd my-gist
git log --oneline
```

You see two commits, matching the two revisions. Then run `cd ..` and `rm -rf my-gist` to remove the local copy.

**Check your work**

The **Revisions** tab of your secret gist lists two revisions, and the newer one shows the `git log --oneline` line as an addition.

**Clean up**

Delete the secret gist. Open it from the URL you saved (or from **Your gists** in your profile menu, or `https://gist.github.com`), select **Delete** and confirm. The gist and all its revisions are removed. Nothing else from this lab is needed later.
