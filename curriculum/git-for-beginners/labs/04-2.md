# Lab: Clone a teammate copy, push and fetch

**Goal**

You will play two developers who share one GitHub repository. You will clone `my-site` a second time over SSH into a "teammate" folder, compare the two clones, push a commit from one, and see what `git fetch` changes in the other.

**Where and cost**

- **Environment:** your `my-site` Codespace, mostly in the terminal.
- **Time:** about 12 minutes.
- **Cost:** free, within the Codespaces free monthly usage. Stop the Codespace when you finish.

**Before you start**

Continue in your `my-site` Codespace from **Lab: Create an SSH key and connect to GitHub**. The `lab-codespace` key must still be on your account. Open a terminal; it starts in `/workspaces/my-site`, the "original developer". Replace `<your-username>` with your GitHub username in the commands below.

## Clone a second copy

1. Copy the SSH clone URL. On your `my-site` repository page, click the green **Code** button. Choose the **Local** tab, then the **SSH** sub-tab, and copy the URL. It looks like `git@github.com:<your-username>/my-site.git`.
2. Clone the repository a second time, into your home folder:

   ```bash
   git clone git@github.com:<your-username>/my-site.git ~/teammate
   ```

   You should see `Cloning into '/home/codespace/teammate'...` followed by counting and receiving objects, with no password prompt.

3. Open a second terminal for the teammate. In the terminal panel, click the **Split Terminal** icon, or use **Terminal > New Terminal** again. In the new terminal, run `cd ~/teammate`.
4. Give the teammate a different name in this clone only. The email stays your noreply address, so the commits still link to your account.

   ```bash
   git config user.name "Teammate (lab)"
   git config --show-origin user.name
   ```

   The second command shows the value comes from `file:.git/config`. A local setting overrides your global one, but only inside this repository.

From here on, "original terminal" means `/workspaces/my-site` and "teammate terminal" means `~/teammate`. Run `pwd` whenever you are unsure which one you are in.

## Compare the two clones

1. In the **original terminal**, run:

   ```bash
   git remote -v
   git branch -vv
   ```

2. Run the same two commands in the **teammate terminal**.
3. Compare the results:

   | What you see | Original folder | Teammate folder |
   |---|---|---|
   | Remote name | `origin` | `origin` |
   | Remote URL | an HTTPS URL starting with `https://github.com/` | `git@github.com:<your-username>/my-site.git` |
   | How it authenticates | the Codespace's built-in token over HTTPS | your new SSH key |
   | `git branch -vv` | `* main <hash> [origin/main] <last message>` | the same branch, the same hash, the same `[origin/main]` |

   Both folders point at the same repository and track the same branch. Only the transport and the credentials differ. Each remote is listed twice, once for `(fetch)` and once for `(push)`.

## Push from one copy, fetch in the other

1. In the **original terminal**, add a news page, commit it and push:

   ```bash
   cat > news.html <<'EOF'
   <html lang="en">
   <head><meta charset="utf-8"><title>News</title></head>
   <body><h1>News</h1><p>Site news will appear here.</p></body>
   </html>
   EOF
   git add news.html
   git commit -m "Add news page"
   git push
   ```

   The push ends with a line like `<old-hash>..<new-hash>  main -> main`.

2. In the **teammate terminal**, run `git status` *before* fetching. It still says `Your branch is up to date with 'origin/main'.` This is not a bug. `git status` compares your branch with your last known copy of `origin/main`, and the teammate folder hasn't asked GitHub for news yet.
3. Now fetch and check again:

   ```bash
   git fetch
   git status
   git branch -vv
   ```

   `git fetch` downloads the new commit. `git status` now says `Your branch is behind 'origin/main' by 1 commit, and can be fast-forwarded.` The `git branch -vv` output shows `[origin/main: behind 1]`. Fetching changed what you know, but your files did not change. Run `ls` and you won't see `news.html` yet.
4. Leave the teammate folder behind on purpose. Do not pull yet.

**Check your work**

You are done when:

- `git remote -v` shows an HTTPS URL in the original folder and the `git@github.com:` URL in `~/teammate`.
- On GitHub, the newest commit on `main` is `Add news page`.
- In the teammate terminal, `git status` says the branch is behind `origin/main` by 1 commit.

**Clean up**

Stop the Codespace from `github.com/codespaces` (**...** menu, **Stop codespace**). Keep the Codespace, the `~/teammate` clone (still one commit behind) and the SSH key: the next lab continues with both developers.
