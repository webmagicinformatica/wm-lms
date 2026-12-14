# Lab: Turn on Dependabot, secret scanning and push protection

**Goal**

You turn on the supply chain and secret protection features for `gh900-portfolio`: the dependency graph, Dependabot alerts and security updates, secret scanning and push protection. You will know where each setting lives and what each one does.

**Where and cost**

- **Environment:** the GitHub web UI. An optional fallback uses `gh` on your own computer.
- **Time:** about 7 minutes.
- **Cost:** free on a **public** repository. Secret scanning on **private** repositories needs paid security products, so keep `gh900-portfolio` public.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Protect main with a branch ruleset**.

## Turn on the features

1. In `gh900-portfolio`, click **Settings**. Under **Security** in the left sidebar, click **Advanced Security**. On some accounts this page is still called **Code security**.
2. Find each feature below. Click **Enable** where it is off, and leave it if it already shows as enabled.

   | Setting | What it does |
   |---|---|
   | **Dependency graph** | Lists your dependencies. Dependabot needs it. |
   | **Dependabot alerts** | Warns you when a dependency has a known vulnerability. |
   | **Dependabot security updates** | Opens pull requests that upgrade a vulnerable dependency. |
   | **Secret scanning** | Finds secrets, such as tokens, that are already in the repository. |
   | **Push protection** | Blocks a push that contains a supported secret before it lands. |

3. Leave **Dependabot version updates** off. It creates a `dependabot.yml` file for routine upgrades, which you don't need here.

Your repository has no dependency files yet, so you won't see any Dependabot alerts. That is expected. The goal is for the features to be **enabled**.

<details>
<summary>CLI fallback (optional)</summary>

```bash
OWNER=$(gh api user --jq .login)
REPO="repos/$OWNER/gh900-portfolio"

# Dependabot alerts, then Dependabot security updates
gh api --method PUT "$REPO/vulnerability-alerts"
gh api --method PUT "$REPO/automated-security-fixes"

# Secret scanning and push protection
gh api --method PATCH "$REPO" --input - <<'EOF'
{
  "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" }
  }
}
EOF
```

The `PUT` calls print nothing when they succeed. The `PATCH` prints the repository JSON, with both secret scanning settings shown as `"enabled"`.

</details>

**Check your work**

- **Settings** > **Advanced Security** shows **Dependency graph**, **Dependabot alerts**, **Dependabot security updates**, **Secret scanning** and **Push protection** as enabled.
- The repository's **Security** tab lists **Dependabot alerts** and **Secret scanning** as enabled.

**Clean up**

Nothing to delete. Keep these features on: they are free on a public repository, and the next lab adds code scanning and a security policy next to them.
