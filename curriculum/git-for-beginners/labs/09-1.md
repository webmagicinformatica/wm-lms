# Lab: Add a site check workflow and watch it run

**Goal**

You will add a GitHub Actions workflow that checks the HTML and the links of `my-site` on every push and pull request to `main`, watch its first run go green on a pull request, and merge it.

**Where and cost**

- **Where:** GitHub web UI. A Codespace fallback is given at the end.
- **Time:** about 12 minutes.
- **Cost:** free on a free GitHub account. Standard GitHub-hosted runners are free for public repositories. For a private repository, runs use your account's free monthly Actions minutes. This lab uses only a few minutes, but check the current GitHub Actions pricing page if your repository is private.

**Before you start**

- You have the `my-site` repository with a few pages such as `index.html` and `about.html`.
- `main` is protected by the ruleset from the lab where you locked down `main`: a pull request with one approval and code owner review, and linear history. You are on the bypass list **for pull requests only**. If you skipped that lab, the last lab of this section shows how to create a ruleset.
- You cannot approve your own pull request. Wherever this section merges, you use your pull request bypass for the **review** requirement only. A classmate or a second account can approve instead.

## Create the workflow from the Actions tab

The ruleset blocks direct commits to `main`, so the workflow arrives through a pull request, like any other change.

1. Open `https://github.com/<your-username>/my-site` and select the **Actions** tab.
2. If no workflows exist yet, click the **set up a workflow yourself** link near the top of the page. If the repository already has workflows, click **New workflow** first, then **set up a workflow yourself**.
3. The editor opens a new file in `my-site/.github/workflows/` named `main.yml`. Click the file name box and change it to `site-check.yml`.
4. Delete any text in the editor and paste the course's workflow:

   ```yaml
   name: Site check

   on:
     push:
       branches: [main]
     pull_request:
       branches: [main]

   permissions:
     contents: read

   jobs:
     site-check:
       runs-on: ubuntu-latest
       steps:
         - name: Check out the code
           uses: actions/checkout@v5

         - name: Set up Node.js
           uses: actions/setup-node@v5
           with:
             node-version: lts/*

         - name: Check HTML
           run: npx --yes htmlhint "**/*.html"

         - name: Check links
           run: npx --yes linkinator . --recurse --skip "^(?!http://localhost)"
   ```

   | Part | What it does |
   |---|---|
   | `on: push` and `pull_request` with `branches: [main]` | Runs on every push to `main` and on every pull request that targets `main` |
   | `permissions: contents: read` | Gives the workflow's token read-only access, which is all a check needs |
   | `site-check` | The job ID. With no `name:` set, this is also the **check name** you will require later |
   | `htmlhint` | Lints every `.html` file with its default rules, for example matching tag pairs, unique IDs and a page title |
   | `linkinator . --recurse` | Serves the folder on a local web server, starts at `index.html` and follows every link between your pages |
   | `--skip "^(?!http://localhost)"` | Skips external links, so a slow outside website cannot fail your check |

   `npx --yes` downloads the latest release of each tool. That is fine for a lab. In a real project, you would pin versions in a `package.json`.
5. Click **Commit changes...**. Enter the message `ci: add site check workflow`, select **Create a new branch for this commit and start a pull request**, and set **Branch name** to `add-site-check`.
6. Click **Propose changes**, then **Create pull request**.

## Watch the first run go green

1. On the pull request page, scroll to the checks area above the merge box. You will see a check named like **Site check / site-check (pull_request)** with a yellow dot while it runs.
2. Click **Details** next to it. Expand **Check HTML** and **Check links** and read what each step printed.
3. Wait for a green tick on every step. The HTML step ends without errors. The link step reports how many links it scanned and finds no broken ones.
4. **If a step is red:** read the first error line in that step's log. A common cause is a page with no `<!DOCTYPE html>` first line or no `<title>`. Switch to the `add-site-check` branch with the branch menu on the **Code** tab, fix the page with the pencil icon and commit to the same branch. The check runs again automatically.
5. When the check is green, merge: in the merge box, select **Squash and merge** from the arrow next to the merge button (your ruleset requires linear history), tick the bypass checkbox (the missing approval is the only unmet rule), then click **Squash and merge** and **Confirm squash and merge**.
6. Open the **Actions** tab. A new **Site check** run has started for the push to `main`. Wait for it to turn green. That is your first run on `main`.

**CLI fallback.** In a Codespace on `my-site`:

```bash
git switch main
git pull
git switch -c add-site-check
mkdir -p .github/workflows
code .github/workflows/site-check.yml
```

Paste the YAML from step 4, save, then run:

```bash
git add .github/workflows/site-check.yml
git commit -m "ci: add site check workflow"
git push -u origin add-site-check
gh pr create --fill
gh pr checks --watch
```

`gh pr checks --watch` refreshes the check list until all checks finish, and ends by showing **site-check** as passing or failing. Merge from the web UI as in step 5, and stop the Codespace afterwards.

**Check your work**

You are done when `.github/workflows/site-check.yml` is on `main` and the **Actions** tab shows a green **Site check** run for the push to `main`.

**Clean up**

Nothing to remove. Keep the workflow: the next labs build on it. If you used the Codespace fallback, stop it at **github.com/codespaces**.
