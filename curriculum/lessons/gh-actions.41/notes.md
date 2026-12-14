# Environments, approvals and artifact attestations

Imagine a small change merged late on a Friday. Your pipeline deploys it to production a few minutes later, before anyone has looked at it. A week later, someone asks a harder question: can you prove the file running in production is the file your pipeline built?

GitHub Actions has two features for these two problems. **Environments** put rules in front of a deployment. **Artifact attestations** give each build a signed record of where it came from.

## What an environment is

An environment is a named deployment target in a repository, such as `staging` or `production`. You create and configure it under **Settings > Environments**. Each environment can have:

- **Deployment protection rules**: checks a job must pass before it is allowed to start.
- **Environment secrets** and **environment variables**, kept apart from the repository-level ones.

A job opts in with the `environment` key:

```yaml
deploy:
  runs-on: ubuntu-latest
  environment:
    name: production
    url: https://www.example.com
```

The short form `environment: production` also works. The optional `url` is shown on the run page next to the deployment.

Only jobs that name the environment are affected by its rules. If a job names an environment that does not exist yet, GitHub creates it with no protection rules. So a typo such as `prodcution` gives you an unprotected environment, and no error tells you.

## Protection rules

| Rule | What it does | Typical use |
|---|---|---|
| Required reviewers | Pauses the job until one of the listed people or teams approves | Human sign-off for production |
| Wait timer | Delays the job for a set number of minutes after it is triggered | Time to cancel a bad release |
| Deployment branches and tags | Limits which refs may deploy: **No restriction**, **Protected branches only**, or **Selected branches and tags** | Only `main`, or only tags matching `v*` |

A few details:

- One approval from the reviewer list is enough.
- The **Prevent self-review** option stops the person who triggered the run from approving it.
- You can allow administrators to bypass the rules.
- GitHub Apps can add custom deployment protection rules, for example a check against a monitoring tool.
- Maximum values (number of reviewers, longest wait timer) and which features you get in private repositories depend on GitHub's current limits and your plan. Check the current documentation.

## How an approval works

1. A push to `main` runs the build job.
2. The deploy job `needs` the build job and names `production`.
3. The deploy job does not start. The run page shows it as waiting for review, and the reviewers get a notification.
4. A reviewer opens the run, selects **Review deployments**, ticks the environment, adds an optional comment, and chooses **Approve and deploy** or **Reject**.
5. After approval, the job starts, receives the environment's secrets and deploys.

## Environment secrets

Environment secrets are stricter than repository secrets:

- Only jobs that reference the environment can read them.
- They are released only after the environment's protection rules pass.
- If an environment secret, a repository secret and an organization secret share a name, the environment secret wins.

That keeps a production deploy token out of reach of every test job. You can set one from the command line:

```bash
gh secret set DEPLOY_TOKEN --env production
```

The command prompts for the value and stores it on the `production` environment.

## Provenance, attestations and SLSA in one minute

**SLSA** (Supply-chain Levels for Software Artifacts, said "salsa") is an industry framework for supply chain safety. Its core idea: every artifact should come with **provenance**, a record of how it was built: which repository, which commit, which workflow and which runner. Higher SLSA levels make that record harder to fake. GitHub's documentation describes which level its attestations help you reach.

An **attestation** is provenance that has been signed, so anyone can check it later. GitHub signs attestations with short-lived certificates from Sigstore, so you manage no signing keys. Attestations are available for public repositories on all current plans; for private and internal repositories, check the documentation for your plan.

## Worked example

This workflow builds a file, attests it, and deploys it through a gated `production` environment.

```yaml
name: Build and deploy

on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
      attestations: write
    steps:
      - uses: actions/checkout@v5
      - run: mkdir -p dist && git archive -o dist/app.tar.gz HEAD
      - uses: actions/attest-build-provenance@v3
        with:
          subject-path: dist/app.tar.gz
      - uses: actions/upload-artifact@v4
        with:
          name: app
          path: dist/app.tar.gz

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: production
      url: https://www.example.com
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: app
      - run: test -n "$DEPLOY_TOKEN" && ls -l app.tar.gz && echo "Deploy step would run here"
        env:
          DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}
```

- `id-token: write` lets the job request an identity token used for signing.
- `attestations: write` lets it store the attestation with the repository.
- `subject-path` is the file being attested; the action records its digest.
- Check the action's README for its current major version and for inputs such as `subject-name` and `subject-digest`, used for container images.

To verify a file you downloaded, sign in with `gh auth login` and run:

```bash
gh attestation verify app.tar.gz --repo my-org/octo-app
```

The output says verification succeeded and shows the matching attestation, including the workflow that built the file. If the file was changed, the digest does not match and verification fails. You can use `--owner my-org` instead of `--repo` to accept any repository in the organization.

## Try it

Use a public test repository you own, so everything stays on the free plan.

1. Go to **Settings > Environments > New environment**. Name: `production`. Select **Configure environment**.
2. Tick **Required reviewers**, add yourself, leave **Prevent self-review** unticked, and select **Save protection rules**.
3. Under **Deployment branches and tags**, choose **Selected branches and tags**, then **Add deployment branch or tag rule**, Ref type **Branch**, Name pattern: `main`.
4. Under **Environment secrets**, select **Add environment secret**. Name: `DEPLOY_TOKEN`. Value: `not-a-real-token`.
5. Add the worked example as `.github/workflows/deploy.yml` and commit to `main`.
6. Open the run in the **Actions** tab. When the deploy job waits, select **Review deployments**, tick `production`, and select **Approve and deploy**.
7. Download the artifact and verify it: `gh run download <run-id> --name app --repo <you>/<repo>`, then `gh attestation verify app.tar.gz --repo <you>/<repo>`.
8. Clean up: delete the `production` environment under **Settings > Environments**, and delete the test repository if you created one for this.

## Exam tips

- A job uses an environment only if it sets `environment:`. Environment secrets reach it only after the protection rules pass.
- On a name clash, an environment secret overrides repository and organization secrets.
- Know the three built-in rules: required reviewers, wait timer, deployment branches and tags.
- Attesting needs `id-token: write` and `attestations: write` in the job's permissions.
- `gh attestation verify <file> --repo <owner>/<repo>` (or `--owner`) checks a build's provenance.

## Key terms

- **Environment**: a named deployment target with its own rules, secrets and variables.
- **Deployment protection rule**: a check a job must pass before it runs in an environment.
- **Required reviewer**: a person or team who must approve a waiting deployment.
- **Provenance**: a record of how, where and from what an artifact was built.
- **Artifact attestation**: signed provenance stored by GitHub and checked with `gh attestation verify`.
- **SLSA**: Supply-chain Levels for Software Artifacts, a framework of levels for supply chain safety.
