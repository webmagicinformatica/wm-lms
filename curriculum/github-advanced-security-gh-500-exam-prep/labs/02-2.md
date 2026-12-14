# Lab: Add a security policy and count alerts in the Security tab

**Goal**

You add a `SECURITY.md` security policy from the Security tab, then use the Security tab to see what each feature found. At the end you have a small table with the number of open alerts per feature and one example of each.

**Where and cost**

- **Environment:** the GitHub web UI in your browser. An optional `gh` CLI fallback is given near the end.
- **Time:** about 10 minutes.
- **Cost:** free on a public repository.

**Before you start**

Continue in your `ghas-lab` repository from **Lab: Fork the sample repository and turn on GHAS features**. The first **CodeQL** run should have finished, or be close to finishing, in the **Actions** tab.

## Part 1: Add a SECURITY.md security policy from the Security tab

1. Open the **Security** tab of `ghas-lab`.
2. On the **Overview** page, find **Security policy** and select **Start setup**. GitHub opens the file editor with a new `SECURITY.md` file and a template.
3. Replace the template with this text:

   ```markdown
   # Security Policy

   ## Supported versions

   This is a practice repository for a GitHub Advanced Security lab.
   Only the latest commit on `main` is supported.

   ## Reporting a vulnerability

   Please do not open a public issue for a security problem.

   Report it privately instead: open the **Security** tab of this repository
   and select **Report a vulnerability**. You can expect a first reply
   within 5 working days.
   ```

4. Select **Commit changes...**.
5. In the dialog, set **Commit message** to `Add security policy`. Select **Commit directly to the `main` branch**, then select **Commit changes**.
6. Go back to **Security** > **Overview**. **Security policy** now shows as enabled. If you select it, you see the policy you just wrote.

The policy points to **Report a vulnerability**. You turn that private route on in a later lab.

## Part 2: Count the open alerts per feature

Wait until the **CodeQL** run in the **Actions** tab shows a green check. Dependabot and secret scanning alerts usually appear within a few minutes of being enabled.

1. Open the **Security** tab. The left sidebar lists one alert page per feature, usually under **Vulnerability alerts**: **Dependabot**, **Code scanning** and **Secret scanning**.
2. Select **Dependabot**. The filter box shows `is:open` by default. Note the number of open alerts. Open one alert and note:
   - the package name
   - its severity
   - the advisory identifier, which starts with `GHSA-`
   - whether the package is a direct or transitive dependency
3. Select **Code scanning**. The default filter shows open alerts on the default branch. Note the number. Open one alert and note:
   - the rule name
   - the tool, which is **CodeQL**
   - its severity
   - the file and line where it was found
4. Select **Secret scanning**. Note the number of open alerts. Open one alert and note:
   - the secret type
   - the file where it was found
5. Do not close or dismiss any alert. Later labs fix and close them.
6. Write your results in a small table like this one:

   | Feature | Open alerts | One example |
   |---|---|---|
   | Dependabot | | package, severity, GHSA id |
   | Code scanning | | rule, file and line |
   | Secret scanning | | secret type, file |

If **Secret scanning** stays empty, first confirm that both secret scanning toggles from the previous lab are on. Secret scanning only reports patterns it recognises, so a fork or a repository with no matching secrets can show no alerts. If it is still empty, use the import fallback from the previous lab, and repeat this lab on the imported repository.

## CLI fallback (optional)

With `gh` signed in, set your values and count open alerts per feature:

```bash
OWNER=your-username
REPO=ghas-lab

gh api "repos/$OWNER/$REPO/dependabot/alerts?state=open" --paginate --jq '.[].number' | wc -l
gh api "repos/$OWNER/$REPO/code-scanning/alerts?state=open" --paginate --jq '.[].number' | wc -l
gh api "repos/$OWNER/$REPO/secret-scanning/alerts?state=open" --paginate --jq '.[].number' | wc -l
```

Each command prints one number: the count of open alerts for that feature.

You still add `SECURITY.md` through the web editor in Part 1, or you can commit it with Git.

**Check your work**

You are done when the **Security** tab of `ghas-lab` shows all of the following:

- **Dependabot**: at least one open alert.
- **Code scanning**: at least one open CodeQL alert, after a successful **CodeQL** run in the **Actions** tab.
- **Secret scanning**: at least one open alert.
- **Overview**: **Security policy** shows as enabled, and selecting it shows your `SECURITY.md`.

Your table from Part 2 should have a count and one example for each of the three features.

**Clean up**

Nothing to remove. Keep `ghas-lab`, `SECURITY.md` and every alert open: the next lab uses the repository, and later labs fix the alerts.
