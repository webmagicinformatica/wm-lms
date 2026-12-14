# Lab: Turn on 2FA and create a read-only token

**Goal**

You protect your GitHub account with two-factor authentication (2FA) and save your recovery codes. Then you create a fine-grained personal access token with the smallest useful access: one repository, read-only, seven days. You test it if you like, and delete it at the end.

**Where and cost**

- Environment: the GitHub web UI in your browser. The optional token test uses a terminal, for example a codespace.
- Time: about 12 minutes.
- Cost: nothing. Everything works on a free personal GitHub account and a free authenticator app. A codespace for the optional test uses part of your free monthly Codespaces usage.

**Before you start**

- Sign in at github.com with your personal account.
- You need the public `gh900-portfolio` repository from the Git fundamentals labs. If you don't have it, create it: **+** > **New repository**, name `gh900-portfolio`, **Public**, turn on the README option, **Create repository**.
- Have an authenticator app on your phone that supports time-based one-time codes (TOTP). You only need it if 2FA is not already on.
- Have a safe place for recovery codes, such as a password manager or a printed sheet kept at home.

Replace `YOUR-USERNAME` with your GitHub username wherever you see it.

## Confirm or turn on two-factor authentication

GitHub requires 2FA for many accounts that contribute code, so yours may already be on.

1. Click your profile picture at the top right, then **Settings**.
2. In the left sidebar, under **Access**, click **Password and authentication**.
3. Find the **Two-factor authentication** section.
   - If 2FA shows **Enabled**, read the list of configured methods (authenticator app, passkey or security key, GitHub Mobile, SMS). Under **Recovery options**, click **View** next to recovery codes. If you have never saved them, click **Download** and store the file safely. Then go to step 9.
   - If 2FA is not enabled, continue with step 4.
4. Click **Enable two-factor authentication**. GitHub may ask for your password or another check first.
5. In your authenticator app, add a new account and scan the QR code. If you can't scan it, use the **setup key** link and type the key in.
6. Type the six-digit code from the app into the verification field and continue.
7. GitHub shows your recovery codes. Click **Download** and store the file in your password manager or print it. Confirm that you have saved them, for example with **I have saved my recovery codes**.
8. Finish the wizard. **Password and authentication** now shows **Enabled**.

> **Warning:** If you lose both your authenticator device and your recovery codes, you may not be able to get back into your account. Keep the recovery codes somewhere other than the phone that runs the authenticator app.

## Create a fine-grained personal access token

9. In **Settings**, click **Developer settings** at the bottom of the left sidebar.
10. Click **Personal access tokens**, then **Fine-grained tokens**, then **Generate new token**. GitHub may ask you to confirm with 2FA.
11. Fill in the form:
    - **Token name:** `gh900-lab-readonly`
    - **Description:** `Lab token. Delete after the lab.`
    - **Resource owner:** your username
    - **Expiration:** **7 days**
    - **Repository access:** **Only select repositories**, then choose `gh900-portfolio`.
12. Under **Permissions**, set **Contents** to **Read-only**. On some versions of the page you first click **Add permissions** and pick **Contents**. GitHub adds **Metadata: Read-only** automatically. Leave every other permission at **No access**.
13. Check the summary: one repository, read-only access. Click **Generate token**.
14. GitHub shows the token value once. Treat it like a password: copy it only if you plan to do the optional test, and never paste it into an issue, a commit or a chat.

**Optional test (terminal).** Store the token without leaving it in your shell history: run the first line, paste the token and press Enter (nothing is shown).

```bash
read -rs GH_LAB_TOKEN
curl -s -o /dev/null -w "%{http_code}\n" \
  -H "Authorization: Bearer $GH_LAB_TOKEN" \
  https://api.github.com/repos/YOUR-USERNAME/gh900-portfolio/contents/README.md
```

You should see `200`. An invalid token returns `401`, even on a public repository. Now try a write:

```bash
curl -s -X POST \
  -H "Authorization: Bearer $GH_LAB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/YOUR-USERNAME/gh900-portfolio/issues \
  -d '{"title":"token write test"}'
unset GH_LAB_TOKEN
```

The reply contains a message like `"Resource not accessible by personal access token"`, because the token has no Issues permission. `unset` removes the token from the terminal session.

**Check your work**

- **Settings > Password and authentication** shows two-factor authentication as **Enabled**, and your recovery codes are saved outside your phone.
- **Fine-grained tokens** listed `gh900-lab-readonly`, limited to `gh900-portfolio`, read-only, with a 7-day expiry, before you deleted it below.

**Clean up**

1. Delete the test token: **Settings > Developer settings > Personal access tokens > Fine-grained tokens**, click `gh900-lab-readonly`, click **Delete** and confirm. Anything that still uses it now gets `401`.
2. If you used a codespace for the test, stop or delete it from `https://github.com/codespaces` (**...** menu > **Stop codespace** or **Delete**).
3. Keep 2FA on and your recovery codes saved. Later labs assume both.
