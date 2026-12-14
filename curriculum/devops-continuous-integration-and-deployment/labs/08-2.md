# Lab: Deploy with OIDC behind a production approval

**Goal**

You give the Azure identity deploy rights on one resource group, create a `production` environment in GitHub with yourself as required reviewer, store the three Azure IDs as variables with no secret, and write a workflow that signs in to Azure with OIDC and deploys the sample app. Then you approve the deployment from the run page and open the live app.

**Where and cost**

- **Where:** the Azure portal for one role assignment, then the GitHub web UI, with optional CLI fallbacks.
- **Time:** about 15 minutes.
- **Cost:** designed to cost nothing. The App Service uses the **Free F1** tier, Microsoft Entra ID app registrations are free, GitHub Actions minutes are free for public repositories, and Codespaces use your free monthly hours.

**Before you start**

Continue from **Lab: Create an Azure web app and trust GitHub with a federated credential**. Have the four values ready: client ID, tenant ID, subscription ID and web app name. `my-user/octo-app` still stands for your fork.

## Step 1: Allow the identity to deploy to the web app

1. Search for **Resource groups** and open `rg-actions-lab`.
2. Select **Access control (IAM) > + Add > Add role assignment**.
3. On the **Role** tab, open **Job function roles**, search for `Website Contributor`, select it and choose **Next**.
4. On the **Members** tab:
   - Set **Assign access to:** `User, group, or service principal`.
   - Select **+ Select members**, search for `gh-actions-lab-deploy`, select it and choose **Select**.
5. Select **Review + assign**, then **Review + assign** again.

If you used the CLI fallback in the previous lab, this role is already assigned; check it under **Role assignments** and go to Step 2.

This role lets the identity manage web apps in this one resource group and nothing else. Role assignments can take a few minutes to take effect.

## Step 2: Create the production environment in GitHub

1. Open your fork on GitHub and select **Settings > Environments > New environment**.
2. Set **Name:** `production` and select **Configure environment**.
3. Under **Deployment protection rules**:
   - Tick **Required reviewers**, then search for your username and add it.
   - Leave **Prevent self-review** unticked. You are the only reviewer, and you start the runs yourself.
   - Select **Save protection rules**.
4. Under **Deployment branches and tags**:
   - Choose **Selected branches and tags**.
   - Select **Add deployment branch or tag rule**, type `main` and select **Add rule**.
5. Under **Environment variables**, select **Add environment variable** four times and add these:

   | Name | Value |
   |---|---|
   | `AZURE_CLIENT_ID` | the Application (client) ID |
   | `AZURE_TENANT_ID` | the Directory (tenant) ID |
   | `AZURE_SUBSCRIPTION_ID` | your subscription ID |
   | `AZURE_WEBAPP_NAME` | `<your-app-name>` |

These are variables, not secrets. They identify your tenant, subscription and app, but they cannot sign anyone in. Only a GitHub job running in the `production` environment of your fork gets a token that Entra ID accepts.

**CLI fallback for the variables (Codespace or any terminal with `gh` signed in):**

```bash
REPO="my-user/octo-app"   # change to your fork
gh variable set AZURE_CLIENT_ID --env production --repo "$REPO" --body "<client-id>"
gh variable set AZURE_TENANT_ID --env production --repo "$REPO" --body "<tenant-id>"
gh variable set AZURE_SUBSCRIPTION_ID --env production --repo "$REPO" --body "<subscription-id>"
gh variable set AZURE_WEBAPP_NAME --env production --repo "$REPO" --body "<your-app-name>"
```

Each command prints a short line confirming that the variable was set for the `production` environment. Create the environment and its reviewer in the UI first.

## Step 3: Write the deploy workflow

1. In your fork, select **Code > Add file > Create new file**.
2. Name the file `.github/workflows/deploy.yml` and paste this:

```yaml
name: Deploy to Azure

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install and test
        run: |
          npm ci
          npm test

      - name: Package production files
        run: |
          npm ci --omit=dev
          zip -qr app.zip . -x '.git/*' '.github/*' 'app.zip'

      - uses: actions/upload-artifact@v4
        with:
          name: app
          path: app.zip
          retention-days: 7

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: production
      url: ${{ steps.deploy.outputs.webapp-url }}
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: app

      - name: Sign in to Azure with OIDC
        uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}

      - name: Deploy to App Service
        id: deploy
        uses: azure/webapps-deploy@v3
        with:
          app-name: ${{ vars.AZURE_WEBAPP_NAME }}
          package: app.zip
```

3. If your App Service runtime is not Node 22, change `node-version` to the same major version.
4. Select **Commit changes**, keep **Commit directly to the `main` branch**, and select **Commit changes**.

What each part does:

- **`build` job:** tests the code, reinstalls only the production dependencies and zips the app into one file, `app.zip`.
- **`deploy` job:**
  - It waits for `build`.
  - It runs in the `production` environment, so it waits for your approval and can read the environment variables.
  - It asks for `id-token: write`, so it can request an OIDC token from GitHub. `azure/login` exchanges that token with Entra ID.
- **Action versions:** newer major versions of these actions may exist. Check each action's README and keep the same inputs. In a real repository, pin third-party actions to a full commit SHA, as covered under Marketplace actions.

## Step 4: Approve the deployment and check the app

1. Select the **Actions** tab, then **Deploy to Azure** in the left list, then the newest run.
2. Wait for `build` to succeed. The `deploy` job then shows as waiting, and a banner offers **Review deployments**.
3. Select **Review deployments**, tick **production**, add a comment such as `First deploy`, and select **Approve and deploy**.
4. Open the `deploy` job and expand its steps:
   - **Sign in to Azure with OIDC** reports a successful login. No password or secret appears anywhere.
   - **Deploy to App Service** reports a successful deployment and prints the app URL.
5. Go back to the run summary. The `deploy` job card now shows the environment URL. Select it.

   The sample app's response replaces the placeholder page. The first request on Free F1 can take a little while.

If something fails, check this table:

| What you see | Likely cause and fix |
|---|---|
| `AADSTS70021` (no matching federated identity record) | The subject does not match. Compare the owner, repository and environment name with the federated credential, including capitals. |
| `Unable to get ACTIONS_ID_TOKEN_REQUEST_URL` | The job is missing `id-token: write` in `permissions`. |
| Login succeeds but no subscription is found, or the deploy is not authorized | The role assignment from the previous lab is missing or still taking effect. Wait a few minutes and use **Re-run jobs > Re-run failed jobs**. |
| The deploy job never asks for approval and is rejected | The deployment branch rule does not include `main`. |
| The app URL shows an application error | The app is not listening on `process.env.PORT`, or it needs a setting it doesn't have. In the portal, open the web app's **Log stream** to read the startup output. |

**Check your work**

- The **Deploy to Azure** run page shows that you approved the `production` deployment before the `deploy` job ran.
- **Sign in to Azure with OIDC** succeeded, and the environment URL shows the sample app instead of the placeholder page.
- **Settings > Secrets and variables > Actions** in your fork holds no Azure secret.

**Clean up**

Keep the Azure resources, the `production` environment and `deploy.yml`: the next lab ships a new version through the same pipeline.
