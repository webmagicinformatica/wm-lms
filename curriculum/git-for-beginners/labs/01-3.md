# Lab: Find where Git keeps your settings and history

**Goal**

You will use the terminal to read where Git stores each setting, see which level wins when the same setting appears twice, and find the hidden `.git` folder that holds a repository's history.

**Where and cost**

- **Where:** your `my-site` Codespace, in the browser.
- **Time:** about 8 minutes.
- **Cost:** free, within the Codespaces free monthly allowance. Stop the Codespace at the end.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Configure Git in a Codespace**. Open it from `https://github.com/codespaces` by selecting its name, and open a terminal (**Terminal > New Terminal**). Run `pwd` and check that you are in `/workspaces/my-site`.

## See where each value lives

Git reads settings from up to three levels. The more specific level wins when the same setting appears in more than one place.

| Level | Applies to | File in a Codespace | Option |
|---|---|---|---|
| System | Every user on the machine | `/etc/gitconfig` | `--system` |
| Global | Your user account | `~/.gitconfig` in your home folder | `--global` |
| Local | One repository | `.git/config` inside the repository | `--local` (the default) |

1. List every setting with the file it came from:

   ```bash
   git config --list --show-origin
   ```

   Each line starts with `file:` and a path, then a tab, then `key=value`. Look for:
   - your four values, coming from `.gitconfig` in your home folder. Run `echo ~` to see your home folder's full path.
   - lines from `.git/config`, such as `remote.origin.url=` followed by your repository's URL and `branch.main.remote=origin`. These are local to `my-site`.
   - possibly lines from `/etc/gitconfig`, for example a credential helper that Codespaces adds so that Git can sign in to GitHub for you.

   Git shows key names in lowercase, so `init.defaultBranch` appears as `init.defaultbranch`.
2. To see the level names as well, add `--show-scope`:

   ```bash
   git config --list --show-origin --show-scope
   ```

   Each line now starts with `system`, `global` or `local`.
3. See which level wins. Set a local name in `my-site` only, read it, then remove it:

   ```bash
   git config user.name "Local Test"
   git config --show-origin user.name
   git config --unset user.name
   git config --show-origin user.name
   ```

   The first read shows `Local Test` from `.git/config`, because the local level overrides the global one. After `--unset`, the second read shows your real name from your global file again.

## Find the `.git` folder

1. List everything in the repository folder, including hidden files:

   ```bash
   ls -la
   ```

   Names that start with a dot are hidden from a plain `ls`. Find the line that ends in `.git`. It starts with `d`, which means it is a directory. You'll also see the site files from the template.
2. Look inside it, but don't change anything:

   ```bash
   ls .git
   cat .git/HEAD
   ```

   The first command lists entries such as `HEAD`, `config`, `objects` and `refs`. The second prints `ref: refs/heads/main`, which means you are on the `main` branch.

The `.git` folder **is** the repository. It holds every commit, every branch and the local config. If you delete it, the files in your folder stay, but the history is gone and the folder is no longer a Git repository. Never delete it.

**Check your work**

You're done when all of these are true:

1. `git config --show-origin user.name` shows your real name, coming from the `.gitconfig` file in your home folder (not `Local Test`).
2. `git config --list --show-origin --show-scope` shows your four values with the scope `global`, and `remote.origin.url` with the scope `local`.
3. `cat .git/HEAD` prints `ref: refs/heads/main`.

**Clean up**

1. Stop the Codespace so that it stops using your free allowance:
   - Go to `https://github.com/codespaces`.
   - Find the Codespace for `my-site`, select the **...** (three dots) menu next to it, then select **Stop codespace**.
   - Alternatively, inside the Codespace, open the Command Palette (`Ctrl+Shift+P` on Windows and Linux, `Cmd+Shift+P` on macOS) and run **Codespaces: Stop Current Codespace**.
2. Check that its status no longer shows as active on `https://github.com/codespaces`.
3. Keep the rest:
   - Keep the stopped Codespace, because later labs reuse it and your Git settings are saved in it. A stopped Codespace still counts toward your free storage, so delete it from the same menu if you won't come back for a while. If you delete it, set your Git config again in your next Codespace.
   - Keep the `my-site` repository, 2FA and the email privacy settings.
