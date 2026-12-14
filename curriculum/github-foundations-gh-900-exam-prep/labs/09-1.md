# Lab: Check 2FA and set up a small organization

**Goal**

You confirm that two-factor authentication (2FA) protects your account and that your recovery codes are stored safely. Then you create a free test organization, set its base permission to Read, and give a team the Triage role on a test repository.

**Where and cost**

- **Environment:** the GitHub web UI. An optional fallback uses the GitHub CLI (`gh`) on your own computer.
- **Time:** about 15 minutes.
- **Cost:** free. When you create the organization, choose the **Free** plan, not a trial or a paid plan.

**Before you start**

- You need a free GitHub account with a verified email address.
- You need an authenticator app (any TOTP app) or another 2FA method you can use.
- GitHub renames settings pages from time to time. If a label differs slightly, look for the closest match and check the GitHub documentation.

## Check two-factor authentication and recovery codes

1. Click your profile picture > **Settings** > **Password and authentication** (under **Access**).
2. In **Two-factor authentication**:
   - **If 2FA is enabled**, you see your methods, for example **Authenticator app**, **Security keys** or **GitHub Mobile**. Go to step 4.
   - **If not**, click **Enable two-factor authentication**, scan the QR code with your authenticator app (or use the text code under it), enter the 6-digit code and click **Continue**.
3. When GitHub shows your recovery codes, click **Download**, store them (see step 5), confirm and click **Done**.
4. Under **Recovery options**, click **View** next to **Recovery codes**. GitHub may ask for your password or 2FA code first. This extra check is called sudo mode.
5. Store the codes in a password manager or a printed copy kept somewhere secure. **Never** put them in a repository, a gist, an issue or a chat. Each code works once, to sign in if you lose your 2FA device.
6. Optional: add a second method, such as a passkey, a security key or GitHub Mobile, so you are never locked out.

## Create a free organization

> **Cost check:** GitHub may offer a paid plan or a trial here. Select the **Free** plan only.

7. Profile picture > **Settings** > **Organizations** > **New organization**. Under **Free**, click **Create a free organization**.
8. **Organization name:** `gh900-lab-` plus your username, for example `gh900-lab-octo-app`. **Contact email:** your own. **This organization belongs to:** **My personal account**. Accept the terms, complete any verification and click **Next**. Skip adding members (**Complete setup**).
9. In the organization, click **Settings** > **Member privileges** (under **Access**). Under **Base permissions**, select **Read**. It is usually the default; if you change it, confirm. Every member can now read, clone and open issues on every repository in the organization.

## Add a repository and a Triage team

10. On the organization page, click **Repositories** > **New repository**. **Owner:** your organization, **Repository name:** `security-lab-test`, **Public**, **Add README** on. Click **Create repository**.
11. Click the organization's **Teams** tab > **New team**. **Team name:** `docs-triage`, **Description:** `Can manage issues and pull requests, not code`, **Team visibility:** **Visible**. Click **Create team**.
12. Open `security-lab-test` > **Settings** > **Collaborators and teams**. Click **Add teams**, select `docs-triage`, choose **Triage** from **Read**, **Triage**, **Write**, **Maintain** and **Admin**, and add it.

Triage lets members label, assign, close and reopen issues and pull requests. It does not let them push code.

**Optional: require 2FA for members.** In the organization, **Settings** > **Authentication security**, turn on **Require two-factor authentication for everyone in the organization** and save. It is safe here because you are the only member. In a real organization, members without 2FA are removed, so warn them first.

<details>
<summary>CLI fallback (optional)</summary>

Use a computer with `gh` signed in, not a codespace: a codespace's built-in token cannot manage organizations. Create the organization in the web UI first, then:

```bash
gh auth refresh -h github.com -s admin:org
ORG=gh900-lab-octo-app   # replace with your organization name
gh api --method PATCH "orgs/$ORG" -f default_repository_permission=read
gh repo create "$ORG/security-lab-test" --public --add-readme
gh api --method POST "orgs/$ORG/teams" -f name=docs-triage -f privacy=closed
gh api --method PUT "orgs/$ORG/teams/docs-triage/repos/$ORG/security-lab-test" -f permission=triage
```

The first call prints JSON with `"default_repository_permission": "read"`, `gh repo create` prints the URL, the team call prints the team, and the last call prints nothing. `privacy=closed` is the API name for a **Visible** team.

</details>

**Check your work**

- **Settings** > **Password and authentication** shows 2FA enabled, and your recovery codes are stored safely.
- In your test organization, the base permission is **Read**, and `docs-triage` has **Triage** on `security-lab-test`.

**Clean up**

The next labs in this section work on `gh900-portfolio`, not the organization. Delete the test organization if you no longer need it: organization **Settings** > **General** > **Danger zone** > **Delete this organization**, type its name and confirm. This also deletes `security-lab-test` and `docs-triage`. Keep 2FA on.
