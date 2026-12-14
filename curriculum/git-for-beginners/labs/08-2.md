# Lab: Give the codespace a dev container

**Goal**

You will add a dev container file to `my-site`, so every codespace gets the same image, the GitHub CLI and a Markdown linter. You will rebuild your codespace to use it, check the result, and merge the change with `gh`.

**Where and cost**

- **Environment:** your `my-site` codespace.
- **Time:** about 13 minutes. Rebuilding the codespace takes a few minutes of that.
- **Cost:** free within the free monthly Codespaces usage. Compute time counts whenever the codespace is running, including during the rebuild, and storage counts whenever it exists, even when stopped. For the current free hours and storage, check the GitHub Codespaces billing documentation.

**Before you start**

Continue in your `my-site` codespace from **Lab: Take an issue to a merged pull request with gh**. In the terminal, run `git switch main`, `git pull` and `git status`; the working tree should be clean.

## Add the dev container file on a branch

A dev container file tells Codespaces which image to start from, which tools to add and which VS Code extensions to install. `main` is protected, so you make the change on a branch.

1. Create a branch with `git switch -c chore/dev-container`. Git replies `Switched to a new branch 'chore/dev-container'`.
2. Check whether the repository already has a dev container folder with `ls -a .devcontainer`.
   - If you see `No such file or directory`, carry on.
   - If the folder exists, open its `devcontainer.json` and use the content below in place of what is there.
3. Create the file in the **Explorer** view:
   1. Hover over the `MY-SITE` heading and click **New Folder**. Name it `.devcontainer`.
   2. Right-click the new folder, choose **New File**, and name it `devcontainer.json`.
   3. Paste this content and save with **Ctrl+S** (**Cmd+S** on macOS):

   ```json
   {
     "name": "my-site",
     "image": "mcr.microsoft.com/devcontainers/base:ubuntu-24.04",
     "features": {
       "ghcr.io/devcontainers/features/github-cli:1": {}
     },
     "customizations": {
       "vscode": {
         "extensions": [
           "DavidAnson.vscode-markdownlint"
         ]
       }
     }
   }
   ```

   | Key | What it does |
   |---|---|
   | `image` | The base container: Ubuntu 24.04 with Git and common tools |
   | `features` | Adds the GitHub CLI, which a plain base image does not include |
   | `customizations.vscode.extensions` | Installs markdownlint, a linter that flags Markdown style problems |

   **Terminal fallback:** run `mkdir -p .devcontainer`, then `code .devcontainer/devcontainer.json`, paste the same content and save.

## Rebuild and check

1. Open the Command Palette with **Ctrl+Shift+P** (**Cmd+Shift+P** on macOS, or **F1**), type `Codespaces: Rebuild Container`, press Enter and confirm with **Rebuild**. You may also see a notification offering to rebuild; either way works.

   The window reconnects when the rebuild finishes. Your files under `/workspaces` are kept, including the uncommitted `devcontainer.json` and the current branch. Anything outside that folder, such as `~/.gitconfig`, is reset.
2. When the codespace reopens, open a terminal and run:

   ```bash
   git branch --show-current
   git --version
   gh --version
   gh auth status
   ```

   You should see `chore/dev-container`, a Git version line and a `gh` version line, and `gh auth status` reporting that you are logged in to github.com.
3. Open the **Extensions** view (**Ctrl+Shift+X**, or **Cmd+Shift+X** on macOS) and type `markdownlint`. It should show as installed.
4. Open `README.md`, then the **Problems** panel (**Ctrl+Shift+M**, or **Cmd+Shift+M** on macOS). Any Markdown style issues appear there with a rule code such as `MD022`. An empty panel is also fine.
5. The rebuild reset your global Git settings. Run `git config user.name` and `git config user.email`. If either prints nothing, set it again with `git config --global user.name "Your Name"` and `git config --global user.email "<your-noreply-address>"`.

## Merge the dev container change with gh

1. Commit the file and push the branch:

   ```bash
   git add .devcontainer/devcontainer.json
   git commit -m "Add a dev container with the Markdown linter" -m "New codespaces get the same image, the GitHub CLI and markdownlint."
   git push -u origin chore/dev-container
   gh pr create --fill
   ```

   `gh` prints `Creating pull request for chore/dev-container into main in <your-username>/my-site`, followed by the URL.
2. Squash-merge it and delete the branch with `gh pr merge --squash --delete-branch`. If the base branch policy prohibits the merge, add `--admin`, as in the previous lab.
3. Bring your local `main` up to date:

   ```bash
   git switch main
   git pull
   git branch
   ```

   `git branch` should list only `main`. If `chore/dev-container` is still listed, delete it with `git branch -D chore/dev-container`.

**If the rebuild fails** and you land in a recovery container, open the Command Palette and run `Codespaces: View Creation Log`. A typo in `devcontainer.json` is the usual cause: fix it, save, and rebuild again.

**Check your work**

You are done when markdownlint is listed as installed in the **Extensions** view, `gh --version` works, and `cat .devcontainer/devcontainer.json` on `main` shows the file you wrote.

**Clean up**

Stop the codespace from the Command Palette (`Codespaces: Stop Current Codespace`) or from **github.com/codespaces**. Keep the codespace: the next lab ships a release from it.
