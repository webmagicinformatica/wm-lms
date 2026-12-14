# Lab: Describe, license and template your repository

**Goal**

Your `gh900-portfolio` repository has code and history, but a visitor cannot yet tell what it is or how they may use it. You give it a description, a website and topics, add a license and a `.gitignore`, then turn it into a template repository and create a copy from it to see how a template differs from a fork.

**Where and cost**

- **Environment:** the GitHub web UI in any modern browser. A few steps show an optional GitHub CLI (`gh`) fallback.
- **Time:** about 13 minutes.
- **Cost:** nothing. Everything works on a free personal account with public repositories.

**Before you start**

- You are signed in to github.com with your own free account.
- You have the **public** repository `gh900-portfolio` with a README from the earlier labs. If you don't, create it: **+** > **New repository**, name `gh900-portfolio`, **Public**, turn on **Add README**, **Create repository**.
- Replace `your-username` with your GitHub username in the steps below.
- Everything in a public repository is visible to everyone. In the license step you can use your GitHub username instead of your full name.

## Describe the repository in the About panel

1. Open `https://github.com/your-username/gh900-portfolio` on the **Code** tab.
2. In the right-hand column, select the gear icon next to **About**. The **Edit repository details** dialog opens.
3. Fill in the fields:
   - **Description:** `My GH-900 study portfolio: notes, labs and practice work`
   - **Website:** `https://github.com/your-username` (a link you own; you can change it later)
   - **Topics:** type `github` and press Enter, then `gh-900` and Enter, then `portfolio` and Enter. Topics use lowercase letters, numbers and hyphens.
4. Under **Include in the home page**, leave **Releases** selected. You use it in a later lab.
5. Select **Save changes**. Select the `gh-900` topic: GitHub opens a page of public repositories that use it. Go back.

Optional CLI fallback (from a terminal signed in with `gh auth login`):

```bash
gh repo edit your-username/gh900-portfolio \
  --description "My GH-900 study portfolio: notes, labs and practice work" \
  --homepage "https://github.com/your-username" \
  --add-topic github --add-topic gh-900 --add-topic portfolio
```

## Add a license and a .gitignore

6. Select **Add file** > **Create new file**. In **Name your file...**, type `LICENSE`, then select **Choose a license template**.
7. Select **MIT License**. Leave **Year** as is, enter your name or GitHub username as **Full name**, and select **Review and submit**.
8. Select **Commit changes...**, enter **Commit message:** `Add MIT license`, select **Commit directly to the main branch**, and select **Commit changes**. The About panel now shows **MIT license**.
9. Select **Add file** > **Create new file** again and type `.gitignore`. Open the **Choose .gitignore template** drop-down, type `Node` and select **Node**. The editor fills with patterns such as `node_modules/`.

   If GitHub says a `.gitignore` already exists, cancel, open the existing file with the pencil icon and add the line `node_modules/`.
10. Commit it with the message `Add .gitignore for Node`, directly to `main`.

A `.gitignore` only affects files that Git is not already tracking. A file committed earlier stays in the repository until you remove it from Git.

## Turn the repository into a template and create a copy

11. Select **Settings** > **General**. Under the repository name, select **Template repository**. GitHub saves this straight away.
12. Return to the **Code** tab. Select the green **Use this template** > **Create a new repository**.
13. Fill in **Owner:** your username, **Repository name:** `gh900-portfolio-copy`, **Description:** `Practice copy created from a template`, **Public**. Leave **Include all branches** cleared. Select **Create repository**.
14. The new repository shows **generated from your-username/gh900-portfolio** under its name. Open its commit history: it has just **one** commit, with all the files in it.
    - A repository created from a template starts a fresh history and has no link back for pull requests.
    - A fork keeps the full history and stays connected to the original.

Optional CLI fallback:

```bash
gh repo edit your-username/gh900-portfolio --template
gh repo create gh900-portfolio-copy --template your-username/gh900-portfolio --public
```

**Check your work**

- The About panel of `gh900-portfolio` shows your description, website, three topics and **MIT license**.
- The file list includes `LICENSE` and `.gitignore`.
- `gh900-portfolio-copy` says **generated from your-username/gh900-portfolio** and has one commit.

**Clean up**

Delete the copy. Keep `gh900-portfolio` with its license, files and template setting: the next labs build on it.

1. Open `https://github.com/your-username/gh900-portfolio-copy` > **Settings**.
2. In the **Danger Zone**, select **Delete this repository**, then **I want to delete this repository** and **I have read and understand these effects**.
3. Type `your-username/gh900-portfolio-copy` and select **Delete this repository**. GitHub may ask for your password, passkey or two-factor code. Make sure the name ends in `-copy`.

Optional CLI fallback (deleting needs an extra permission):

```bash
gh auth refresh -h github.com -s delete_repo
gh repo delete your-username/gh900-portfolio-copy --yes
```
