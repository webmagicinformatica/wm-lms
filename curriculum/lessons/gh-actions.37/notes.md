# Secrets and variables at repo, environment and org level

A workflow needs an API key to deploy. If you paste the key into the YAML file, everyone who can read the repository can read the key. It also stays in the Git history after you delete it. GitHub Actions gives you a better place: encrypted secrets, stored by GitHub and handed to a job only when it runs. Here you will see where secrets can live, which copy wins when names clash, and what masking does and does not protect.

## Secrets and configuration variables

A **secret** is an encrypted value that GitHub stores for you. You read it in a workflow with the `secrets` context, for example `${{ secrets.DEPLOY_API_KEY }}`, never from a file in the repository. GitHub masks secrets in run logs.

A **configuration variable** is a plain-text value that you read with the `vars` context, for example `${{ vars.DEPLOY_URL }}`. Use it for values that are not sensitive, such as URLs, region names or feature switches. Variables are never masked.

You can create both at the same three levels.

## The three levels

| Level | Where you create it | Who can read it |
|---|---|---|
| Organization | Org **Settings > Secrets and variables > Actions** | Repositories its access policy allows |
| Repository | Repo **Settings > Secrets and variables > Actions** | Any workflow in that repository |
| Environment | Repo **Settings > Environments >** (environment name) | Only jobs that target that environment |

## Precedence: which value wins

If the same name exists at more than one level, the lowest, most specific level wins:

1. Environment secret
2. Repository secret
3. Organization secret

So when an organization and a repository both have `DEPLOY_API_KEY`, the job receives the repository value. If the job also targets an environment that has a `DEPLOY_API_KEY`, the environment value wins over both. Configuration variables follow the same rule.

This lets a platform team set a default at the organization level, while one repository or one environment overrides it.

## Scoping organization secrets

An organization secret has an access policy:

- **All repositories**
- **Private repositories** (private and internal ones)
- **Selected repositories**: only the repositories you list

Selected repositories is usually the right choice. A new repository gets nothing until you add it, so a leak in one place exposes less. What your plan allows for organization secrets and environments in private repositories can differ, so check the current documentation for your plan.

## Environment secrets

An environment, such as `staging` or `production`, can hold its own secrets. A job reads them only if it says `environment: <name>`, and only after the environment's protection rules pass, for example after a required reviewer approves the run. That makes environments the right home for production credentials.

## Masking: what it covers and what it does not

Wherever a secret's exact value appears in the log output, GitHub shows `***` instead. Masking is only a search and replace on log text:

- A file you write and upload as an artifact keeps the real value.
- A transformed copy (base64, URL-encoded, split across lines) does not match, so it can appear in the log.
- Structured values such as JSON may not be masked reliably. Store each field as its own secret.
- Configuration variables are never masked.

If a step creates a derived value from a secret, register it with the `add-mask` workflow command before anything prints it:

```bash
TOKEN_B64=$(printf '%s' "$API_KEY" | base64 -w 0)
echo "::add-mask::$TOKEN_B64"
```

## Other rules worth knowing

- Names may contain only letters, digits and underscores. They must not start with a digit or with `GITHUB_`, and they are not case sensitive.
- You cannot reference `secrets` directly in an `if:` condition. Map the secret into `env:` and test the environment variable instead.
- Workflows triggered by pull requests from forks do not receive your secrets (the `GITHUB_TOKEN` is the exception).
- There are limits on how many secrets you can store and how large each one can be. Check the current documentation for the numbers.

## Worked example

```yaml
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: Call the deploy API
        env:
          API_KEY: ${{ secrets.DEPLOY_API_KEY }}
          API_URL: ${{ vars.DEPLOY_URL }}
        run: |
          curl --fail -sS -X POST \
            -H "Authorization: Bearer $API_KEY" \
            "$API_URL/deploy"
```

- `environment: production` lets the job read the `production` environment's secrets, and its protection rules apply first.
- The step maps the secret into an environment variable called `API_KEY`, then the shell uses it. Setting it with `env:` at step level means only that step sees the value.
- `DEPLOY_URL` (for example `https://api.example.com`) is a configuration variable, because it is not sensitive.

