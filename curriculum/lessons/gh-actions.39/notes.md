# OIDC to Azure and AWS in practice

Your deploy job used to sign in to the cloud with a key stored as a repository secret. You have deleted that key, which is the right move. Now the job has to prove who it is in another way, and the first run fails with a message such as "no matching federated identity record found". This page shows the settings you need on each side for Azure and for AWS. It also covers the one claim that decides whether a job gets in.

## The three pieces

Every OpenID Connect (OIDC) setup between GitHub Actions and a cloud has three pieces. A failed login almost always means one of them is missing or wrong.

| Piece | Where | What it does |
|---|---|---|
| `id-token: write` | The workflow or job `permissions` | Lets the job request a signed token from GitHub |
| Trust | The cloud | Azure: a federated credential. AWS: an OIDC identity provider plus an IAM role trust policy |
| Subject match | Both sides | The token's `sub` claim must match what the cloud expects |

When all three line up, the job receives short-lived cloud credentials. No password or access key is stored anywhere, so there is nothing to rotate or leak.

## How the exchange works

1. The login step asks GitHub's OIDC provider (`https://token.actions.githubusercontent.com`) for a signed token. This only works if the job has `id-token: write`.
2. The token holds **claims**: facts about the run, such as the repository, the branch or tag, the environment and the workflow.
3. The login action sends the token to the cloud's token service.
4. The cloud checks the issuer (GitHub), the audience (a value that names the cloud) and the subject against its trust rule.
5. If they match, the cloud returns short-lived credentials for the identity or role you allowed. If not, the login fails, and re-running will not help.

`id-token: write` gives the job no cloud access by itself. It only lets the job ask for a token. What the job may do comes from the role you grant in the cloud.

When you set a `permissions` block, every permission you do not list becomes `none`. Add `contents: read` if the job checks out code.

## The subject claim

The subject (`sub`) is built from the run's context. Common formats:

| The job runs... | Subject |
|---|---|
| with `environment: production` | `repo:my-org/octo-app:environment:production` |
| on branch `main`, no environment | `repo:my-org/octo-app:ref:refs/heads/main` |
| on tag `v1.0.0`, no environment | `repo:my-org/octo-app:ref:refs/tags/v1.0.0` |
| for a pull request | `repo:my-org/octo-app:pull_request` |

The environment form wins. As soon as a job sets `environment:`, the subject names the environment, not the branch, and a credential written for the branch stops matching. Tying trust to an environment is usually safer: only jobs that target it can use the cloud identity, and the environment's required reviewers and branch rules run first. Organizations and repositories can also customize which claims make up the subject; see GitHub's OIDC documentation.

## Azure: a federated credential in Entra ID

1. **Microsoft Entra ID > App registrations > New registration.** Note the Application (client) ID and the Directory (tenant) ID. A user-assigned managed identity also supports federated credentials.
2. In the app: **Certificates & secrets > Federated credentials** tab **> Add credential**.
3. Federated credential scenario: **GitHub Actions deploying Azure resources**. Enter the Organization, the Repository, the Entity type (Environment, Branch, Pull request or Tag) with its value, and a Name. The portal builds the subject and sets the audience to `api://AzureADTokenExchange`.
4. On the subscription or resource group: **Access control (IAM) > Add role assignment**. Choose the narrowest role and scope the deploy needs, and select the app as the member.

A standard federated credential matches the issuer, subject and audience exactly, so you add one credential per subject you want to allow.

```yaml
name: Deploy to Azure
on:
  push:
    branches: [main]

permissions:
  id-token: write
  contents: read

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
      - run: az account show
```

The three IDs are identifiers, not secrets, so configuration variables are fine. Check the `azure/login` README for the current major version.

## AWS: an identity provider and a role trust policy

1. **IAM > Identity providers > Add provider.** Provider type: OpenID Connect. Provider URL: `https://token.actions.githubusercontent.com`. Audience: `sts.amazonaws.com`.
2. **IAM > Roles > Create role.** Trusted entity type: Web identity. Choose the provider and the audience. The console asks for the GitHub organization and can add a repository and branch. Review the trust policy it generates and tighten it.
3. Attach a permissions policy with only the actions the deploy needs.

The trust policy below uses `111122223333`, the placeholder account number from AWS's documentation:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:my-org/octo-app:environment:production"
        }
      }
    }
  ]
}
```

Never leave out the `sub` condition, and avoid wide wildcards such as `repo:my-org/*` with `StringLike`. Without a `sub` condition, a token from any repository on GitHub passes the audience check.

In the workflow, keep the same `permissions` block and replace the login step:

```yaml
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: arn:aws:iam::111122223333:role/github-deploy
          aws-region: eu-west-1
      - run: aws sts get-caller-identity
```

Check the action's README for its current major version.

## Try it

You need a free Azure account and a test repository. Nothing here should cost money: an empty resource group and an app registration are free.

1. In GitHub: **Settings > Environments > New environment**, Name: `production`.
2. In the Azure portal, create a resource group named `rg-oidc-demo`.
3. Register an app named `gh-oidc-demo` and note its client and tenant IDs. Note your subscription ID too.
4. Add a federated credential: scenario GitHub Actions deploying Azure resources, Entity type: Environment, GitHub environment name: `production`, Name: `prod-deploy`.
5. In `rg-oidc-demo`: **Access control (IAM) > Add role assignment**, role **Reader**, member `gh-oidc-demo`.
6. In GitHub: **Settings > Secrets and variables > Actions > Variables** tab. Add `AZURE_CLIENT_ID`, `AZURE_TENANT_ID` and `AZURE_SUBSCRIPTION_ID`.
7. Add `.github/workflows/oidc-demo.yml`:

```yaml
name: OIDC demo
on: workflow_dispatch

permissions:
  id-token: write
  contents: read

jobs:
  check:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
      - run: az group show --name rg-oidc-demo --output table
```

8. **Actions > OIDC demo > Run workflow.** The last step prints a small table with the resource group's location and name.
9. Optional: remove the `environment: production` line and run again. The login fails, because the subject now names the branch.
10. Clean up: delete the `rg-oidc-demo` resource group and the `gh-oidc-demo` app registration, then delete the workflow file, the three variables and the `production` environment.

## Exam tips

- A job needs `id-token: write` to request an OIDC token. That permission grants no cloud access on its own.
- If the job sets `environment:`, the subject is `repo:OWNER/REPO:environment:NAME`, not the branch form.
- Azure trusts GitHub through a federated credential on an app registration or a user-assigned managed identity. The client, tenant and subscription IDs are not secrets.
- AWS trusts GitHub through an OIDC identity provider and a role trust policy that allows `sts:AssumeRoleWithWebIdentity`, with conditions on `aud` and `sub`.
- OIDC credentials are short-lived and nothing is stored, which is why it is preferred over long-lived cloud keys.

## Key terms

- **Claim**: a fact inside the token, such as the repository or environment.
- **Subject (`sub`)**: the claim that identifies where the job runs; the cloud matches it against its trust rule.
- **Audience (`aud`)**: the claim that names who the token is for.
- **Federated credential**: the Entra ID object that trusts tokens from an outside issuer for a given subject.
- **Trust policy**: the AWS IAM role document that says who may assume the role and under which conditions.
