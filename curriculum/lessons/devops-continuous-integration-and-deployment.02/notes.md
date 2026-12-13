# Capstone brief: from commit to production

A teammate opens a pull request on Monday. By Friday the change is live. Between those two moments, something has to prove several things: the code is clean, the tests pass, the infrastructure change is safe, the right person approved the deploy, and the running image is the one your pipeline built. The capstone is where you build that proof for the sample app, a small Node.js API with tests.

This brief describes the finished pipeline, what each stage must prove, and how you will show your evidence. It does not give you the solution. Plan your own design first. The reference solution comes afterwards.

## What you will build

By the end, one commit can travel all the way to production. Nobody copies files or keys by hand.

- **Pull request checks**: lint, tests against a real Postgres database, and a small matrix.
- **Image to GHCR**: on merge, the app is built into a container image. The image is pushed to GitHub Container Registry (GHCR) and tagged with the commit SHA.
- **Terraform plan in the PR**: infrastructure changes appear as a plan comment that reviewers can read. The apply waits behind an environment.
- **OIDC deploy with an approval**: the deploy job signs in to Azure with OpenID Connect (OIDC), so no cloud secret is stored. A required reviewer must approve the deploy.
- **Attestation**: the build gets a signed provenance record that anyone can verify. Provenance means a record of where and how the build was made.
- **Release on a tag**: pushing a version tag such as `v1.0.0` creates a GitHub Release with generated notes.

## What each stage must prove

Each stage answers one question. If you can't point to the evidence, the stage isn't done.

| Stage | Runs on | Must prove |
|---|---|---|
| Lint | pull request | The code follows the project's style rules |
| Tests with Postgres | pull request | The API works against a real database, started as a service container |
| Matrix | pull request | The tests pass on every version in the matrix |
| Terraform plan | pull request | Reviewers can see the infrastructure change before it happens |
| Image to GHCR | push to `main` | The exact merged commit is built and stored, tagged with its SHA |
| Terraform apply | push to `main` | The change is applied only when the environment's rules allow it |
| OIDC deploy | push to `main` | Production gets the new version, with an approval and no stored keys |
| Attestation | push to `main` | The image's provenance passes `gh attestation verify` |
| Release | push of a `v*` tag | A release exists with generated notes |

## How the stages fit together

Two ideas hold the pipeline together.

**Triggers decide what runs.** Pull request checks run on `pull_request`. Delivery runs on `push` to `main`. Releases run on `push` of tags that match `v*`. Keep anything that needs secrets or write access off the pull request path. A pull request from a fork gets a read-only token and no secrets.

**`needs` decides the order.** Lint and tests can run in parallel. The image build needs both. The deploy needs the image. If a job fails, the jobs that need it are skipped, so a broken test can never reach production.

## Permissions, job by job

Set `contents: read` at the top of the workflow. Then grant more only to the job that needs it.

| Job | Extra permissions |
|---|---|
| Terraform plan comment | `pull-requests: write` |
| Push image to GHCR | `packages: write` |
| Attest the build | `id-token: write` and `attestations: write`, plus `packages: write` when the attestation is pushed to the registry |
| OIDC deploy | `id-token: write` |
| Create a release | `contents: write` |

Action requirements can change, so check each action's README for its current list.

## Worked example: the pipeline skeleton

Before you add real tools, sketch the shape with placeholder steps. This complete workflow runs as written. It shows which jobs run for each event.

```yaml
name: Capstone skeleton

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
    tags: ['v*']

permissions:
  contents: read

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - run: echo "lint goes here"

  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "tests with Postgres and a matrix go here"

  plan:
    if: github.event_name == 'pull_request'
    runs-on: ubuntu-latest
    steps:
      - run: echo "terraform plan and a PR comment go here"

  build-image:
    if: github.event_name == 'push'
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps:
      - run: echo "build, push to GHCR and attest go here"

  deploy:
    needs: build-image
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    permissions:
      id-token: write
      contents: read
    steps:
      - run: echo "OIDC login and deploy go here"

  release:
    needs: build-image
    if: startsWith(github.ref, 'refs/tags/v')
    runs-on: ubuntu-latest
    steps:
      - run: echo "gh release create with generated notes goes here"
```

What happens for each event:

- **Pull request to `main`**: `lint`, `test` and `plan` run. `build-image` is skipped by its `if:`, so `deploy` and `release` are skipped too.
- **Push to `main`** (a merge): `lint` and `test` run, then `build-image`, then `deploy`. `plan` and `release` are skipped.
- **Push of tag `v1.0.0`**: `lint`, `test` and `build-image` run, then `release`. `deploy` is skipped because the ref is a tag, not `main`.

Later you replace each `echo` with the real steps: `actions/setup-node`, a Postgres `services:` block, `docker/build-push-action`, `azure/login`, `actions/attest-build-provenance` and `gh release create --generate-notes`. The apply job joins the push path, gated by its own environment. You may also split the pipeline into several workflow files, for example one for pull requests, one for delivery and one for releases. Either way works, as long as the triggers and `needs` express the same order.

## Evidence for the checklist

The capstone repository has a 12-item pass/fail checklist. For each item you tick, add evidence: a link to the run that proves it, or a screenshot. Useful evidence includes:

- the run graph for a pull request and for a merge
- the plan comment on the pull request
- the package page in GHCR showing the SHA tag
- the approval on the deploy run page
- the output of `gh attestation verify`
- the release page with its generated notes

## Try it

1. Create a new repository. Name: `capstone-skeleton`. Visibility: **Public**. Tick **Add a README file**.
2. Add the file `.github/workflows/pipeline.yml` with the skeleton above and commit it to `main`. Open the **Actions** tab. Check that `deploy` ran and `plan` and `release` were skipped.
3. Create a branch, edit the README and open a pull request to `main`. Compare its job graph with the push run.
4. Push a version tag from a terminal or a Codespace:

```bash
git clone https://github.com/<your-user>/capstone-skeleton.git
cd capstone-skeleton
git tag v0.1.0
git push origin v0.1.0
```

   A new run starts. `release` runs and `deploy` is skipped.
5. Clean up: open **Settings > General**, scroll to **Danger Zone** and choose **Delete this repository**.

## Common mistakes

- Running the image push or the deploy on `pull_request`. Fork pull requests get no secrets, and you would publish code nobody has reviewed.
- Forgetting `needs`, so the deploy runs at the same time as the tests.
- Granting broad write permissions at the top of the workflow instead of per job.
- Storing an Azure client secret instead of using OIDC with a federated credential tied to the `production` environment.
- Tagging the image only as `latest`, so you can't tell which commit is running.
- Leaving the Azure resource group and app registration in place after the capstone.

## Key terms

- **Capstone**: a final project that combines everything you have learned.
- **GHCR**: GitHub Container Registry, where your container images are stored.
- **OIDC**: OpenID Connect, which lets a job get short-lived cloud access without a stored key.
- **Environment**: a named deployment target with rules such as required reviewers.
- **Attestation**: a signed record of a build's provenance that you can verify.
- **Required reviewer**: a person who must approve a job before it can use an environment.
