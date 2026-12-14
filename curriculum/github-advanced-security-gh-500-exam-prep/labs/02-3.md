# Lab: Turn on private vulnerability reporting and draft an advisory

**Goal**

You turn on private vulnerability reporting, the private route your `SECURITY.md` points to. Then you draft a repository security advisory and leave it unpublished, so you see every field a maintainer fills in without telling the world about a fake problem.

**Where and cost**

- **Environment:** the GitHub web UI in your browser. An optional `gh` CLI fallback is given near the end.
- **Time:** about 10 minutes.
- **Cost:** free on a public repository.

**Before you start**

Continue in your `ghas-lab` repository from **Lab: Add a security policy and count alerts in the Security tab**.

## Part 1: Turn on private vulnerability reporting

1. Open **Settings** > **Advanced Security**. Some accounts still call this page **Code security**.
2. Find **Private vulnerability reporting** and select **Enable**.
3. Open the **Security** tab. On the **Overview** page, private vulnerability reporting now shows as enabled. Visitors to the repository can now see a **Report a vulnerability** button. This is the private route your `SECURITY.md` points to.

## Part 2: Draft an advisory without publishing it

1. Before you start the draft, open the Node.js API's `package.json` in the repository. Note the value of its `name` field. You need it in step 5.
2. In the **Security** tab, select **Advisories** in the left sidebar.
3. Select **New draft security advisory**.
4. Fill in the first fields:
   - **Title:** `Lab draft: SQL injection in the Node.js API`
   - **CVE identifier:** select **Request CVE ID later**
   - **Description:** `Practice advisory created during a lab. This is not a real report and will not be published.`
5. Fill in **Affected products**:
   - **Ecosystem:** `npm`
   - **Package name:** the `name` value from `package.json`
   - **Affected versions:** `<= 1.0.0`
   - **Patched versions:** `1.0.1`
6. Fill in the remaining fields:
   - **Severity:** choose **Medium**. Some views show this level as **Moderate**.
   - **Weaknesses:** type `CWE-89` and select **Improper Neutralization of Special Elements used in an SQL Command ('SQL Injection')**.
7. Select **Create draft security advisory**.
8. On the draft's page, read the options, but do **not** select **Publish advisory** or **Request CVE**. Also do not start a temporary private fork. The lesson on security advisories explains what each of these does.
9. Go back to **Security** > **Advisories**. Your advisory is listed under **Draft**. Drafts are private. Only people with admin rights on the repository, and anyone you add as a collaborator on the advisory, can see them.

## CLI fallback (optional)

With `gh` signed in, set your values first:

```bash
OWNER=your-username
REPO=ghas-lab
PKG=package-name-from-package-json
```

**Turn on private vulnerability reporting.** The command prints nothing when it succeeds:

```bash
gh api -X PUT "repos/$OWNER/$REPO/private-vulnerability-reporting"
```

**Create the draft advisory:**

```bash
gh api -X POST "repos/$OWNER/$REPO/security-advisories" --input - <<EOF
{
  "summary": "Lab draft: SQL injection in the Node.js API",
  "description": "Practice advisory created during a lab. This is not a real report and will not be published.",
  "severity": "medium",
  "cwe_ids": ["CWE-89"],
  "vulnerabilities": [
    {
      "package": { "ecosystem": "npm", "name": "$PKG" },
      "vulnerable_version_range": "<= 1.0.0",
      "patched_versions": "1.0.1"
    }
  ]
}
EOF
```

The response is the advisory as JSON. It has `"state": "draft"` and a `ghsa_id`. Note the `ghsa_id`, because you need it for clean-up.

**Check your work**

You are done when both of these are true:

- **Security** > **Overview** shows private vulnerability reporting as enabled.
- **Security** > **Advisories** lists your advisory under **Draft**, and it is not published.

**Clean up**

1. Remove the draft advisory:
   1. Open **Security** > **Advisories** and select your draft.
   2. If the page offers an option to delete the draft, use it.
   3. If it only offers **Close security advisory**, select that. GitHub lets you close a draft instead of deleting it. A closed draft stays private and is not published.
   4. With the CLI, you can close it with this command:

      ```bash
      gh api -X PATCH "repos/$OWNER/$REPO/security-advisories/GHSA-xxxx-xxxx-xxxx" -f state=closed
      ```

      Replace `GHSA-xxxx-xxxx-xxxx` with the `ghsa_id` you noted.
2. Keep the `ghas-lab` repository, its security settings and its alerts. Later labs fix the alerts, add a custom secret pattern, configure Dependabot and switch CodeQL to advanced setup in this same repository.
3. If you made an extra copy with the import fallback, decide which copy you will keep for later labs. You can delete the other one in **Settings** > **General** > **Danger Zone** > **Delete this repository**.
