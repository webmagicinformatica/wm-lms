# Capstone lab, part 1: Fork the app and prepare Terraform state storage

**Goal**

The capstone takes the course sample app from a pull request to production in one pipeline, over five short parts. In this first part you fork the capstone repository, read its 12-item checklist, and prepare Azure: a resource group and a storage account that will hold the Terraform state.

**Where and cost**

- **Where:** the Azure portal and the GitHub web UI, with an Azure Cloud Shell fallback.
- **Time:** about 15 minutes.
- **GitHub cost:** none on a free account if your fork stays **public**. Standard GitHub-hosted runners are free for public repositories.
- **Azure cost:** **Cost warning:** the Terraform state is kept in an Azure Storage account, which is billed by use. A state file is very small, but check the current Azure pricing page and your free account's included services before you create the storage account.
- **Why the fork must be public:** artifact attestations and environment required reviewers are only available for public repositories on GitHub Free.

**Before you start**

- A free GitHub account and a free Azure account. Use the same Azure account as in the section 8 Azure labs ("Lab: Create an Azure web app and trust GitHub with a federated credential" and the two after it).
- Watch "Capstone brief: from commit to production" first. Save "Capstone walk-through: the reference solution" for after you finish, so you can compare your choices with it.
- Make sure the sample app in the capstone repository has `lint`, `test` and `start` scripts in `package.json`. The app reads its database connection from `DATABASE_URL`, listens on the port in `PORT`, and serves a `/health` route. Check the repository README. If a name differs there, change it in the YAML below.
- If you still have the App Service from the earlier Azure deploy lab, delete its resource group first. That way free-tier limits on your subscription do not get in the way.
- The examples use `my-org` as your GitHub user name and `octo-app` as the fork name. Replace them with your own.

## Step 1: Fork the repository and read the checklist

1. Open the capstone repository linked on this lab's page and select **Fork**. Owner: your account. Repository name: `octo-app`. Leave **Copy the `main` branch only** ticked, then select **Create fork**.
2. In your fork, open the **Actions** tab. If you see a banner about workflows in forks, select **I understand my workflows, go ahead and enable them**.
3. Open `CHECKLIST.md` at the root of the fork. It lists these 12 items. Keep the table open, because every step below points at one or more of them.

| # | Checklist item | Evidence to attach |
|---|---|---|
| 1 | Lint runs on every pull request | Link to the `lint` job on your PR |
| 2 | Tests run against a Postgres service container with a health check | Link to a `test` job; its **Initialize containers** step shows the health check |
| 3 | A small matrix runs the tests on Node 22 and Node 24 | Screenshot of the PR checks list |
| 4 | The Terraform plan is posted as a PR comment | Link to the comment |
| 5 | On merge, the image is pushed to GHCR tagged with the full commit SHA, and a PR pushes nothing | Screenshot of the package page |
| 6 | Top-level `permissions` is `contents: read`, and each job adds only what it needs | Link to `pipeline.yml` |
| 7 | Terraform apply runs only after a required reviewer approves | Link to the run showing the approval |
| 8 | Azure access uses OIDC, and no Azure secret is stored in GitHub | Screenshot of the Secrets tab and of the federated credentials |
| 9 | Deploy waits for approval, and the smoke check passes on the app URL | Link to the `deploy` job |
| 10 | A build provenance attestation is created and verified | Link to the deploy log, plus a screenshot of `gh attestation verify` |
| 11 | A release is created from the `v1.0.0` tag with generated notes | Link to the release page |
| 12 | A newer PR push cancels the older run, and a docs-only push to `main` does not redeploy | Screenshot of the Actions run list |

## Step 2: Prepare Azure: resource group and state storage

1. In the Azure portal, search for **Resource groups** and select **+ Create**. Subscription: your free subscription. Resource group: `rg-octo-capstone`. Region: one near you. Select **Review + create**, then **Create**. If you choose a different name, change it in `main.tf` later too.
2. **Cost warning:** the next step creates a storage account, which is billed by use. Search for **Storage accounts** and select **+ Create**. On **Basics**, enter:
   - Resource group: `rg-octo-capstone`
   - Storage account name: `octotfstate` followed by four digits of your choice, for example `octotfstate4821`. Use lowercase letters and numbers only; the name must be globally unique.
   - Region: the same region as the resource group
   - Performance: **Standard**
   - Redundancy: **Locally-redundant storage (LRS)**

   Select **Review + create**, then **Create**.
3. Open the new storage account. Go to **Data storage > Containers**, then select **+ Container** (labelled **+ Add container** in some portal versions). Name: `tfstate`. Anonymous access level: **Private**. Select **Create**.
4. Search for **Subscriptions** and open your subscription. Go to **Settings > Resource providers** and search for `Microsoft.Web`. If its status is **NotRegistered**, select it and then **Register**. The pipeline cannot register it, because its role covers only one resource group.

**CLI fallback** (Azure Cloud Shell, Bash). Edit the first three values, then paste the whole block:

```bash
LOCATION=centralindia
RG=rg-octo-capstone
SA=octotfstate4821

az group create --name "$RG" --location "$LOCATION"
az storage account create --name "$SA" --resource-group "$RG" --location "$LOCATION" --sku Standard_LRS --allow-blob-public-access false
az storage container-rm create --storage-account "$SA" --resource-group "$RG" --name tfstate
az provider register --namespace Microsoft.Web
```

Each command prints JSON describing what it created.

**Check your work**

- Your fork `my-org/octo-app` has Actions enabled, and you have read the 12 items in `CHECKLIST.md`.
- `rg-octo-capstone` holds a storage account with a private `tfstate` container, and `Microsoft.Web` is registered on your subscription.
- You have noted the storage account name.

**Clean up**

Keep everything: the next parts of the capstone use all of it. The full clean-up is at the end of **Capstone lab, part 5: Verify, release and record your evidence**.
