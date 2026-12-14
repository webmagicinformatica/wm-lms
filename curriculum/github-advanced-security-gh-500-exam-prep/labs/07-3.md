# Lab: Protect workflow files with CODEOWNERS and Dependabot

**Goal**

You protect the files that run your security scans. You add a CODEOWNERS rule so changes to `.github/workflows/` request your review, and you make sure Dependabot keeps the actions in those workflows up to date.

**Where and cost**

- **Environment:** the GitHub web UI. An optional fallback uses your Codespace terminal.
- **Time:** about 10 minutes.
- **Cost:** nothing. CODEOWNERS and Dependabot version updates are free. Stop the Codespace at the end so it stops using your free allowance.

**Before you start**

Continue from **Lab: Dismiss an alert by API and check organization coverage**. Make these changes in your original lab repository in your personal account, not in the organization's fork. Replace `your-username` with your GitHub username.

## Add CODEOWNERS for the workflow files

1. Go to the **Code** tab and select **Add file > Create new file**.
2. In the name field, type `.github/CODEOWNERS`. Typing `/` creates the folder.
3. Paste this, with your own username:
   ```
   # Changes to workflow files need a review from the repository owner
   /.github/workflows/ @your-username
   ```
4. Select **Commit changes**, choose **Commit directly to the `main` branch**, then select **Commit changes** again.
5. Open `.github/CODEOWNERS` again.
   - If GitHub cannot match the owner, it marks the line as an error.
   - No error means the rule is valid.
   - CODEOWNERS on its own only requests reviews. A ruleset with **Require review from Code Owners** is what makes the review required. You do not need to add one in this lab.

**CLI fallback for steps 1 to 4.** Run this in your Codespace terminal:

```bash
git pull
mkdir -p .github
printf '%s\n' '/.github/workflows/ @your-username' > .github/CODEOWNERS
git add .github/CODEOWNERS
git commit -m "Add CODEOWNERS for workflow files"
git push
```

`git push` should report that `main` was updated on GitHub.

## Make Dependabot update your actions

6. Open `.github/dependabot.yml`.
   - If it already has an entry with `package-ecosystem: "github-actions"`, go to step 8. You added one in the Dependabot labs.
   - Otherwise select the pencil icon (**Edit this file**).
7. Add the `github-actions` entry, keeping your existing npm entry and its `directory`. A complete file looks like this:
   ```yaml
   version: 2
   updates:
     - package-ecosystem: "npm"
       directory: "/"
       schedule:
         interval: "weekly"
       groups:
         minor-and-patch:
           update-types:
             - "minor"
             - "patch"
     - package-ecosystem: "github-actions"
       directory: "/"
       schedule:
         interval: "weekly"
   ```
   - For `github-actions`, `directory: "/"` is correct. Dependabot looks in `.github/workflows` itself.
   - Commit directly to `main`.
8. Go to **Insights > Dependency graph** and open the **Dependabot** tab.
   - You should see a row for GitHub Actions next to your npm manifest.
   - It shows when the files were last checked for updates.

**Check your work**

You are done when `.github/CODEOWNERS` covers `/.github/workflows/` with no error shown, and **Insights > Dependency graph > Dependabot** lists a GitHub Actions entry from `dependabot.yml`.

Across this section's labs you should also have `~/open-alerts.csv` in your Codespace, one alert dismissed through the API with its reason and comment, and security overview coverage for your organization's fork.

**Clean up**

1. In the Codespace terminal, remove your stored `gh` login from the Codespace:
   ```bash
   gh auth logout --hostname github.com
   ```
2. Stop the Codespace in one of these ways:
   - Open `https://github.com/codespaces`, select **...** next to your codespace, then **Stop codespace**.
   - In the Codespace, open the Command Palette (Ctrl+Shift+P or Cmd+Shift+P) and run **Codespaces: Stop Current Codespace**.
   - From any terminal where `gh` is signed in, run `gh codespace stop`.
3. Keep the organization and its forked repository. You need them for the next lab.
4. Optional: if you want the alert you dismissed in the previous lab to count as open again, reopen it. In the UI, open the alert and select **Reopen alert**. Or, before you log out in step 1, use the API (set `REPO` and `ALERT` again first if this is a new terminal):
   ```bash
   gh api --method PATCH "repos/$REPO/code-scanning/alerts/$ALERT" -f state=open
   ```
