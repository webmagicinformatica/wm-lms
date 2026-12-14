# Lab: Add Git aliases, then tag and publish v1.0.0

**Goal**

You will add two Git aliases and a push default, then ship the first release of `my-site`: an annotated tag `v1.0.0` and a GitHub release with generated notes and a zip of the site attached. You finish by checking the release in github.dev.

**Where and cost**

- **Environment:** your `my-site` codespace, plus the Releases page and github.dev in your browser.
- **Time:** about 15 minutes.
- **Cost:** free within the free monthly Codespaces usage. Releases and tags cost nothing.

**Before you start**

Continue in your `my-site` codespace from **Lab: Give the codespace a dev container**. Run `git switch main` and `git pull`. The working tree should be clean.

## Add aliases and a push default

1. Add the two aliases and the push setting:

   ```bash
   git config --global alias.lg "log --oneline --graph --decorate --all"
   git config --global alias.st "status -sb"
   git config --global push.autoSetupRemote true
   ```

   The commands print nothing when they succeed. With `push.autoSetupRemote` on, the first `git push` of a new branch creates the remote branch and sets it as the upstream, so you no longer need `-u origin <branch>`.
2. Confirm all three settings:

   ```bash
   git config --global --get-regexp '^(alias|push)\.'
   ```

   You should see `alias.lg ...`, `alias.st ...` and `push.autosetupremote true`. Git stores config keys in lowercase.
3. Try the aliases. `git st` shows a short status starting with `## main...origin/main`. `git lg` shows the history as a compact graph, with branch names next to the commits they point to. The top commits on `main` are your two squash merges from this section.

These settings live in `~/.gitconfig` inside this codespace, so a rebuild or a new codespace resets them.

## Create and push the annotated tag v1.0.0

1. Create an annotated tag on the latest `main` commit:

   ```bash
   git tag -a v1.0.0 -m "my-site 1.0.0: first release"
   ```

2. Look at it with `git show v1.0.0 --no-patch`. The output has the tag itself (`tag v1.0.0`, a `Tagger:` line with your name and noreply email, the date and your message) and then the commit it points to. A lightweight tag would show only the commit.
3. Push this one tag with `git push origin v1.0.0`. The output includes `* [new tag]  v1.0.0 -> v1.0.0`. The `main` ruleset does not apply to tags, so the push is accepted.
4. Run `git ls-remote --tags origin`. You see `refs/tags/v1.0.0` and `refs/tags/v1.0.0^{}`. The second line appears for annotated tags and points to the commit behind the tag object.

## Publish the release with an asset

1. Build a zip of the site exactly as it was at the tag. `git archive` includes only committed files and leaves out `.git`. The zip goes to `/tmp` so it never shows up in `git status`:

   ```bash
   git archive --format=zip --prefix=my-site/ -o /tmp/my-site-v1.0.0.zip v1.0.0
   ls -lh /tmp/my-site-v1.0.0.zip
   ```

2. Create the release, generate the notes and attach the zip:

   ```bash
   gh release create v1.0.0 /tmp/my-site-v1.0.0.zip --title "v1.0.0" --generate-notes --verify-tag
   ```

   `--generate-notes` has GitHub write the notes from the merged pull requests. `--verify-tag` stops if the tag does not already exist on GitHub, instead of creating a new one. `gh` prints the release URL, ending in `/releases/tag/v1.0.0`.
3. Run `gh release view v1.0.0`. It shows the title, the notes with a **What's Changed** list of your two merged pull requests and a **Full Changelog** link, and the asset `my-site-v1.0.0.zip`.
4. On the repository's main page, click **Releases** in the right-hand sidebar. **v1.0.0** is marked **Latest**, with the notes and an **Assets** section listing `my-site-v1.0.0.zip` next to the **Source code** archives GitHub adds to every release.

**Web UI fallback** (if `gh release create` fails): copy the zip into the workspace with `cp /tmp/my-site-v1.0.0.zip .`, right-click it in the **Explorer**, choose **Download**, then delete the copy. On the repository page, click **Releases > Draft a new release**, choose the tag `v1.0.0`, type the title `v1.0.0`, click **Generate release notes**, drag the zip into the attachments area and click **Publish release**.

## Check the release from github.dev

1. On the **Releases** page, click the `v1.0.0` tag link under the release title. The page URL ends in `/tree/v1.0.0`.
2. Click an empty part of the page and press `.` (full stop). github.dev opens the repository at `v1.0.0`. You can also change `github.com` to `github.dev` in the address bar.
3. Open `README.md` and confirm it has the **View the site** section. In the **Explorer**, confirm `.devcontainer/devcontainer.json` is there. The tag captured both merged changes.
4. Notice that github.dev has no terminal and does not run your dev container. For running commands, you use Codespaces. Close the tab; there is nothing to commit.

**If something goes wrong:** `gh release create` says the tag does not exist: push it first with `git push origin v1.0.0`. `gh` reports `HTTP 403`: run `gh auth status`; if the token lacks a permission, run `unset GITHUB_TOKEN` and then `gh auth login` in that terminal.

**Check your work**

You are done with this section's labs when:

1. **Releases** shows **v1.0.0** with generated notes and the asset `my-site-v1.0.0.zip`, and `gh release view v1.0.0` shows the same.
2. markdownlint is installed in the codespace, `gh --version` works, and `.devcontainer/devcontainer.json` is on `main`.
3. `gh issue view <number>` shows your README issue as closed by the merged pull request.
4. `git config --global --get-regexp '^(alias|push)\.'` lists `alias.lg`, `alias.st` and `push.autosetupremote true`.

**Optional:** to prove a new codespace picks up the dev container from `main`, create one from **Code > Codespaces > Create codespace on main**, check the Extensions view, and delete it straight away.

**Clean up**

1. Stop the codespace: run `Codespaces: Stop Current Codespace` from the Command Palette, or use **...** next to it on **github.com/codespaces**.
2. On **github.com/codespaces**, delete any codespaces you no longer need. All your work is pushed, so deleting the `my-site` codespace loses only your global Git aliases and settings and the zip in `/tmp`, which is already attached to the release.
3. Keep the `v1.0.0` tag, the release and the `main` ruleset. Later labs build on them.
