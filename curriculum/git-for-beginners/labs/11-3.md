# Lab: Block short commit messages with a commit-msg hook

**Goal**

You will write a `commit-msg` hook that rejects messages shorter than 10 characters, test it with a short and a long message, and see why hooks are not shared when someone clones the repository.

**Where and cost**

- **Where:** your `my-site` Codespace.
- **Time:** about 8 minutes.
- **Cost:** free within the free monthly Codespaces usage. Nothing is pushed.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Rescue detached HEAD work and a commit on the wrong branch**. Run `git switch main` in the terminal.

## Add a commit-msg hook

1. Look at the sample hooks Git created:

   ```bash
   ls .git/hooks
   ```

   You see files such as `commit-msg.sample` and `pre-commit.sample`. Samples do not run, because their names end in `.sample`.
2. Work on a practice branch so that test commits stay off `main`:

   ```bash
   git switch -c lab-hooks
   ```

3. Create the hook. The `printf` command writes the first line of the script, the interpreter line that tells the system to run the file with `/bin/sh`. The rest is added below it:

   ```bash
   printf '\043\041/bin/sh\n' > .git/hooks/commit-msg
   cat >> .git/hooks/commit-msg <<'EOF'
   # Reject commit messages shorter than 10 characters.
   msg=$(grep -v '^#' "$1" | tr -d '\n')
   if [ ${#msg} -lt 10 ]; then
     echo "commit-msg hook: message must be at least 10 characters." >&2
     exit 1
   fi
   EOF
   chmod +x .git/hooks/commit-msg
   head -n 3 .git/hooks/commit-msg
   ```

   `head` shows the interpreter line ending in `/bin/sh`, then the comment and the `msg=` line. Git passes the hook the path to the message file as `$1`. If the hook exits with a non-zero code, Git cancels the commit.
4. Test it with a short message:

   ```bash
   git commit --allow-empty -m "fix"
   git log --oneline -1
   ```

   You see `commit-msg hook: message must be at least 10 characters.`, and the latest commit is unchanged. `--allow-empty` lets you test without editing a file.
5. Test it with a longer message:

   ```bash
   git commit --allow-empty -m "Test the commit-msg hook"
   git log --oneline -1
   ```

   The commit succeeds and appears at the top of the log.
6. See why hooks are not shared on clone: run `git status`. The output shows a clean working tree, and the hook is not listed. `.git/hooks` is not part of the repository's tracked files, so a teammate who clones `my-site` does not get your hook. Shared hooks need `core.hooksPath` pointing at a tracked folder, or a tool such as the pre-commit framework. Real enforcement belongs on the server, in CI checks and rulesets.
7. Optional: see that a hook can be skipped. Run `git commit --allow-empty --no-verify -m "wip"`. The commit succeeds even though the message is short.

**Check your work**

You are done when `git commit --allow-empty -m "fix"` prints `commit-msg hook: message must be at least 10 characters.` and creates no commit, while a message of 10 characters or more commits normally.

**Clean up**

Keep the hook and the `lab-hooks` branch for now. The hook stays active in the next lab, so keep commit messages at 10 characters or more. Stop the Codespace at github.com/codespaces if you are taking a break.
