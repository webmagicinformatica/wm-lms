# Capstone lab, part 2: Create the deploy identity, GitHub settings and infrastructure files

**Goal**

You create the identity GitHub signs in to Azure as with OIDC, so no cloud key is ever stored. Then you store the Azure IDs in GitHub as variables (not secrets), create a protected `production` environment with yourself as required reviewer, and add the Terraform, Docker and release files on a new branch.

**Where and cost**

- **Where:** the Azure portal (with a Cloud Shell fallback), then the GitHub web UI.
- **Time:** about 15 minutes.
- **GitHub cost:** none on a free account if your fork stays **public**. Standard GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your `my-org/octo-app` fork from **Capstone lab, part 1: Fork the app and prepare Terraform state storage**. Keep `CHECKLIST.md` open: each step says which items it proves.

Have the storage account name from part 1 ready.

## Step 1: Create the deploy identity with OIDC trust

1. Search for **Microsoft Entra ID**. Go to **Manage > App registrations > + New registration**. Name: `octo-capstone-deployer`. Supported account types: the single-tenant option (accounts in this organizational directory only). Select **Register**.
2. On the app's **Overview** page, copy the **Application (client) ID** and the **Directory (tenant) ID**. From the **Subscriptions** page, copy your **Subscription ID**.
3. In the app registration, go to **Certificates & secrets > Federated credentials > + Add credential**. Fill in:
   - Federated credential scenario: **GitHub Actions deploying Azure resources**
   - Organization: `my-org` (your GitHub user name, typed exactly as GitHub shows it)
   - Repository: `octo-app`
   - Entity type: **Environment**
   - GitHub environment name: `production`
   - Name: `github-production`

   Select **Add**.
4. Add a second credential the same way, with Entity type: **Pull request** and Name: `github-pull-request`. The Terraform plan job uses this one.
5. Open `rg-octo-capstone` and go to **Access control (IAM) > + Add > Add role assignment**. On the **Privileged administrator roles** tab, choose **Contributor**, then select **Next**. Assign access to: **User, group, or service principal**. Select **+ Select members**, search for `octo-capstone-deployer`, choose it and select **Select**. Then select **Review + assign** twice.
6. Open the storage account and go to **Access control (IAM) > + Add > Add role assignment**. On **Job function roles**, choose **Storage Blob Data Contributor** and assign it to `octo-capstone-deployer` the same way. Terraform needs this role to read and lock its state.

New role assignments can take a few minutes to apply.

**CLI fallback** (Azure Cloud Shell, Bash). Edit the first three values, then paste the whole block:

```bash
RG=rg-octo-capstone
SA=octotfstate4821
GH_REPO=my-org/octo-app

APP_ID=$(az ad app create --display-name octo-capstone-deployer --query appId -o tsv)
az ad sp create --id "$APP_ID"
az ad app federated-credential create --id "$APP_ID" --parameters "{\"name\":\"github-production\",\"issuer\":\"https://token.actions.githubusercontent.com\",\"subject\":\"repo:${GH_REPO}:environment:production\",\"audiences\":[\"api://AzureADTokenExchange\"]}"
az ad app federated-credential create --id "$APP_ID" --parameters "{\"name\":\"github-pull-request\",\"issuer\":\"https://token.actions.githubusercontent.com\",\"subject\":\"repo:${GH_REPO}:pull_request\",\"audiences\":[\"api://AzureADTokenExchange\"]}"
az role assignment create --assignee "$APP_ID" --role Contributor --scope "$(az group show --name "$RG" --query id -o tsv)"
az role assignment create --assignee "$APP_ID" --role "Storage Blob Data Contributor" --scope "$(az storage account show --name "$SA" --resource-group "$RG" --query id -o tsv)"
echo "Client ID: $APP_ID"
az account show --query "{tenant:tenantId, subscription:id}" -o table
```

Each command prints JSON describing what it created. The last two lines print the three IDs you need in Step 2.

## Step 2: Prepare GitHub: variables and the production environment

1. In your fork, go to **Settings > Secrets and variables > Actions > Variables** tab > **New repository variable**. Add these five variables, one at a time:

