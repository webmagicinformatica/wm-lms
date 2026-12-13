# GITHUB_TOKEN vs personal access tokens, and least-privilege permissions

Imagine a workflow that only runs your tests. One of its steps uses a third-party action, and one day that action is compromised. What can it do to your repository? The answer depends on one thing: the permissions of the token that the job holds.

This page covers three things:

- the token GitHub Actions gives every job
- how to cut that token's rights down to what the job needs
- what to use when a job must reach another repository

## The GITHUB_TOKEN

At the start of every job, GitHub creates a fresh token called `GITHUB_TOKEN`. It is an installation access token for a GitHub App that GitHub installs on your repository for Actions.

- **Per job.** Each job gets its own token. Two jobs in the same run never share one.
- **Short-lived.** The token expires when the job finishes, or after a maximum of 24 hours.
- **One repository.** It can only act on the repository that contains the workflow. It cannot push to another repository, even one in the same organization.
- **No setup.** You don't create or store it. You read it as `${{ secrets.GITHUB_TOKEN }}` or `${{ github.token }}`.

Many actions, such as `actions/checkout`, use the token automatically. In your own `run:` steps, you pass it in yourself, usually through an environment variable such as `GH_TOKEN` for the `gh` CLI.

To see what a job's token was allowed to do, open the run, expand the **Set up job** step and read the **GITHUB_TOKEN Permissions** list.

## The default: read-only

A repository, an organization and an enterprise each have a default for the token at **Settings > Actions > General > Workflow permissions**. There are two choices:

- **Read repository contents and packages permissions** (read-only)
- **Read and write permissions**

Newer repositories and organizations start with read-only. Older ones may still be set to read and write, so check yours. An organization or enterprise can set read-only and stop repositories from changing it. The same page has a separate checkbox that lets GitHub Actions create and approve pull requests. Leave it off unless you need it.

A workflow triggered by a pull request from a fork gets a read-only token, whatever the default.

## The permissions block

The default is only a starting point. The `permissions:` key in the workflow file sets the token's rights exactly. You can put it at the top of the file, for every job, or inside a job, for that job only.

The rules:

- As soon as you list any permission, every permission you don't list is set to `none`. The `metadata` permission always stays at read.
- A job-level block **replaces** the workflow-level block for that job. It does not add to it.
- `permissions: {}` removes all permissions. `read-all` and `write-all` are shortcuts; avoid `write-all`.
- Each scope takes `read`, `write` or `none`. `write` includes `read`.

Some common scopes:

| Scope | What `write` allows (examples) |
|---|---|
| `contents` | Push commits, create tags and releases |
| `pull-requests` | Comment on, label or review pull requests |
| `issues` | Create and comment on issues |
| `packages` | Push images to GitHub Packages and Container Registry |
| `id-token` | Request an OIDC token to log in to a cloud |
| `actions` | Manage runs, caches and artifacts through the API |

For the full list, check the current GitHub Actions documentation on `permissions`.

A good pattern is `contents: read` at the top of the file, then raise only the jobs that need more.

## When the GITHUB_TOKEN is not enough

Two cases come up often:

1. **Another repository.** The token only works on its own repository. Pushing generated docs to a separate repository, or opening a pull request in another one, needs a different credential.
2. **Starting another workflow.** Events caused by the `GITHUB_TOKEN`, such as a push or a new pull request, don't start new workflow runs. This prevents accidental loops. `workflow_dispatch` and `repository_dispatch` are the exceptions. If a push from a job must trigger CI, use a different credential.

You have two good options:

| | Fine-grained personal access token | GitHub App |
|---|---|---|
| Belongs to | A user | The organization (an app, not a person) |
| Repository access | Repositories you pick | Repositories where the app is installed |
| Lifetime | Until the expiry date you set | A short-lived installation token, made per run |
| If the person leaves | Stops working | Keeps working |
| Good for | Personal projects | Team and organization automation |

Avoid classic personal access tokens. Their scopes are broad, and they can reach every repository the user can. Whichever credential you use, store it as a secret. An organization can also require approval before fine-grained tokens can access its repositories.

## Worked example

This release workflow keeps every job read-only except the one that writes:

```yaml
name: Release
on:
  push:
    tags: ['v*']

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm ci && npm test

  release:
    needs: test
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - run: gh release create "$GITHUB_REF_NAME" --generate-notes
        env:
          GH_TOKEN: ${{ github.token }}
          GH_REPO: ${{ github.repository }}
```

- The `test` job has no block of its own, so it inherits `contents: read`. A compromised action there can read the code but cannot change it.
- The `release` job raises `contents` to `write`, for that job only, because creating a release needs it.

When a job must write to another repository, a GitHub App token is the usual choice. Store the app's ID as a variable and its private key as a secret:

```yaml
    steps:
      - id: app-token
        uses: actions/create-github-app-token@v2
        with:
          app-id: ${{ vars.APP_ID }}
          private-key: ${{ secrets.APP_PRIVATE_KEY }}
          owner: my-org
          repositories: octo-docs
      - uses: actions/checkout@v5
        with:
          repository: my-org/octo-docs
          token: ${{ steps.app-token.outputs.token }}
```

## Try it

1. Create a new repository named `token-lab` with Issues turned on.
2. Add `.github/workflows/token-test.yml`:

```yaml
name: Token test
on: workflow_dispatch
permissions:
  contents: read
jobs:
  open-issue:
    runs-on: ubuntu-latest
    steps:
      - run: gh issue create --title "Token test" --body "Created by a workflow"
        env:
          GH_TOKEN: ${{ github.token }}
          GH_REPO: ${{ github.repository }}
```

3. Go to **Actions > Token test > Run workflow**. The run fails with an error that includes `Resource not accessible by integration`.
4. Open the job, expand **Set up job** and read the **GITHUB_TOKEN Permissions** list. You should see only Contents and Metadata, both read.
5. Add `issues: write` under `permissions:`, commit and run it again. The run passes and a new issue appears.
6. Clean up: close the issue, then delete the repository at **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- The `GITHUB_TOKEN` is created per job, expires when the job ends (24 hours at most) and works only on its own repository.
- Listing any permission sets every unlisted one to `none`; `permissions: {}` removes them all.
- A job-level `permissions` block replaces the workflow-level block for that job.
- To cross repositories, prefer a GitHub App installation token, or a fine-grained personal access token; avoid classic tokens.
- Pushes and pull requests made with the `GITHUB_TOKEN` don't trigger new runs, except `workflow_dispatch` and `repository_dispatch`.

## Key terms

- **GITHUB_TOKEN**: the automatic, per-job token for the workflow's own repository.
- **Least privilege**: giving a job only the permissions it needs.
- **`permissions:` block**: workflow or job setting that fixes the token's scopes.
- **Fine-grained personal access token**: a user-owned token limited to chosen repositories, permissions and an expiry date.
- **GitHub App installation token**: a short-lived token an app issues for the repositories it is installed on.
