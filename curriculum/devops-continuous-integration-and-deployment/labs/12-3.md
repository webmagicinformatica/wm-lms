# Capstone lab, part 3: Write the end-to-end pipeline

**Goal**

You add the main pipeline: lint and a Postgres-backed test matrix on every pull request, a Terraform plan posted as a comment, and on `main` an image push to GHCR, an attested app package, a gated Terraform apply and a gated deploy with a smoke check.

**Where and cost**

- **Where:** the GitHub web UI (the YAML is pasted in the web editor).
- **Time:** about 12 minutes.
- **GitHub cost:** none on a free account if your fork stays **public**. Standard GitHub-hosted runners are free for public repositories.

**Before you start**

Continue in your `my-org/octo-app` fork from **Capstone lab, part 2: Create the deploy identity, GitHub settings and infrastructure files**. Keep `CHECKLIST.md` open: each step says which items it proves.

## Step 1: Add the pipeline workflow on the branch

1. Create `.github/workflows/pipeline.yml` on the same branch. The action versions shown were current major versions when this lab was written. Check each action's Marketplace page, and pin to a full commit SHA as taught in "Using Marketplace actions safely: verified creators, versions, SHA pinning".

```yaml
name: Pipeline

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
    paths-ignore:
      - "**.md"

permissions:
  contents: read

concurrency:
  group: pipeline-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  lint:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint

  test:
    name: test (node ${{ matrix.node-version }})
    runs-on: ubuntu-latest
    timeout-minutes: 15
    strategy:
      fail-fast: false
      matrix:
        node-version: [22, 24]
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_USER: app
          POSTGRES_PASSWORD: app-test-only
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd "pg_isready -U app -d app_test"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    env:
      DATABASE_URL: postgres://app:app-test-only@localhost:5432/app_test
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node-version }}
          cache: npm
      - run: npm ci
      - run: npm test

  plan:
    name: terraform plan
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      id-token: write
      pull-requests: write
    env:
      ARM_CLIENT_ID: ${{ vars.AZURE_CLIENT_ID }}
      ARM_TENANT_ID: ${{ vars.AZURE_TENANT_ID }}
      ARM_SUBSCRIPTION_ID: ${{ vars.AZURE_SUBSCRIPTION_ID }}
      ARM_USE_OIDC: "true"
      TF_VAR_app_name: ${{ vars.AZURE_WEBAPP_NAME }}
      TFSTATE_STORAGE_ACCOUNT: ${{ vars.TFSTATE_STORAGE_ACCOUNT }}
    defaults:
      run:
        working-directory: infra
    steps:
      - uses: actions/checkout@v5
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_wrapper: false
      - name: terraform init
        run: terraform init -input=false -backend-config="storage_account_name=$TFSTATE_STORAGE_ACCOUNT"
      - name: terraform validate
        run: terraform validate -no-color
      - name: terraform plan
        run: |
          terraform plan -no-color -input=false -out=tfplan
          terraform show -no-color tfplan > plan.txt
      - name: Comment the plan on the pull request
        uses: actions/github-script@v7
        with:
          script: |
            const fs = require('fs');
            const plan = fs.readFileSync('infra/plan.txt', 'utf8');
            const max = 60000;
            const text = plan.length > max ? plan.slice(0, max) + '\n... (truncated)' : plan;
            const body = ['### Terraform plan', '~~~', text, '~~~'].join('\n');
            await github.rest.issues.createComment({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
              body,
            });

  image:
    if: github.event_name == 'push'
    needs: [lint, test]
    runs-on: ubuntu-latest
    timeout-minutes: 20
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v5
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/${{ github.repository }}
          tags: |
            type=sha,format=long,prefix=
      - uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  package:
    if: github.event_name == 'push'
    needs: [lint, test]
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
      id-token: write
      attestations: write
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
          cache: npm
      - name: Install production dependencies
        run: npm ci --omit=dev
      - name: Zip the app
        run: |
          zip -qr "$RUNNER_TEMP/app.zip" . -x ".git/*" ".github/*" "infra/*"
          mv "$RUNNER_TEMP/app.zip" app.zip
      - name: Attest build provenance
        uses: actions/attest-build-provenance@v2
        with:
          subject-path: app.zip
      - uses: actions/upload-artifact@v4
        with:
          name: app-package
          path: app.zip
          retention-days: 7

  apply:
    name: terraform apply
    if: github.event_name == 'push'
    needs: [image, package]
    runs-on: ubuntu-latest
    timeout-minutes: 20
    environment: production
    permissions:
      contents: read
      id-token: write
    env:
      ARM_CLIENT_ID: ${{ vars.AZURE_CLIENT_ID }}
      ARM_TENANT_ID: ${{ vars.AZURE_TENANT_ID }}
      ARM_SUBSCRIPTION_ID: ${{ vars.AZURE_SUBSCRIPTION_ID }}
      ARM_USE_OIDC: "true"
      TF_VAR_app_name: ${{ vars.AZURE_WEBAPP_NAME }}
      TFSTATE_STORAGE_ACCOUNT: ${{ vars.TFSTATE_STORAGE_ACCOUNT }}
    defaults:
      run:
        working-directory: infra
    steps:
      - uses: actions/checkout@v5
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_wrapper: false
      - name: terraform init
        run: terraform init -input=false -backend-config="storage_account_name=$TFSTATE_STORAGE_ACCOUNT"
      - name: terraform apply
        run: terraform apply -auto-approve -input=false -no-color

  deploy:
    if: github.event_name == 'push'
    needs: [apply, package]
    runs-on: ubuntu-latest
    timeout-minutes: 20
    environment:
      name: production
      url: ${{ steps.deploy.outputs.webapp-url }}
    permissions:
      contents: read
      id-token: write
      attestations: read
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: app-package
      - name: Verify the attestation before deploying
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh attestation verify app.zip --repo "$GITHUB_REPOSITORY"
      - uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
      - id: deploy
        uses: azure/webapps-deploy@v3
        with:
          app-name: ${{ vars.AZURE_WEBAPP_NAME }}
          package: app.zip
      - name: Smoke check
        env:
          APP_URL: ${{ steps.deploy.outputs.webapp-url }}
        run: curl --fail --silent --show-error --retry 10 --retry-delay 15 --retry-all-errors "$APP_URL/health"
```

   Commit it directly to `capstone-pipeline`. Nothing runs yet, because the pipeline triggers on pull requests to `main` and on pushes to `main`.

A few choices worth noticing before you run it:

- Cancelling in-progress runs only applies to pull requests. A deploy to `main` is never cut off halfway.
- Each Azure job receives the `ARM_*` values only in its own `env`, and only the jobs that talk to Azure get `id-token: write`.
- The PR plan job has no environment, so its OIDC subject is the pull-request one. The apply and deploy jobs use `production`, so their subject is the environment one. These match the two federated credentials you created.

## Step 2: Read the job graph before you run it

Before the next part, trace the file once and answer for yourself:

- Which jobs run on a pull request, and which only on a push to `main`? (Look at each job's `if:`.)
- Which jobs get `id-token: write`, `packages: write` or `pull-requests: write`, and why only those? (Item 6.)
- Which two jobs use the `production` environment, and so will wait for your approval? (Items 7 and 9.)

**Check your work**

- The `capstone-pipeline` branch has `.github/workflows/pipeline.yml` with the jobs `lint`, `test`, `plan`, `image`, `package`, `apply` and `deploy`.
- No run has started yet. That is correct: the pipeline triggers only on pull requests to `main` and pushes to `main`.

**Clean up**

Nothing to clean up. The next part opens the pull request.
