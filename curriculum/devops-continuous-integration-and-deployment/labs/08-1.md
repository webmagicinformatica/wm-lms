# Lab: Create an Azure web app and trust GitHub with a federated credential

**Goal**

You prepare Azure for a deployment that needs no stored cloud key. You create an App Service on the Free F1 tier, register an app in Entra ID with a federated credential that trusts GitHub's OIDC tokens only for your fork's `production` environment.

**Where and cost**

- **Where:** the Azure portal (almost all of it), with an Azure Cloud Shell fallback.
- **Time:** about 15 minutes.
- **Cost:** designed to cost nothing. The App Service uses the **Free F1** tier, Microsoft Entra ID app registrations are free, GitHub Actions minutes are free for public repositories, and Codespaces use your free monthly hours.
- **Cost warning:** the portal often suggests a paid pricing plan by default. It can also offer Application Insights, which can bill for data. Follow the steps exactly where they say **Free F1** and **No**. If you are unsure about a charge, check the current Azure pricing page before you create anything.

**Before you start**

- **GitHub account:** a free GitHub account and your fork of the sample app (the small Node.js API with tests).
  - Keep the fork **public**. On free plans, required reviewers for environments and artifact attestations are available for public repositories. For private repositories, check the current GitHub plans documentation.
- **Working tests:** `npm test` passes on your fork without a database, as it did in your first CI workflow. The repository has a `package-lock.json`.
- **App starts on its own:** the app has a `start` script in `package.json`, and its server listens on `process.env.PORT`. App Service sets the `PORT` variable for you.
  - If the code uses a fixed port, change it to `process.env.PORT || 3000` before you begin.
  - Check that the app starts without a database: open a Codespace, run `npm start` and open the forwarded port.
- **Azure account:** a free Azure account, the same one as in Azure Foundation. In your own free account you can create app registrations in its default directory.

Throughout the lab, replace these example values with your own:

| Placeholder | Meaning | Example |
|---|---|---|
| `my-user/octo-app` | your fork, as owner/repository | `my-user/octo-app` |
| `<your-app-name>` | your web app's globally unique name | `octo-app-ak2741` |

## Step 1: Create the App Service on the Free F1 tier

1. Sign in to the Azure portal at `https://portal.azure.com`.
2. In the top search box, type **App Services** and open it.
3. Select **+ Create > Web App**.
4. On the **Basics** tab, set:
   - **Subscription:** your free subscription
   - **Resource Group:** select **Create new** and type `rg-actions-lab`, then **OK**
   - **Name:** `<your-app-name>`, for example `octo-app-` plus your initials and a few digits. It must be globally unique.
   - **Unique default hostname:** leave the default
   - **Publish:** `Code`
   - **Runtime stack:** `Node 22 LTS`. If it isn't listed, choose the newest Node LTS shown and note its major version.
   - **Operating System:** `Linux`
   - **Region:** one near you, for example `Central India`
   - **Linux Plan:** select **Create new** and type `plan-actions-lab`, then **OK**
   - **Pricing plan:** open the list and choose **Free F1**. If it isn't in the short list, select **Explore pricing plans**, choose **Free F1**, then **Select**.

   If Free F1 is unavailable or creation fails because of a free plan limit, try another region.
5. On the **Deployment** tab, set:
   - **Continuous deployment:** `Disable`. You will write your own workflow.
   - **Basic authentication:** `Disable`. An OIDC deployment does not need publishing passwords.
6. On the **Monitoring + secure** tab, set **Enable Application Insights:** `No`.
7. Select **Review + create**. Check that the summary shows **Free F1**, then select **Create**.
8. When deployment finishes, select **Go to resource**.
9. On **Overview**, copy the **Default domain**. Open it in a new browser tab.

   You should see the App Service placeholder page, which says the web app is running and waiting for your content. On the Free tier the first request after idle time can be slow.
10. Write down three values from the portal:
    - the web app **Name**
    - the **Subscription ID** (on the Overview page)
    - the default domain

**CLI fallback (Azure Cloud Shell):**

Open Cloud Shell from the portal's top bar and choose **Bash**. If it asks about storage, choose **No storage account required**.

```bash
az group create --name rg-actions-lab --location centralindia
az appservice plan create --name plan-actions-lab --resource-group rg-actions-lab --sku F1 --is-linux
az webapp create --name <your-app-name> --resource-group rg-actions-lab --plan plan-actions-lab --runtime "NODE:22-lts"
az account show --query "{subscription:id, tenant:tenantId}" -o table
```

- Each `create` command prints a JSON description of the new resource.
- The last command prints your subscription and tenant IDs in a small table.
- If the runtime string is rejected, run `az webapp list-runtimes --os linux` and use a Node value from the list.

## Step 2: Register an app in Entra ID with a federated credential

The app registration is the identity your workflow signs in as. The federated credential tells Entra ID to trust GitHub's OIDC tokens, but only for jobs that use the `production` environment of your fork.

1. In the portal search box, type **Microsoft Entra ID** and open it.
2. In the left menu, select **Manage > App registrations**, then **+ New registration**.
3. Set:
   - **Name:** `gh-actions-lab-deploy`
   - **Supported account types:** `Accounts in this organizational directory only (Single tenant)`
   - **Redirect URI:** leave empty
4. Select **Register**.
5. On the app's **Overview**, copy two values:
   - **Application (client) ID**
   - **Directory (tenant) ID**
6. In the left menu, select **Manage > Certificates & secrets**, then the **Federated credentials** tab, then **+ Add credential**.
7. Set:
   - **Federated credential scenario:** `GitHub Actions deploying Azure resources`
   - **Organization:** your GitHub username, for example `my-user`
   - **Repository:** your fork's name, for example `octo-app`
   - **Entity type:** `Environment`
   - **GitHub environment name:** `production`
   - **Name:** `github-production`
   - **Audience:** leave the default `api://AzureADTokenExchange`
8. Check the read-only **Subject identifier**. It must read `repo:my-user/octo-app:environment:production`, with your own owner and repository.

   Match the spelling and capitals of your GitHub owner and repository exactly.
9. Select **Add**.

Notice that you never opened the **Client secrets** tab. This lab creates no secret.

**CLI fallback for Step 2 (Cloud Shell).** It also gives the identity the **Website Contributor** role on `rg-actions-lab`. If you use it, skip Step 1 of the next lab.

```bash
REPO="my-user/octo-app"   # change to your fork
APP_ID=$(az ad app create --display-name gh-actions-lab-deploy --query appId -o tsv)
az ad sp create --id "$APP_ID"
az ad app federated-credential create --id "$APP_ID" --parameters "{\"name\":\"github-production\",\"issuer\":\"https://token.actions.githubusercontent.com\",\"subject\":\"repo:${REPO}:environment:production\",\"audiences\":[\"api://AzureADTokenExchange\"]}"
az role assignment create --assignee "$APP_ID" --role "Website Contributor" --scope "$(az group show --name rg-actions-lab --query id -o tsv)"
echo "Client ID: $APP_ID"
```

- Each command prints JSON for the object it created.
- The last line prints the client ID you need in the next lab.

**Check your work**

- The default domain shows the App Service placeholder page, on the **Free F1** plan.
- The federated credential's subject is `repo:my-user/octo-app:environment:production` (your own fork), and the app has no client secret.
- You have noted the app name, subscription ID, client ID and tenant ID.

**Clean up**

Keep everything: the next lab gives this identity deploy rights and deploys to this web app, and none of it costs anything while you wait. If you stop here for good, do the clean-up in **Lab: Attest the build and verify where it came from**.
