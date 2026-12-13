# Terraform plan on pull request, apply on merge

A teammate opens a pull request that changes one line of Terraform. The diff looks harmless. Nobody can tell from the diff that the change will replace a production database. A pull request that shows the Terraform plan next to the code closes that gap.

## Why put the plan in the pull request

A code diff shows what you edited. It does not show what Terraform will do to your real infrastructure. That is the job of `terraform plan`. It compares your code with the recorded state and lists every resource it will create, change or destroy.

If a workflow posts the plan as a comment on the pull request, reviewers read the code and its effect in one place. Nothing touches real infrastructure until the change is merged and someone approves the apply step.

## How the flow works

One workflow handles both events:

| Event | Job | What it does |
|---|---|---|
| `pull_request` | `plan` | `terraform init`, `terraform plan`, posts the plan as a comment. Nothing is applied. |
| `push` to `main` (the merge) | `plan` | Plans again against the latest code and saves the plan to a file, kept as an artifact |
| `push` to `main` | `apply` | Waits for a required reviewer on the `production` environment, then applies exactly the saved plan |

What the reviewer approves is what gets changed.

## Remote state comes first

Terraform keeps a **state** file that maps your code to the real resources it manages. A hosted runner starts clean for every job, so state stored on the runner disappears when the job ends. The state must live in a **remote backend** that every job can reach, such as an Azure storage account or an Amazon S3 bucket. Most backends also **lock** the state during a run, so two jobs can't change the same infrastructure at the same time.

Terraform state is a topic of its own. Here you only need a backend block, for example:

```hcl
terraform {
  backend "azurerm" {
    resource_group_name  = "rg-tfstate"
    storage_account_name = "sttfstateexample"
    container_name       = "tfstate"
    key                  = "app.tfstate"
    use_oidc             = true
    use_azuread_auth     = true
  }
}
```

The jobs log in to the backend and the cloud with OIDC, so no long-lived keys are stored in the repository. The same pattern works with an S3 backend and an AWS role.

## The workflow

Save this as `.github/workflows/terraform.yml`. The Terraform code lives in `infra/`.

```yaml
name: terraform

on:
  pull_request:
    branches: [main]
    paths: ['infra/**']
  push:
    branches: [main]
    paths: ['infra/**']

permissions:
  contents: read

env:
  ARM_USE_OIDC: "true"
  ARM_CLIENT_ID: ${{ vars.AZURE_CLIENT_ID }}
  ARM_TENANT_ID: ${{ vars.AZURE_TENANT_ID }}
  ARM_SUBSCRIPTION_ID: ${{ vars.AZURE_SUBSCRIPTION_ID }}

defaults:
  run:
    working-directory: infra

jobs:
  plan:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
      pull-requests: write
    steps:
      - uses: actions/checkout@v5
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_wrapper: false
      - run: terraform init -input=false
      - run: terraform plan -input=false -no-color -out=tfplan
      - name: Comment the plan
        if: github.event_name == 'pull_request'
        env:
          GH_TOKEN: ${{ github.token }}
          PR_NUMBER: ${{ github.event.pull_request.number }}
        run: |
          { echo '```'; terraform show -no-color tfplan; echo '```'; } > plan.md
          gh pr comment "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --body-file plan.md
      - name: Keep the plan for the apply job
        if: github.event_name == 'push'
        uses: actions/upload-artifact@v4
        with:
          name: tfplan
          path: infra/tfplan
          retention-days: 1

  apply:
    if: github.event_name == 'push'
    needs: plan
    runs-on: ubuntu-latest
    environment: production
    concurrency:
      group: terraform-production
      cancel-in-progress: false
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v5
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_wrapper: false
      - uses: actions/download-artifact@v4
        with:
          name: tfplan
          path: infra
      - run: terraform init -input=false
      - run: terraform apply -input=false tfplan
```

Action major versions move over time. Check each action's page for its current major version, and pin third-party actions to a commit SHA, as described when we look at using Marketplace actions safely.

## How it works, step by step

- `terraform plan -no-color -out=tfplan` runs with no colour codes and saves the plan to a file called `tfplan`.
- `terraform_wrapper: false` turns off the setup action's wrapper, so `terraform show` writes clean text to the file.
- The comment step runs only on pull requests. `terraform show` turns the saved plan into readable text, and the `gh` command posts it. The token is passed to `gh` as the `GH_TOKEN` environment variable, and the job needs `pull-requests: write`.
- On a push to `main`, the plan job uploads `tfplan` as an artifact with a short retention.
- The apply job runs only on a push, only after the plan job succeeds, and applies the saved file.

## Gating apply with an environment

The `environment: production` line is the gate. In **Settings > Environments > production**, add one or more **Required reviewers**. The apply job pauses until one of them approves it from the run page. You can also restrict the environment's deployment branches to `main`.

The `concurrency` group makes a second apply wait instead of running alongside. `cancel-in-progress: false` means it never cancels an apply that is already running.

If the state changed after the plan was made, for example because another apply ran first, `terraform apply` refuses the stale saved plan. You run a new plan and review it again.

With OIDC, each job's subject claim differs: a pull request run, a push to `main` and a job in the `production` environment each need a matching federated credential or trust policy.

## Options and limits

- **Comment size:** pull request comments have a size limit. Very large plans may not fit; check the current documentation and post a summary with a link to the run instead.
- **One comment or many:** many teams update a single comment instead of adding a new one on every push.
- **Sensitive values:** saved plan files can contain sensitive values. Keep artifact retention short and the repository private when that matters.
- **Forks:** a pull request from a fork gets a read-only token and no cloud credentials, so its plan can't run. Don't work around this with `pull_request_target`.

## Try it

This uses a resource that creates nothing in any cloud, and local state, so you only see the flow. Use a public repository: on free plans, required reviewers for environments are available only on public repositories (check the current documentation).

1. Create a public repository named `tf-plan-demo` with a README.
2. Add `infra/main.tf`:
   ```hcl
   resource "terraform_data" "example" {
     input = "hello"
   }
   ```
3. Go to **Settings > Environments > New environment**, Name: `production`, then tick **Required reviewers**, add yourself and select **Save protection rules**.
4. Add `.github/workflows/terraform.yml` with the workflow above, but delete the top-level `env:` block and both `id-token: write` lines.
5. On a new branch, change `"hello"` to `"hello again"` and open a pull request. The plan job posts a comment showing one `terraform_data` resource to add.
6. Merge the pull request. On the **Actions** tab, the apply job shows as waiting. Select **Review deployments**, tick `production` and select **Approve and deploy**. The log ends with an apply complete message.
7. Clean up: **Settings > General > Delete this repository**.

## Common mistakes

- Running `terraform apply` on the pull request instead of after merge.
- Leaving state on the runner, so every run starts from nothing.
- Applying a new plan that nobody reviewed, with no environment gate.
- Using `pull_request_target` to give fork pull requests cloud credentials.
- Setting `cancel-in-progress: true` on the apply job, which can stop an apply halfway.

## Key terms

- **Plan:** Terraform's list of resources it will create, change or destroy.
- **Saved plan file:** a plan written with `-out`, applied later exactly as reviewed.
- **Remote backend:** shared storage for state that every job can reach.
- **State locking:** a lock that stops two runs changing the same state at once.
- **Environment:** a named deployment target in GitHub with protection rules such as required reviewers.
