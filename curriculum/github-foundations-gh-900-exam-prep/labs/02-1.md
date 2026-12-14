# Lab: Create your repository and make your first commits

**Goal**

You create the `gh900-portfolio` repository on GitHub and open it in a codespace. In the codespace terminal you make two commits and read `git status`, `git log` and `git diff` at each stage. You will keep building on this repository in every later lab.

**Where and cost**

- **Environment:** the GitHub website and a GitHub Codespace. A codespace is a cloud development machine with a browser editor and a terminal. Nothing is installed on your computer.
- **Time:** about 12 minutes.
- **Cost:** free for most learners.
  - Personal GitHub accounts include a monthly allowance of Codespaces usage, covering compute time and storage.
  - The allowance amounts change. Before you start, open the Codespaces billing documentation, or **Settings > Billing and licensing** on your account, and check how much you have left.
  - These labs use the default (smallest) machine type. Stop the codespace whenever you take a break, so it does not keep using your allowance.

**Before you start**

- You need a free GitHub account, and you need to be signed in at github.com.
- You need a current desktop browser, such as Chrome, Edge, Firefox or Safari.
- If you already have a repository called `gh900-portfolio`, rename or delete it first, or pick a different name and use it in every step.
- This lab assumes your default branch name is `main`. Check this under **Settings > Repositories > Repository default branch**. If your setting is different, use your branch name wherever this lab says `main`.

## Create the repository on GitHub

1. On github.com, click the **+** icon in the top-right corner, then click **New repository**.
2. Fill in the form:
   - **Owner:** your personal account.
   - **Repository name:** `gh900-portfolio`
   - **Description:** `My GH-900 study portfolio`
   - **Visibility:** **Public**
   - **Add README:** turn it **On**. On the older form, this is a tick box called **Add a README file**.
   - Leave **.gitignore** and **License** set to none. You will add them in a later lab.
3. Click **Create repository**. You should see `README.md` in the file list and one commit, usually called **Initial commit**.

**CLI fallback.** If you have the GitHub CLI installed and signed in on your own computer, this command does the same thing and prints the URL of the new repository:

```bash
gh repo create gh900-portfolio --public --add-readme --description "My GH-900 study portfolio"
```

## Open the repository in a codespace

4. On the repository page, click the green **Code** button.
5. Select the **Codespaces** tab, then click **Create codespace on main**. A new browser tab opens, and the codespace takes a minute or two to start. The **Explorer** on the left lists `README.md`.
6. Find the terminal panel at the bottom of the editor. If you cannot see it, open the menu (the three-line icon at the top left) and choose **Terminal > New Terminal**, or press **Ctrl+`** (**Cmd+`** on a Mac). The prompt ends with something like `/workspaces/gh900-portfolio (main) $`. The `(main)` part tells you which branch you are on.
7. Check that Git knows who you are. Codespaces sets this from your GitHub account automatically.

   ```bash
   git config --get user.name
   git config --get user.email
   ```

   Each command should print one line. If either prints nothing, set it yourself, using the `@users.noreply.github.com` address shown under **Settings > Emails** on github.com:

   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "your-noreply-address@users.noreply.github.com"
   ```

## Make and inspect your first commits

8. Create `about.md`. Paste this whole block into the terminal and press **Enter**:

   ```bash
   cat > about.md <<'EOF'
   # About me

   I am learning Git and GitHub for the GH-900 exam.
   EOF
   ```

   UI alternative: right-click in the Explorer, choose **New File**, name it `about.md`, type the same three lines and save with **Ctrl+S** (**Cmd+S** on a Mac).

9. Run `git status`. `about.md` is listed under **Untracked files**: Git can see the file, but it is not tracking it yet.
10. Stage the file and check again. Staging adds the file to the list of changes that go into your next commit.

    ```bash
    git add about.md
    git status
    ```

    `about.md` now appears under **Changes to be committed** as a new file.

11. Commit it:

    ```bash
    git commit -m "Add about page"
    ```

    Git prints a line like `[main 3f2a1c9] Add about page` and `1 file changed, 3 insertions(+)`. Your short commit ID will be different.

12. Read the history with `git log --oneline`. You see two lines, newest at the top:
    - `Add about page`, marked `(HEAD -> main)`. HEAD points to the commit you are on now.
    - `Initial commit`, marked `(origin/main, origin/HEAD)`. `origin` is the GitHub copy of the repository. It has not seen your new commit yet.

13. Change the file, then compare it with the last commit:

    ```bash
    printf '\nGoal: pass GH-900 and use GitHub every day at work.\n' >> about.md
    git diff
    ```

    `git diff` shows changes that are not staged yet. The new lines start with `+`.

14. Stage the change, look at both diffs, then commit:

    ```bash
    git add about.md
    git diff
    git diff --staged
    git commit -m "Add a learning goal to the about page"
    ```

    Plain `git diff` now prints nothing, because nothing is left unstaged. `git diff --staged` shows the same `+` lines, because they are now in the staging area.

**Check your work**

Run `git log --oneline`. You should see three commits: `Add a learning goal to the about page`, `Add about page` and `Initial commit`. `git status` should say `nothing to commit, working tree clean`.

**Clean up**

Keep the repository and the codespace: the next lab continues in them. Your two new commits exist only in the codespace until you push them in a later lab, so do not delete the codespace.

If you take a break before the next lab, stop the codespace so it does not use compute: press **Ctrl+Shift+P** (**Cmd+Shift+P** on a Mac), type `Codespaces: Stop Current Codespace` and press **Enter**. To come back, open `https://github.com/codespaces` and select the `gh900-portfolio` codespace.
