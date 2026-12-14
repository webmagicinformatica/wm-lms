# Fetching secrets at runtime: Vault, AWS Secrets Manager and Azure Key Vault from a pipeline

Twelve repositories deploy against the same database. Each one holds its own copy of the database password as a GitHub secret. When the password has to change, someone must find and update every copy, and it is easy to miss one.

There is a different pattern. Keep the secret in one **secrets manager**, a service built to store, control and audit secrets. Then let each job fetch the value at the moment it runs. Examples of secrets managers are HashiCorp Vault, AWS Secrets Manager and Azure Key Vault.

## Why one source of truth beats copies

- **Copies drift.** One repository gets the new value and another keeps the old one. Nobody is sure which copy is current.
- **Rotation is manual work.** Changing one password means editing every repository, environment and organization secret that holds it.
- **Reads are recorded.** A secrets manager can log every read together with the identity that made it. That helps during an investigation.
- **Access is managed in one place.** You decide which pipeline identity can read which secret, and you can remove that access at any time.

## How it works: sign in with OIDC, then read

The job needs credentials to reach the secrets manager. If you store a cloud key in GitHub for that, you are back to a long-lived secret. Instead, the job uses **OIDC** (OpenID Connect):

1. The workflow grants `id-token: write`. This lets the job ask GitHub for a short-lived, signed token.
2. The token carries claims such as the repository, branch and environment the job runs in.
3. The job presents the token to the secrets manager or cloud. A trust policy checks the claims. Only a matching repository and environment are accepted.
4. The job receives short-lived access, ideally a role that can read only the secrets this job needs.
5. The job reads the secret and passes it to later steps as a masked environment variable. Nothing is stored in GitHub.

Writing a tight trust policy is covered in detail when we look at tight trust policies and subject claims.

## Official actions for each manager

| Manager | Sign in | Read the secret |
|---|---|---|
| HashiCorp Vault | `hashicorp/vault-action` with `method: jwt` | Same action, `secrets:` input |
| AWS Secrets Manager | `aws-actions/configure-aws-credentials` | `aws-actions/aws-secretsmanager-get-secrets` |
| Azure Key Vault | `azure/login` with a federated credential in Microsoft Entra ID | `az keyvault secret show` in a `run` step |

For Azure, the older dedicated Key Vault action is deprecated, and the Azure CLI step is the documented approach. Major versions of these actions change over time. Check each action's README for its current major version, and in real pipelines pin each action to a full commit SHA.

## Worked example: a database password from AWS Secrets Manager

This workflow runs database migrations. It assumes an IAM role with OIDC, then reads one secret.

```yaml
name: migrate-db
on:
  workflow_dispatch:

permissions:
  id-token: write
  contents: read

jobs:
  migrate:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false

      - name: Get AWS credentials with OIDC
        uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_ROLE_ARN }}
          aws-region: ${{ vars.AWS_REGION }}

      - name: Fetch the database password
        uses: aws-actions/aws-secretsmanager-get-secrets@v2
        with:
          secret-ids: |
            DB_PASSWORD, octo-app/prod/db-password

      - name: Run migrations
        run: npm ci && npm run migrate
```

Here is what each part does:

- `permissions` grants `id-token: write` for OIDC and `contents: read` for checkout.
- The role ARN and region are **variables**, not secrets. They are identifiers, and they are useless without a token that matches the trust policy.
- `secret-ids` maps the secret `octo-app/prod/db-password` to the environment variable `DB_PASSWORD`. The action masks the value in the log.
- The migration step reads `DB_PASSWORD` from its environment.

The role needs a permissions policy that allows reading only this secret:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:*:111122223333:secret:octo-app/prod/db-password-*"
    }
  ]
}
```

The `-*` suffix is there because Secrets Manager adds random characters to the end of a secret's ARN. If the secret is encrypted with a customer managed KMS key, the role also needs `kms:Decrypt` on that key.

The same idea works with Vault. The Vault server must have its JWT auth method set up to trust GitHub's token issuer, with a role named `octo-app-ci`:

```yaml
      - uses: hashicorp/vault-action@v3
        with:
          url: https://vault.example.com:8200
          method: jwt
          role: octo-app-ci
          secrets: |
            secret/data/octo-app/prod db_password | DB_PASSWORD
```

With Azure, the identity needs the **Key Vault Secrets User** role on the vault. You register the value for masking yourself:

```yaml
      - uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}

      - name: Fetch the database password
        run: |
          value=$(az keyvault secret show --vault-name octo-app-kv --name db-password --query value -o tsv)
          echo "::add-mask::$value"
          echo "DB_PASSWORD=$value" >> "$GITHUB_ENV"
```

## Masking, and keeping values out of artifacts

**Masking** means the runner replaces a known secret value with `***` in the log. GitHub masks values from the `secrets` context automatically. A value fetched at runtime is only masked if it is registered first. The official AWS and Vault actions do this for you. In your own scripts, run `::add-mask::` before the value can be printed.

Masking has limits:

- It matches the **exact string** only. If a step base64-encodes the value, or splits it, the changed form prints in clear text.
- It never touches **files**. A config file, a debug dump or a test report that contains the password can end up in an uploaded artifact, unmasked.
- Fetch the secret **in the job that uses it**. Pass it through environment variables, and avoid writing it to disk or to job outputs.

## Rotation without touching the pipeline

When the value lives in GitHub, rotating means updating every copy. When jobs fetch at runtime, you rotate in the secrets manager, by hand or with its built-in rotation features, and the next run reads the new value. The workflow file does not change. The manager's audit log shows which role read the secret and when. Rotation options differ by product, so check the current documentation for your manager.

## Try it

This costs nothing and shows the limits of masking. Use a test repository of your own.

1. Create `.github/workflows/mask-demo.yml` with this content:

```yaml
name: mask-demo
on: workflow_dispatch
permissions:
  contents: read
jobs:
  demo:
    runs-on: ubuntu-latest
    steps:
      - name: Create and mask a fake value
        run: |
          value="demo-$(openssl rand -hex 8)"
          echo "::add-mask::$value"
          echo "Plain: $value"
          echo "Encoded: $(printf '%s' "$value" | base64)"
```

2. Commit it, then open **Actions > mask-demo > Run workflow**.
3. Open the run log. The `Plain:` line shows `***`. The `Encoded:` line shows readable base64 text, because masking matches only the exact string.
4. Clean up: delete `mask-demo.yml` and commit the change.

## Common mistakes

- Storing a long-lived cloud key in GitHub just to reach the secrets manager, instead of using OIDC.
- Forgetting `id-token: write`, so the token request fails.
- Giving the role read access to every secret, rather than only the ones the job needs.
- Echoing a fetched value in a custom script before running `::add-mask::`.
- Writing the secret to a file that is later uploaded as an artifact.

## Key terms

- **Secrets manager**: a service that stores secrets centrally, controls access and logs reads.
- **OIDC (OpenID Connect)**: lets a job prove its identity with a short-lived signed token instead of a stored key.
- **Trust policy**: the rule on the cloud or Vault side that says which token claims may sign in.
- **Masking**: replacing a registered secret value with `***` in workflow logs.
- **Rotation**: replacing a secret's value with a new one on a schedule or after a risk.
