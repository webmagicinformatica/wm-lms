# Lab: Fork a repository and contribute a pull request

**Goal**

You will fork the course practice repository, add your name to its guestbook in your fork, and open a pull request to a repository you cannot push to.

**Where and cost**

- **Where:** the GitHub web UI. A CLI fallback is given at the end.
- **Time:** about 10 minutes.
- **Cost:** nothing.

**Before you start**

- You have finished **Lab: Squash and merge a pull request that closes its issue**, so you know how a pull request moves from open to merged.
- You need the link to the course practice repository, `guestbook`, from this lab's page.

## Fork the practice repository and open a guestbook pull request

1. Open the course practice repository, `guestbook`, from the link on this lab's page.
2. Read `CONTRIBUTING.md` and `CODE_OF_CONDUCT.md`. They tell you which file to edit and the exact format for your entry.
3. Click **Fork** (top right), then **Create a new fork**. Keep:
   - Owner: your account
   - Repository name: `guestbook`
   - **Copy the `main` branch only:** ticked

   Click **Create fork**.
4. In your fork, look for a message saying it is behind the original repository. If you see one, click **Sync fork > Update branch**.
5. Open the guestbook file named in `CONTRIBUTING.md` and click the pencil icon. Add one line with your GitHub username in the format the file asks for.
6. Click **Commit changes...** and enter:
   - Commit message: `Add <your-username> to the guestbook`
   - Choose **Create a new branch for this commit and start a pull request**.
   - Branch name: `add-<your-username>`

   Click **Propose changes**.
7. On the comparison page, check the bar at the top. It should read **base repository:** the course `guestbook` repository, **base:** `main`, **head repository:** `<your-username>/guestbook`, **compare:** `add-<your-username>`. If the base repository shows your fork instead, change it.
8. Give the pull request a short title and description. Make sure **Allow edits by maintainers** is ticked, then click **Create pull request**.
9. Open the course repository's **Pull requests** tab. Your pull request should be listed as **Open**. The course maintainers will merge or close it.

**CLI fallback.**

```bash
UPSTREAM="OWNER/guestbook"   # replace with the practice repository shown on the lab page
gh repo fork "$UPSTREAM" --clone
cd guestbook
git remote -v
git switch -c add-my-name
# edit the guestbook file as CONTRIBUTING.md describes, then:
git commit -am "Add my name to the guestbook"
git push -u origin add-my-name
gh pr create --repo "$UPSTREAM" --fill
```

`git remote -v` should list `origin` (your fork) and `upstream` (the course repository). `gh repo fork --clone` adds both for you. The last command prints the link to your pull request on the course repository.

**Check your work**

You are done when all three of these are true:

- Issue "Add a footer" in `my-site` is **Closed** by its merged pull request (from the previous lab).
- The commit history of `main` in `my-site` shows one squashed commit for the footer.
- Your guestbook pull request is listed as **Open** on the course practice repository.

**Clean up**

No clean-up is needed. Nothing in this section's labs costs money. Keep `my-site`, its issue form, labels and milestone, because you will use them again in the capstone. Keep your `guestbook` fork until the maintainers have merged or closed your pull request. After that you can delete it from the fork's **Settings > General > Danger Zone > Delete this repository** if you wish.