| Name | Value |
|---|---|
| `AZURE_CLIENT_ID` | the Application (client) ID |
| `AZURE_TENANT_ID` | the Directory (tenant) ID |
| `AZURE_SUBSCRIPTION_ID` | the Subscription ID |
| `AZURE_WEBAPP_NAME` | a globally unique app name: lowercase letters, numbers and hyphens, for example `octo-capstone-asha42` |
| `TFSTATE_STORAGE_ACCOUNT` | your storage account name, for example `octotfstate4821` |

   These IDs are identifiers, not credentials. That is why they are variables and not secrets. Leave the **Secrets** tab with no Azure entries (checklist item 8).
2. Go to **Settings > Environments > New environment**. Name: `production`. Select **Configure environment**.
3. Under **Deployment protection rules**, tick **Required reviewers** and add yourself. Leave **Prevent self-review** unticked, because you are the only reviewer.
4. Under **Deployment branches and tags**, choose **Selected branches and tags**. Select **Add deployment branch or tag rule**, set the name pattern to `main`, and select **Add rule**.
5. Select **Save protection rules**.

## Step 3: Add the files on a branch

You add four files in the web editor on a new branch, then open one pull request.

1. On the fork's **Code** tab, select **Add file > Create new file**. In the name field, type `infra/main.tf` (typing the `/` creates the folder). Paste the following:

```hcl
terraform {
  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }

  backend "azurerm" {
    resource_group_name = "rg-octo-capstone"
    container_name      = "tfstate"
    key                 = "octo-app.tfstate"
    use_oidc            = true
    use_azuread_auth    = true
  }
}

provider "azurerm" {
  features {}
  use_oidc                        = true
  resource_provider_registrations = "none"
}

variable "app_name" {
  type        = string
  description = "Globally unique name for the web app"
}

data "azurerm_resource_group" "rg" {
  name = "rg-octo-capstone"
}

resource "azurerm_service_plan" "plan" {
  name                = "${var.app_name}-plan"
  resource_group_name = data.azurerm_resource_group.rg.name
  location            = data.azurerm_resource_group.rg.location
  os_type             = "Linux"
  sku_name            = "F1"
}

resource "azurerm_linux_web_app" "app" {
  name                = var.app_name
  resource_group_name = data.azurerm_resource_group.rg.name
  location            = data.azurerm_resource_group.rg.location
  service_plan_id     = azurerm_service_plan.plan.id
  https_only          = true

  site_config {
    always_on = false

    application_stack {
      node_version = "22-lts"
    }
  }
}

output "default_hostname" {
  value = azurerm_linux_web_app.app.default_hostname
}
```

   The storage account name is left out of the backend block on purpose. The pipeline passes it in from the `TFSTATE_STORAGE_ACCOUNT` variable. `always_on = false` is required because the Free tier does not support Always On.
2. Select **Commit changes...**. Commit message: `Add Terraform for App Service`. Choose **Create a new branch for this commit and start a pull request**. Branch name: `capstone-pipeline`. Select **Propose changes**. When the "Open a pull request" page appears, don't create the pull request yet; go back to the **Code** tab.
3. Use the branch selector to switch to `capstone-pipeline`. If there is no `Dockerfile` at the root, select **Add file > Create new file** with the name `Dockerfile` and paste:

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm", "start"]
```

   Choose **Commit directly to the `capstone-pipeline` branch** and commit. If `.dockerignore` is also missing, create it the same way with two lines, `node_modules` and `.git`.
4. On the same branch, create `.github/workflows/release.yml`:

```yaml
name: Release

on:
  push:
    tags:
      - "v*"

permissions:
  contents: read

jobs:
  release:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: write
    steps:
      - name: Create the release with generated notes
        env:
          GH_TOKEN: ${{ github.token }}
          TAG: ${{ github.ref_name }}
        run: gh release create "$TAG" --repo "$GITHUB_REPOSITORY" --title "$TAG" --generate-notes --verify-tag
```

**Check your work**

- `octo-capstone-deployer` has two federated credentials (`github-production` and `github-pull-request`), **Contributor** on the resource group and **Storage Blob Data Contributor** on the storage account.
- **Settings > Secrets and variables > Actions** shows five repository variables and no Azure secret.
- The `production` environment has you as required reviewer and allows deployments from `main` only.
- The `capstone-pipeline` branch has `infra/main.tf`, a `Dockerfile` and `.github/workflows/release.yml`.

**Clean up**

Keep everything. Stay on the `capstone-pipeline` branch: the next part adds the pipeline to it.
