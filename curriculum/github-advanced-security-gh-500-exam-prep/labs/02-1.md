# Lab: Fork the sample repository and turn on GHAS features

**Goal**

You start with a repository that has no security features turned on. By the end, your own copy of the sample repository has the dependency graph, Dependabot alerts, secret scanning and push protection turned on, and CodeQL code scanning running with default setup.

**Where and cost**

- **Environment:** the GitHub web UI in your browser. An optional `gh` CLI fallback is given near the end.
- **Time:** about 12 minutes. The first CodeQL scan keeps running after you finish.
- **Cost:** free. Every feature in this lab is free on public repositories with a GitHub Free personal account. CodeQL default setup runs on GitHub Actions, and standard GitHub-hosted runners are free for public repositories. You do not need a trial or a licence.

**Before you start**

- You need a GitHub account, and you need to be signed in.
- You need the link to the course sample repository from the course page. In the steps below it appears as `my-org/octo-app`. Replace it with the real link. This repository is a deliberately vulnerable Node.js API and Python service. Do not deploy it anywhere.
- It helps to have watched the lesson on GitHub Advanced Security products. It explains what you are switching on here.
- Later labs use the repository you create here, so keep it when you finish.

> GitHub renames settings pages from time to time. In current accounts, the repository security settings page is called **Advanced Security**. On some accounts it is still called **Code security**. The steps below say "Advanced Security". If your sidebar shows "Code security", use that page instead. The options on it are the same.

## Part 1: Make your own copy of the sample repository

1. Open the course sample repository (`https://github.com/my-org/octo-app`).
2. Near the top right, select **Fork**.
3. On the **Create a new fork** page, fill in these fields:
   - **Owner:** your personal account
   - **Repository name:** `ghas-lab`
   - **Description:** `GHAS practice repository (deliberately vulnerable)`
   - **Copy the `main` branch only:** leave this checked
4. Select **Create fork**. After a few seconds you arrive at `https://github.com/<your-username>/ghas-lab`. A fork of a public repository is always public.
5. Open the **Actions** tab. On a fork, GitHub turns workflows off until you allow them. If you see the banner "Workflows aren't being run on this forked repository", select **I understand my workflows, go ahead and enable them**. CodeQL default setup needs GitHub Actions in Part 3.

**Fallback if your fork does not raise alerts.** Forks sometimes behave differently from normal repositories for security features. If, in the next lab, a feature shows no alerts after the scans are done, make an independent copy instead:

1. Top right, select **+** > **Import repository**.
2. Fill in **Your source repository details**: the URL of `my-org/octo-app`.
3. Fill in **Your new repository details**:
   - **Owner:** your account
   - **Repository name:** `ghas-lab-import`
   - **Visibility:** **Public**
4. Select **Begin import**.
5. Repeat Parts 2 and 3 of this lab on the imported repository.

## Part 2: Turn on the dependency graph, Dependabot alerts, secret scanning and push protection

1. In `ghas-lab`, open **Settings**.
2. In the left sidebar, under **Security**, select **Advanced Security**.
3. Find **Dependency graph**.
   - On public repositories the dependency graph is always on. You may see that it is enabled with no toggle.
   - If you see an **Enable** button, select it.
4. Under **Dependabot**, find **Dependabot alerts** and select **Enable**.
5. Leave the other Dependabot options as they are. **Dependabot security updates**, grouped updates and version updates come later, when we look at Dependabot.
6. Find the secret scanning section. It may be headed **Secret Protection** or **Secret scanning**. Select **Enable**.
   - On a public repository it may already show **Disable**. That means it is already on, so leave it.
7. Under the same section, find **Push protection** and select **Enable** if it is not already on.
8. Stay on this page for the next part.

What you should see: each of these four items now shows a **Disable** button (or "enabled" text), which means the feature is on. GitHub may email you when the first Dependabot alerts arrive. That email comes from your notification settings. We look at those when we cover who sees and acts on alerts.

> Push protection is now on. If you later clone this repository and push a file that contains one of the sample secrets, GitHub will block the push. That is expected, and a later lab shows how to handle it.

## Part 3: Turn on CodeQL default setup and start the first scan

1. On the same **Advanced Security** page, scroll to **Code scanning**.
2. Next to **CodeQL analysis**, select **Set up** > **Default**.
3. In the **CodeQL default configuration** dialog, check these values:
   - **Languages:** GitHub detects the languages in the repository. You should see JavaScript/TypeScript and Python.
   - **Query suites:** leave **Default**.
   - **Runner type:** leave **Standard GitHub runner**.
4. Select **Enable CodeQL**.
5. Open the **Actions** tab. A workflow run named **CodeQL** starts. You will not find a workflow file for it in `.github/workflows/`, because default setup does not add one. When we look at advanced setup, you will switch to a workflow file you can edit.
6. Let the run finish. It usually takes several minutes. You read its results in the next lab.

If no run starts, go back to Part 1, step 5, and confirm that workflows are enabled. Then check **Settings** > **Actions** > **General**. **Actions permissions** must allow actions. The default, **Allow all actions and reusable workflows**, is fine.

## CLI fallback (optional)

If you prefer the terminal, the GitHub CLI (`gh`) can do these steps. You need `gh` installed and signed in with `gh auth login`. Set your own values first:

```bash
OWNER=your-username        # your GitHub username
REPO=ghas-lab
```

**Fork the sample repository:**

```bash
gh repo fork my-org/octo-app --clone=false --fork-name "$REPO"
```

**Turn on Dependabot alerts, secret scanning, push protection and CodeQL default setup:**

```bash
# Dependabot alerts
gh api -X PUT "repos/$OWNER/$REPO/vulnerability-alerts"

# Secret scanning and push protection
gh api -X PATCH "repos/$OWNER/$REPO" \
  -f 'security_and_analysis[secret_scanning][status]=enabled' \
  -f 'security_and_analysis[secret_scanning_push_protection][status]=enabled'

# CodeQL default setup
gh api -X PATCH "repos/$OWNER/$REPO/code-scanning/default-setup" -f state=configured
```

What to expect from each command:

- The Dependabot command prints nothing when it succeeds.
- The repository `PATCH` prints the repository as JSON. Its `security_and_analysis` section shows `"enabled"` for both features.
- The default setup call returns a small JSON object with a `run_id` and a `run_url` for the first scan.

**Check your work**

You are done when all of the following are true:

- **Settings** > **Advanced Security** shows the dependency graph, Dependabot alerts, secret scanning and push protection as on.
- **Code scanning** shows CodeQL default setup as enabled.
- The **Actions** tab shows a **CodeQL** run, either running or finished with a green check.

**Clean up**

Nothing to remove. Keep the `ghas-lab` repository, its security settings and the running CodeQL scan: the next lab reads the alerts they produce.
