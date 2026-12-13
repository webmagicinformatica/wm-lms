# Capstone walk-through: the reference solution

Your capstone pipeline is green. That proves it works today. It does not prove that it is safe, cheap to run, or easy for a colleague to change. This walk-through goes through the reference solution file by file. For each trigger, permission and gate, it explains why it is there, so you can compare it with your own pipeline and defend every choice you made.

## The four workflow files

The reference keeps one purpose per file in `.github/workflows/`. Small files have simple triggers, and a red run points straight at the stage that broke.

| File | Trigger | What it does |
|---|---|---|
| `ci.yml` | `pull_request` to `main` | Lint, tests against a Postgres service container, a small Node.js matrix |
| `infra.yml` | `pull_request` and `push` to `main`, paths `infra/**` | Terraform plan as a pull request comment, then apply after merge behind an environment |
| `deploy.yml` | `push` to `main` | Build the image, push it to GitHub Container Registry (GHCR) with the commit SHA tag, attest it, deploy to Azure App Service |
| `release.yml` | `push` of tags matching `v*` | Create a GitHub Release with generated notes |

## How one change flows

1. You open a pull request. `ci.yml` runs. If files under `infra/` changed, `infra.yml` posts a Terraform plan as a comment.
2. A repository ruleset requires the CI checks before merge. Because `main` only receives tested code, `deploy.yml` does not run the tests again.
3. The merge is a push to `main`. The build job pushes `ghcr.io/my-org/octo-app:<commit SHA>` and attests it. The deploy job then waits for a reviewer.
4. Later, you push a tag such as `v1.2.0`, and `release.yml` creates the release.

## Why each trigger

- **CI on `pull_request`, with no path filter.** When a path filter skips a workflow, its checks stay in a Pending state. If those checks are required, a docs-only pull request can never merge. So the required workflow always runs.
- **CI cancels older runs.** `concurrency` with `group: ci-${{ github.ref }}` and `cancel-in-progress: true` stops the old run when you push again to the same pull request.
- **Never `pull_request_target` for CI or plan.** A pull request from a fork gets a read-only token and no secrets, and that is what you want. `pull_request_target` combined with checking out the pull request's code would give untrusted code a write token and your secrets.
- **Plan on pull requests, apply on merge.** Reviewers see the infrastructure change before it happens. The path filter is fine here because the plan is not a required check.
- **Images and deploys only on `push` to `main`.** Untested code, and code from forks, never reaches the registry.
- **Releases only on `v*` tags.** An ordinary branch push cannot create a release.

## Why each permission

The top of every file sets `contents: read`. Job-level `permissions` replace the top-level set, and any scope a job does not list becomes `none`. That is why each job repeats `contents: read`.

| Job | Permissions | Why |
|---|---|---|
| lint, test, matrix | `contents: read` | Check out the code |
| plan | `contents: read`, `pull-requests: write`, `id-token: write` | Comment the plan, log in to Azure with OIDC |
| apply | `contents: read`, `id-token: write` | Log in to Azure with OIDC |
| build | `contents: read`, `packages: write`, `id-token: write`, `attestations: write` | Push to GHCR, sign the provenance attestation |
| deploy | `contents: read`, `id-token: write` | `azure/login` with OIDC |
| release | `contents: write` | Create the release |

## The gates on production

- **Required reviewer.** The `production` environment lists you as a required reviewer, so the deploy job pauses on the run page until someone approves it.
- **An environment-bound OIDC subject.** In Microsoft Entra ID, the federated credential's subject is `repo:my-org/octo-app:environment:production`. When a job uses an environment, its token's subject names the environment, not the branch. The plan job runs on `pull_request` with no environment, so it needs its own credential with the subject `repo:my-org/octo-app:pull_request`.
- **IDs as variables.** The client, tenant and subscription IDs are stored as variables, not secrets. They identify the app. They are not credentials.
- **Attestation.** The build job attests the image digest, and the deploy uses the same SHA tag, so `gh attestation verify` can prove which workflow built what is running.
- **Deploys queue.** `concurrency: deploy-production` with `cancel-in-progress: false` means a newer deploy waits instead of stopping one halfway through.

The reference also makes the GHCR package public, as in the container lab, so App Service can pull the image without registry credentials.

## Worked example: `deploy.yml`

The reference pins every third-party action to a full commit SHA, with Dependabot keeping the pins updated. Major tags are shown here so the file is easier to read.

```yaml
name: deploy
on:
  push:
    branches: [main]
permissions:
  contents: read
concurrency:
  group: deploy-production
  cancel-in-progress: false
jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      id-token: write
      attestations: write
    steps:
      - uses: actions/checkout@v5
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - id: push
        uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ghcr.io/my-org/octo-app:${{ github.sha }}
      - uses: actions/attest-build-provenance@v3
        with:
          subject-name: ghcr.io/my-org/octo-app
          subject-digest: ${{ steps.push.outputs.digest }}
          push-to-registry: true
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: azure/login@v2
        with:
          client-id: ${{ vars.AZURE_CLIENT_ID }}
          tenant-id: ${{ vars.AZURE_TENANT_ID }}
          subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
      - uses: azure/webapps-deploy@v3
        with:
          app-name: octo-app
          images: ghcr.io/my-org/octo-app:${{ github.sha }}
```

The release workflow is short:

```yaml
name: release
on:
  push:
    tags: ['v*']
permissions:
  contents: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - run: gh release create "$GITHUB_REF_NAME" --repo "$GITHUB_REPOSITORY" --generate-notes
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

## Try it

1. In your capstone repository, open `.github/workflows/` and write down the `on:` block of each file next to the trigger table above.
2. In a Codespace on that repository, run `grep -n -A5 "permissions:" .github/workflows/*.yml`. Each job should list only the scopes in the permissions table.
3. In the Azure portal, go to **Microsoft Entra ID > App registrations >** your app **> Certificates & secrets > Federated credentials**. Check that the subject names the `production` environment.
4. In GitHub, open **Settings > Environments > production** and confirm that **Required reviewers** is set.
5. Replace `my-org` and run `gh attestation verify oci://ghcr.io/my-org/octo-app:$(git rev-parse HEAD) --owner my-org` on a commit that was deployed. The output should report a successful verification and name the workflow that built the image.
6. Clean up: these steps create nothing. When you finish the capstone, delete the Azure resource group and the app registration, remove any self-hosted runner, and stop your Codespace.

## Common mistakes

- `permissions: write-all` at the top of the file instead of scopes per job.
- Pushing images on pull requests instead of only after merge.
- Tagging only `latest`. With the commit SHA tag you know exactly what runs, and you can roll back by deploying an older tag.
- A path filter on a required check, leaving docs-only pull requests stuck as pending.
- A missing `id-token: write`, so `azure/login` cannot get a token.
- A federated subject that names `main` while the job uses an environment, so Azure finds no matching credential.

## Key terms

- **Required check**: a status check a ruleset demands before a pull request can merge.
- **Federated credential subject**: the claim Entra ID matches against the GitHub OIDC token, such as a branch, environment or pull request.
- **Attestation**: a signed statement of how and where an artifact was built.
- **Image digest**: the content hash that uniquely identifies one image.
