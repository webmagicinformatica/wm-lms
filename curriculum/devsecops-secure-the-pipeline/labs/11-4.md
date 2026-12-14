# Lab: Find and record coverage gaps

**Goal**

You look at security coverage across your organization, note what is off, unavailable or only partly covered, and think about what the DAST job does not test. You record the gaps in `THREATS.md` through a pull request, because the ruleset now protects `main`.

**Where and cost**

- **Environment:** GitHub web UI. A Codespace is optional, and only needed for the command-line fallbacks.
- **Time:** about 8 minutes.
- **Cost:** free. Your repository is public, the organization uses the Free plan, and standard GitHub-hosted runners are free for public repositories. No step needs a paid plan.

**Before you start**

Continue in your fork from **Lab: Require the security checks with a ruleset**.

## Find coverage gaps

1. Open your organization's page and click the **Security** tab, then the **Coverage** view. Its exact name can vary by plan. It lists each repository and whether each feature is enabled, such as Dependabot alerts, code scanning and secret scanning.

    If your plan has no organization **Security** tab, open the repository's **Security** tab instead, and compare it with **Settings > Advanced Security**. On some accounts this page is called **Code security**.

2. Note what is off, unavailable or only partly covered. Think also about what the DAST job does not test.
3. Your ruleset now blocks direct commits to `main`, so add your notes through a pull request:
    1. Open `THREATS.md` and click **Edit this file**.
    2. Add the section below, filled in with what you found.
    3. Commit to a new branch, `lab-coverage-notes`, and open a pull request.
    4. Merge it when **ZAP baseline** and the CodeQL results have passed.

    ```markdown
    ## Coverage gaps (DAST and gates lab)

    | Area | What I found | Why it matters | Next action |
    |---|---|---|---|
    | DAST | Baseline scan is passive and unauthenticated | Attacks and logged-in routes are not tested | Plan a full scan against a test instance I own |
    | Code scanning | (tools that report to the Security tab, and any that do not) | | |
    | Secret scanning | (push protection on or off, features not on my plan) | | |
    | Dependabot | (alerts, security updates, version updates) | | |
    | Gates | (checks in `security-gates`, scanners not yet required) | | |
    ```

**Check your work**

You are done when all three are true:

- **ZAP passes after the header fix.** The **ZAP baseline** check is green on the `fix-security-headers` pull request and on the following run on `main`. The earlier run on `main` failed with `FAIL-NEW` header findings.
- **The ruleset blocks the risky pull request.** `security-gates` is **Active**, and the `lab-unsafe-files` pull request shows a new CodeQL alert with merging blocked.
- **Coverage gaps are recorded.** `THREATS.md` on `main` contains the **Coverage gaps** section, merged through a pull request.

**Clean up**

1. Open the `lab-unsafe-files` pull request, click **Close pull request**, then click **Delete branch**. The unsafe file only existed on that branch.
2. If you opened a Codespace for the fallbacks, stop it: go to **github.com/codespaces**, click **...** next to the codespace, and choose **Stop codespace**.
3. Keep the `security-gates` ruleset, the DAST workflow and the rules file. The capstone builds on them.
