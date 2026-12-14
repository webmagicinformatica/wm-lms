# Lab: Read an advisory and group weekly version updates

**Goal**

You read one real advisory the way you would when deciding what to fix first: severity, CVSS, EPSS, the patched version and whether it is known to be exploited. Then you schedule weekly npm version updates grouped into one pull request.

**Where and cost**

- **Environment:** GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** Free. Dependabot, the dependency graph and dependency review are free on public repositories.

**Before you start**

Continue in your public fork of the sample app from **Lab: Block a vulnerable dependency with dependency review**. The `main-gates` ruleset is active, so changes to `main` go through a pull request.

## Read an advisory

1. Click the **Security** tab of your fork.
2. In the left sidebar, under **Vulnerability alerts**, click **Dependabot**.
3. You should see a list of open alerts for the sample app's npm packages. If the list is empty, wait a few minutes and refresh.
4. Click any alert with **High** or **Critical** severity.
5. On the alert page, find and write down these values:
   - **Package** and the version you use now.
   - **Severity** and the **CVSS** base score. The score measures how bad the flaw is in theory.
   - **EPSS** score. This is the estimated probability that the flaw will be exploited.
   - **Patched version**, the first version that fixes the flaw.
   - The **GHSA ID** and, if there is one, the **CVE ID**.
6. If the alert page does not show an EPSS value, click the GHSA ID link to open the advisory in the GitHub Advisory Database, and look there.
7. Optional: search for the CVE ID in the CISA Known Exploited Vulnerabilities (KEV) catalog. If it is listed, the flaw is being used in real attacks, and you should fix it first.

Keep your notes. A single CVSS score does not tell you how urgent a fix is. You need severity, exploitability and exposure together.

## Schedule grouped weekly version updates

The ruleset now protects `main`, so you add this file through a pull request.

1. On the **Code** tab, click **Add file > Create new file**.
2. Name: `.github/dependabot.yml`
3. Paste:

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    groups:
      npm-weekly:
        patterns:
          - "*"
```

4. Change `directory` if your `package.json` is in a subfolder.
5. Click **Commit changes...**, choose **Create a new branch for this commit and start a pull request**, and name the branch `add-dependabot-config`. Click **Propose changes**, then **Create pull request**. Check that the base is your fork's `main`.
6. Wait for the dependency review check. It passes, because the pull request changes no dependencies. Click **Merge pull request**, then **Confirm merge**.
7. Go to **Insights > Dependency graph** and open the **Dependabot** tab. You should see an npm entry for your manifest. Click **Check for updates** if you want a run now instead of waiting for the weekly schedule. If the tab shows that updates are not running on this fork, check the current documentation on Dependabot for forked repositories.

The `groups` block with the pattern `"*"` puts all npm version updates into one pull request per run instead of one pull request per package. It applies to version updates only. Security updates keep their own pull requests unless you set `applies-to: security-updates` in a separate group.

**Check your work**

You are done when all of these are true:

- [ ] **You noted one advisory's details:** package and version, severity and CVSS, EPSS, patched version, and GHSA and CVE IDs.
- [ ] **One security update is merged.** In **Pull requests**, filter with `is:pr is:merged author:app/dependabot`. At least one pull request is listed.
- [ ] **`dependabot.yml` is on `main`.** On the **Code** tab, with `main` selected, `.github/dependabot.yml` exists with the weekly npm schedule and the group.

**Clean up**

1. Check that the `Add lodash 4.17.15` pull request from the previous lab is closed and its branch deleted.
2. Keep the dependency review workflow, the `main-gates` ruleset and `dependabot.yml`. They are part of the hardened pipeline you build through the rest of the course.