## Managing secrets with gh and the REST API

```bash
# Repository secret (prompts for the value)
gh secret set DEPLOY_API_KEY --repo my-org/octo-app

# Environment secret
gh secret set DEPLOY_API_KEY --repo my-org/octo-app --env production

# Organization secret for selected repositories
gh secret set DEPLOY_API_KEY --org my-org --visibility selected --repos octo-app,octo-web

# Non-secret configuration variable
gh variable set DEPLOY_URL --repo my-org/octo-app --body "https://api.example.com"

# List secret names (never values)
gh secret list --repo my-org/octo-app
```

When you leave out `--body`, `gh secret set` prompts for the value, so it never lands in your shell history. Variables can take the value straight on the command line because they are not secret.

Under the hood, `gh` uses the REST API. A secret must be encrypted with the repository's (or organization's) public key, using a libsodium sealed box, before you send it:

- `GET /repos/{owner}/{repo}/actions/secrets/public-key` returns the key and its `key_id`.
- `PUT /repos/{owner}/{repo}/actions/secrets/{secret_name}` takes `encrypted_value` and `key_id`.
- `PUT /orgs/{org}/actions/secrets/{secret_name}` also takes `visibility` and `selected_repository_ids`.
- `PUT /repos/{owner}/{repo}/environments/{environment_name}/secrets/{secret_name}` sets an environment secret.

The API never returns a secret's value, only its name and metadata such as dates.

## Try it

Use a public test repository, because some plans limit environments in private repositories. The values below are fake and harmless.

1. Create a public repository named `secrets-demo` with a README.
2. Go to **Settings > Secrets and variables > Actions > New repository secret**. Name: `DEMO_TOKEN`. Secret: `repo-value-1234`. Select **Add secret**.
3. Go to **Settings > Environments > New environment**. Name: `staging`. Select **Configure environment**, then under **Environment secrets** select **Add environment secret**. Name: `DEMO_TOKEN`. Value: `env-value`.
4. Add the file `.github/workflows/secret-demo.yml`:

```yaml
name: Secret precedence demo
on: workflow_dispatch
jobs:
  repo-level:
    runs-on: ubuntu-latest
    steps:
      - name: Show which value arrived
        env:
          DEMO_TOKEN: ${{ secrets.DEMO_TOKEN }}
        run: echo "Length of DEMO_TOKEN is ${#DEMO_TOKEN}"
  env-level:
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - name: Show which value arrived
        env:
          DEMO_TOKEN: ${{ secrets.DEMO_TOKEN }}
        run: echo "Length of DEMO_TOKEN is ${#DEMO_TOKEN}"
```

5. Open **Actions > Secret precedence demo > Run workflow**.
6. Open each job's log. `repo-level` prints a length of 15 (the repository value). `env-level` prints 9 (the environment value wins).
7. Clean up: delete the repository (**Settings > General > Delete this repository**), or delete the workflow file, the secret and the `staging` environment.

## Exam tips

- Precedence: environment beats repository, and repository beats organization. Variables follow the same rule.
- For least exposure, give an organization secret the **Selected repositories** policy (`--visibility selected --repos ...` in `gh`).
- Environment secrets reach only jobs that set `environment:`, and only after protection rules such as required reviewers pass.
- Masking covers exact values in logs only. Use `::add-mask::` for derived values; `vars` are never masked.
- Through the REST API, secrets are encrypted with a public key first, and values can never be read back.

## Key terms

- **Secret**: an encrypted value read with the `secrets` context and masked in logs.
- **Configuration variable**: a plain-text value read with the `vars` context.
- **Environment**: a named deployment target with its own secrets, variables and protection rules.
- **Access policy**: the setting that decides which repositories can use an organization secret.
- **Masking**: replacing a secret's exact value with `***` in log output.
- **Precedence**: the rule that the most specific level wins when names clash.
