# Lab: Find a bad commit with git bisect and revert it

**Goal**

You will find the commit that broke the support page title with `git bisect run`, then undo it on the shared `main` branch with `git revert` and push the fix.

**Where and cost**

- **Where:** your `my-site` Codespace, plus a check in the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** nothing, within the free monthly Codespaces usage. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Backport a fix with cherry-pick**. Open a terminal in `/workspaces/my-site`.

## Find the broken commit with git bisect

1. Switch to `main` and run the title check:

   ```bash
   git switch main
   ./check.sh; echo "exit code: $?"
   ```

   It prints `exit code: 1`, which means the title is broken. Run `grep title support.html` and you will see `<title>Support - My Site<title>`: the closing slash is missing.
2. Confirm a commit where the title was still correct:

   ```bash
   git log --oneline -1 main~8
   git show main~8:support.html | grep title
   ```

   The first line is `Note the email fix in the changelog`, and its title line is correct.
3. Start bisect, mark the current commit as bad and the older one as good:

   ```bash
   git bisect start
   git bisect bad
   git bisect good main~8
   ```

   Git checks out a commit halfway between the two and tells you roughly how many revisions and steps are left.
4. Let the script do the testing:

   ```bash
   git bisect run ./check.sh
   ```

   Git runs `./check.sh` on each commit it picks. Exit code 0 marks the commit good and exit code 1 marks it bad, and each answer halves the range. After a few rounds it prints `... is the first bad commit` with the details of `Tidy the support page head`.
5. Save the bad commit's hash before you leave bisect, then end the session:

   ```bash
   BAD=$(git rev-parse refs/bisect/bad)
   git log --oneline -1 "$BAD"
   git bisect reset
   ```

   The log line shows `Tidy the support page head`. `git bisect reset` returns you to `main`.

**Want to try it by hand?** Run `git bisect start`, `git bisect bad` and `git bisect good main~8` again. At each step, run `./check.sh; echo $?` yourself and type `git bisect good` or `git bisect bad`. Finish with `git bisect reset`.

## Revert the bad commit on main

1. `main` is shared and already pushed, so don't reset it. Add a new commit that undoes the bad one:

   ```bash
   git revert --no-edit "$BAD"
   ```

   The output starts with `[main` and a short hash, then `Revert "Tidy the support page head"`, and shows one file changed. If you closed the terminal and lost `$BAD`, run `git log --oneline main`, copy the hash of `Tidy the support page head`, and use it in place of `"$BAD"`.
2. Check the fix:

   ```bash
   ./check.sh && echo "Title is correct again"
   ```

   It prints `Title is correct again`. A revert undoes the **whole** commit, so the meta description line that the commit added is gone too. If you wanted to keep it, you would add it back in a new commit.
3. Push `main` with `git push`.
4. On github.com, switch the branch menu back to **main** and open the commits list. The top commit is `Revert "Tidy the support page head"`. Click it: the diff restores `</title>` and removes the description line.

**Check your work**

You are done with this section's labs when all of these are true:

- `git log --oneline main~1..feature/faq` lists exactly three commits: `Add the FAQ page to the changelog`, `Style the FAQ page` and `Add the FAQ page`. (`main~1` is used because `main` now has the revert commit on top.)
- `git log -1 release-1.0` shows the email fix with its `(cherry picked from commit ...)` line.
- `git bisect run ./check.sh` named `Tidy the support page head` as the first bad commit.
- `git log --oneline -3 main` shows `Revert "Tidy the support page head"` at the top, `./check.sh` exits with code 0, and the revert also appears on `main` on github.com.

**Clean up**

1. Optionally, delete the local backup branch, which you no longer need:

   ```bash
   git branch -D backup/faq
   ```

2. If you disabled a ruleset at the start of this section, set its **Enforcement status** back to **Active**.
3. Stop the Codespace. Go to github.com/codespaces, click the **...** menu next to your Codespace and choose **Stop codespace**. You can also open the Command Palette (Ctrl+Shift+P, or Cmd+Shift+P on macOS) and run **Codespaces: Stop Current Codespace**.

The files `support.html`, `CHANGELOG.md` and `check.sh`, and the `feature/faq` and `release-1.0` branches, can stay in your repository. They do no harm.
