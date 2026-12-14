# Lab: Enable CodeQL and publish a security policy

**Goal**

You finish locking down `gh900-portfolio`. You enable code scanning with CodeQL default setup, turn on private vulnerability reporting, and add a `SECURITY.md` policy through a pull request, because the ruleset no longer lets you commit straight to `main`. Then you check the whole result on the **Security** tab.

**Where and cost**

- **Environment:** the GitHub web UI. An optional fallback uses `gh` on your own computer.
- **Time:** about 12 minutes.
- **Cost:** free on a **public** repository. Default setup runs on GitHub Actions, and Actions minutes are free on public repositories. Code scanning on **private** repositories needs paid security products.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Turn on Dependabot, secret scanning and push protection**. The repository has `hello.py` and the active `protect-main` ruleset from **Lab: Protect main with a branch ruleset**.

## Enable CodeQL default setup

1. Go to **Settings** > **Advanced Security** and scroll to **Code scanning**.
2. Next to **CodeQL analysis**, click **Set up** > **Default**.
3. Review the dialog: the languages it found, which should include **Python** (and **GitHub Actions** if you have a workflow file), a query suite, and when scans run.
4. Click **Enable CodeQL**.
5. Open the **Actions** tab. A **CodeQL** run is in progress. It usually finishes within a few minutes.

## Turn on private vulnerability reporting and add SECURITY.md

6. On **Settings** > **Advanced Security**, find **Private vulnerability reporting** and click **Enable**.
7. Click the **Security** tab. Next to **Security policy**, click **Start setup**. GitHub opens the editor with `SECURITY.md`. If you don't see this, use **Code** > **Add file** > **Create new file** named `SECURITY.md`.
8. Replace the content with:

```markdown
# Security policy

## Supported versions

Only the latest version on the `main` branch receives security fixes.

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Use **Report a vulnerability** on the **Security** tab of this repository
to send a private report. We aim to reply within a few working days.
```

9. Click **Commit changes...**. The ruleset is active, so you cannot commit straight to `main`; GitHub offers a new branch instead. **Branch name:** `add-security-policy`, **Commit message:** `Add security policy`. Click **Propose changes**.
10. Click **Create pull request**, then **Merge pull request** > **Confirm merge**. With 0 required approvals, you can merge it yourself. Click **Delete branch**.
11. Open the **Security** tab again. **Security policy** shows as enabled, and visitors see a **Report a vulnerability** button.

<details>
<summary>CLI fallback (optional)</summary>

```bash
OWNER=$(gh api user --jq .login)
REPO="repos/$OWNER/gh900-portfolio"
gh api --method PATCH "$REPO/code-scanning/default-setup" -f state=configured
gh api --method PUT "$REPO/private-vulnerability-reporting"
```

The default setup call prints a small JSON object with a `run_id` and a `run_url` for the first CodeQL scan. The `PUT` prints nothing on success. Add `SECURITY.md` through a pull request as in steps 7 to 10.

</details>

**Check your work**

Open `gh900-portfolio` > **Security**:

- The overview lists **Dependabot alerts** as enabled.
- **Code scanning** shows **CodeQL** as a configured tool with a completed scan. If the first scan is still running, wait a few minutes and refresh.
- **Secret scanning**, **Security policy** and **Private vulnerability reporting** show as enabled.

Also, a direct edit to `main` in the web editor still offers only a new branch and pull request, and `protect-main` is **Active**.

**Clean up**

- **Keep the ruleset** `protect-main`. From now on, you change `main` through pull requests.
- **Keep the security features** on. They are free on a public repository. CodeQL default setup keeps scanning on new pushes and pull requests, and on a regular schedule.
- If you did not delete the test organization from **Lab: Check 2FA and set up a small organization**, delete it now if you no longer need it: organization **Settings** > **General** > **Danger zone** > **Delete this organization**, type its name and confirm. That also deletes `security-lab-test` and the `docs-triage` team.
