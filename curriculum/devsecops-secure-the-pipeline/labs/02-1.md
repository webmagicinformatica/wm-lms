# Lab: Block a fake key with a gitleaks pre-commit hook

**Goal**

You will stop a secret on your own machine before it is ever committed. A **pre-commit hook** running gitleaks blocks a fake key in a Codespace. Then you add a gitleaks job to CI, as a backstop for anyone who skips the local hook, and watch it run green on a pull request.

**Where and cost**

- **Environment:** a GitHub Codespace on your fork of the course sample app, plus the GitHub web UI.
- **Time:** about 14 minutes.
- **Cost:** nothing on a free personal account.
  - GitHub Actions on standard GitHub-hosted runners is free for public repositories.
  - The Codespace uses your free monthly Codespaces allowance. To check how much is left, open **Settings > Billing and licensing** and look at the current usage page.

**Before you start**

- You need your public fork of the course sample app from the security baseline labs. It must be in your **personal account**, not an organization, because the gitleaks GitHub Action needs a license key for organization accounts.
- Sign in to GitHub in your browser.
- Never use a real cloud key in this lab. The only key you use is the fake one below.

## Open your fork in a Codespace and install the hooks

1. On GitHub, open your fork (`https://github.com/<your-username>/<repo-name>`).
2. Click **Code**, open the **Codespaces** tab, and click **Create codespace on main**. Wait for the editor and terminal to load.
3. In the terminal, install the pre-commit framework:

   ```bash
   pip install pre-commit
   pre-commit --version
   ```

   You should see `pre-commit` followed by a version number. If `pip` is not found, run `pipx install pre-commit` instead.

4. Open `.pre-commit-config.yaml` at the root of the repository. The sample app provides it, and it should contain a gitleaks hook like this:

   ```yaml
   repos:
     - repo: https://github.com/gitleaks/gitleaks
       rev: v8.18.4
       hooks:
         - id: gitleaks
   ```

   - If the file exists, leave it as it is. The provided file pins the version used for recording.
   - If the file is missing, create it with the block above. Then run `pre-commit autoupdate`, which changes `rev:` to the current gitleaks release tag, and keep that pinned value.

5. Install the hook into your local clone:

   ```bash
   pre-commit install
   ```

   Expected output: `pre-commit installed at .git/hooks/pre-commit`.

6. If you created or changed `.pre-commit-config.yaml` in step 4, commit it now:

   ```bash
   git add .pre-commit-config.yaml
   git commit -m "Pin gitleaks pre-commit hook"
   ```

   The first commit after installing takes a minute or two. pre-commit prints `[INFO] Initializing environment for https://github.com/gitleaks/gitleaks` while it builds the hook. Then you see a line starting `Detect hardcoded secrets` ending in `Passed`.

## Watch the hook block a fake key

1. Create a file that contains the lab's fake AWS-style access key:

   ```bash
   printf 'aws_access_key_id = %s%s\n' 'AKIA' 'Q4LBTXMW2ZR7NDKE' > fake-credentials.txt
   cat fake-credentials.txt
   ```

   The key is written in two halves so that this page doesn't trip secret scanners itself. The file contains the joined key on one line. This key is not real and gives no access to anything.

2. Try to commit it:

   ```bash
   git add fake-credentials.txt
   git commit -m "Add credentials file"
   ```

3. Read the output:
   - The `Detect hardcoded secrets` line ends in **Failed**, with `- hook id: gitleaks` and `- exit code: 1`.
   - Below that, gitleaks shows a finding with `RuleID: aws-access-token`, `File: fake-credentials.txt` and `Line: 1`. The secret itself is shown as `REDACTED`.
   - It ends with a warning that leaks were found.

4. Confirm that no commit was created:

   ```bash
   git log --oneline -1
   ```

   The latest commit is still the one from before, not "Add credentials file".

5. Remove the fake file so it can never be committed later:

   ```bash
   git restore --staged fake-credentials.txt
   rm fake-credentials.txt
   git status
   ```

   `git status` should not list `fake-credentials.txt`.

## Add gitleaks to CI and run it on a pull request

1. If you haven't enabled Actions on your fork yet, open the **Actions** tab. If you see a banner about workflows not running on forks, click **I understand my workflows, go ahead and enable them**.
2. In the Codespace, create a branch:

   ```bash
   git switch -c add-gitleaks-ci
   mkdir -p .github/workflows
   ```

3. Create `.github/workflows/gitleaks.yml` with this content:

   ```yaml
   name: gitleaks

   on:
     pull_request:
     push:
       branches: [main]
     workflow_dispatch:

   permissions: {}

   jobs:
     gitleaks:
       name: gitleaks
       runs-on: ubuntu-latest
       permissions:
         contents: read
         pull-requests: read
       steps:
         - name: Check out the full history
           uses: actions/checkout@v5
           with:
             fetch-depth: 0
             persist-credentials: false

         - name: Scan for secrets
           uses: gitleaks/gitleaks-action@v2
           env:
             GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
             GITLEAKS_ENABLE_COMMENTS: false
   ```

   What the main settings do:
   - `fetch-depth: 0` fetches the full history, so gitleaks can scan every commit in the pull request.
   - The job gets only read permissions.
   - Comments are turned off, so the job doesn't need write access to pull requests. Any findings appear in the job summary and logs instead.
   - When you work on hardening the workflow files, you will replace `@v2` and `@v5` with full commit SHAs.

4. Commit and push the branch:

   ```bash
   git add .github/workflows/gitleaks.yml
   git commit -m "Run gitleaks on every pull request"
   git push -u origin add-gitleaks-ci
   ```

5. On GitHub, open **Pull requests > New pull request**. Set **base repository** to your fork (`<your-username>/<repo-name>`), not the original course repository. Then set **base:** `main` and **compare:** `add-gitleaks-ci`, and click **Create pull request**.

   CLI fallback from the Codespace:

   ```bash
   gh pr create --repo "$GITHUB_REPOSITORY" --base main --head add-gitleaks-ci \
     --title "Run gitleaks on every pull request" \
     --body "CI backstop for the local gitleaks hook."
   ```

6. Wait for the **gitleaks** check on the pull request to turn green. Open its details to see the job summary, which reports that no leaks were detected.

**Check your work**

You are done when all of these are true:

- You saw the `Detect hardcoded secrets ... Failed` output with an `aws-access-token` finding, and no commit was created.
- `git status` does not list `fake-credentials.txt`.
- The pull request from `add-gitleaks-ci` shows a green **gitleaks** check.

**Clean up**

1. Merge the pull request if you want the gitleaks job to stay in your pipeline for later labs, or leave it open. It costs nothing either way.
2. Keep the Codespace and the installed hook: the next lab uses them. If you take a break, stop the Codespace: go to `https://github.com/codespaces`, open the **...** menu next to your Codespace, and choose **Stop codespace**.
