# Lab: Take an issue to a merged pull request with gh

**Goal**

You will use the GitHub CLI (`gh`) to open an issue, push a fix on a branch, open a pull request that closes the issue, and squash-merge it, all without leaving the terminal.

**Where and cost**

- **Environment:** a GitHub Codespace for `my-site`, plus a quick look at the pull request in your browser.
- **Time:** about 12 minutes.
- **Cost:** free on a GitHub Free personal account within the free monthly Codespaces usage. Issues and pull requests cost nothing. Stop the codespace when you finish.

**Before you start**

- You have `my-site` with the `main` ruleset from **Lab: Protect main with a ruleset and test a direct push**: a pull request with one approval is required, force pushes are blocked, linear history is required, and you are on the bypass list for pull requests only. Direct pushes to `main` are rejected, so every change goes through a branch and a pull request.
- Squash merging must be allowed: on github.com, open `my-site`, go to **Settings > General**, scroll to **Pull Requests** and make sure **Allow squash merging** is ticked.
- Open your codespace at **github.com/codespaces**, or create one from the repository page with **Code > Codespaces > Create codespace on main**. If you are asked for a machine type, pick the smallest one.

## Start from an up-to-date main

1. In the codespace terminal (**Terminal > New Terminal** if none is open), run:

   ```bash
   git switch main
   git pull
   git status
   gh auth status
   ```

   `git status` should say `nothing to commit, working tree clean`. If it lists changes, commit or stash them first. `gh auth status` reports that you are logged in to github.com. In a codespace this uses the `GITHUB_TOKEN` that Codespaces provides.
2. Check that your commit identity is set with `git config user.name` and `git config user.email`. If either prints nothing, set it again with `git config --global user.name "Your Name"` and `git config --global user.email "<your-noreply-address>"`.

## Open an issue and a pull request that closes it

1. Create an issue. The commands save its URL and number in shell variables for later steps:

   ```bash
   ISSUE_URL=$(gh issue create --title "README does not say how to view the site" --body "Add a short section to README.md that explains how to open the site.")
   echo "$ISSUE_URL"
   ISSUE=${ISSUE_URL##*/}
   echo "Issue number: $ISSUE"
   ```

   You should see the issue URL, for example `https://github.com/<your-username>/my-site/issues/7`, and then the number on its own. If you close the terminal, the variables are lost, so note the number.
2. Run `gh issue list` to confirm it is there.
3. Create a branch for the fix and add the missing section to `README.md`:

   ```bash
   git switch -c fix/readme-view-site
   printf '\n## View the site\n\nOpen `index.html` in any web browser.\n' >> README.md
   git diff
   ```

   `git diff` shows three new lines at the end of `README.md`: a blank line, the `## View the site` heading and the sentence.
4. Commit with a closing keyword in the body, push, and open the pull request:

   ```bash
   git add README.md
   git commit -m "Explain how to view the site in README" -m "Closes #$ISSUE"
   git push -u origin fix/readme-view-site
   gh pr create --fill
   ```

   - The commit body becomes `Closes #7` (with your number).
   - `--fill` uses your commit subject as the pull request title and copies the body into the description, so `gh` asks no questions.
   - `gh` prints the new pull request URL.
5. Run `gh pr view`. The output shows the title, the state `Open` and the body `Closes #<your number>`.
6. Ctrl+click (Cmd+click on macOS) the pull request URL to open it in your browser. In the right-hand sidebar, under **Development**, the issue is listed as linked.

## Squash-merge from the terminal

1. Still on the `fix/readme-view-site` branch, merge:

   ```bash
   gh pr merge --squash --delete-branch
   ```

   - If `gh` asks whether to delete the branch or what to do next, answer yes and choose **Submit**.
   - If you see a message that the base branch policy prohibits the merge, the ruleset is asking for an approval you cannot give yourself. Run the command again with `--admin`, which uses your bypass permission for pull requests: `gh pr merge --squash --delete-branch --admin`. On a team, you would wait for a reviewer's approval instead.

   **Web UI fallback.** On the pull request page, tick the option to merge without waiting for requirements to be met (bypass rules), choose **Squash and merge** from the merge button's menu, and click **Confirm squash and merge**.
2. Update `main` and confirm that the issue closed itself:

   ```bash
   git switch main
   git pull
   git branch
   git log --oneline --graph -3
   gh issue view "$ISSUE"
   ```

   - `git branch` should list only `main`. If `fix/readme-view-site` is still listed, delete it with `git branch -D fix/readme-view-site`. You need `-D` because Git does not recognise a squash-merged branch as merged.
   - The log shows the squash commit at the top of `main`.
   - `gh issue view` shows the issue as closed, because the pull request that said `Closes #<n>` was merged into the default branch.

**Check your work**

You are done when `gh issue view <number>` shows your README issue as closed by the merged pull request, and `git log --oneline -1 main` shows the squash commit "Explain how to view the site in README".

**Clean up**

Stop the codespace: open the Command Palette and run `Codespaces: Stop Current Codespace`, or use **...** next to it on **github.com/codespaces**. Keep the codespace and the merged change: the next labs build on them.
