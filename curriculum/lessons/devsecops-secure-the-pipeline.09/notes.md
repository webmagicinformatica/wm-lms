# Tight trust policies: subject claims, audiences and the any-repo mistake

Your deploy role no longer needs a stored access key. A workflow asks GitHub for a short-lived OIDC token, sends it to the cloud, and gets temporary credentials back. That leaves one question: which workflows can get in?

The answer sits in a few lines of the role's trust policy. Those lines decide whether only one environment of one repository can use the role, or nearly anyone on GitHub.

Think of a hotel key card. A good one opens one room on one floor, not every room in the building. A trust policy should work the same way.

## What the cloud actually checks

A job with `permissions: id-token: write` can request an OIDC token from GitHub. OIDC (OpenID Connect) is a standard way for one system to prove an identity to another. The token is a signed JSON document, and its fields are called **claims**. Here is a shortened, decoded example:

```json
{
  "iss": "https://token.actions.githubusercontent.com",
  "aud": "sts.amazonaws.com",
  "sub": "repo:my-org/octo-app:environment:production",
  "repository": "my-org/octo-app",
  "environment": "production",
  "ref": "refs/heads/main",
  "job_workflow_ref": "my-org/octo-app/.github/workflows/deploy.yml@refs/heads/main"
}
```

| Claim | What it says |
|---|---|
| `iss` | Issuer. It tells the cloud that GitHub signed the token |
| `aud` | Audience: who the token is for. The AWS credentials action requests `sts.amazonaws.com`. The usual Azure value is `api://AzureADTokenExchange` |
| `sub` | Subject: the repository plus the context (environment, branch, tag or pull request) |
| `repository` | The `owner/name` of the repository |
| `environment` | The environment the job uses, if it uses one |
| `job_workflow_ref` | The workflow file that defines the job, with its ref. With a reusable workflow, it names the called workflow |

The cloud checks the signature first. Then it compares the claims with your trust conditions. If they match, the job gets short-lived credentials. If not, it is refused. Trust rules most often match on `aud` and `sub`, so the subject carries most of the weight.

## How the default subject is built

| Job context | Default `sub` |
|---|---|
| Job uses an environment | `repo:my-org/octo-app:environment:production` |
| Push to a branch | `repo:my-org/octo-app:ref:refs/heads/main` |
| Push of a tag | `repo:my-org/octo-app:ref:refs/tags/v1.0.0` |
| Pull request | `repo:my-org/octo-app:pull_request` |

Look at the first row. When a job names an environment, the subject uses the environment and no longer contains the branch.

## The any-repo mistake

The audience identifies the cloud, not your repository. Every workflow that talks to AWS asks for the same audience. So a trust policy has a serious gap if it checks only `aud`, or matches `sub` with `StringLike` and `*` or `repo:*`. A workflow in any repository on GitHub could then assume your role, even one an attacker creates. All the attacker needs is the role ARN, and role ARNs often appear in public workflow files.

A pattern like `repo:my-org/*` is narrower. But it still trusts every repository in your organization, including test repositories with weak reviews. Use `StringEquals` with the full subject. Keep `StringLike` for a narrow pattern you can justify.

## Pin to an environment, not just a branch

Pinning to `ref:refs/heads/main` is better than a wildcard. Still, anyone who can get code onto `main`, or run a workflow there, gets a matching token. An environment adds controls: required reviewers, and rules for which branches and tags may deploy. On private repositories, availability depends on your plan, so check the current documentation.

A job that names an environment only starts after those protection rules pass. So a token whose subject names `production` has been through them.

## Worked example: one role, one repository, one environment

An AWS trust policy that only the `production` environment of `my-org/octo-app` can use:

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "repo:my-org/octo-app:environment:production"
      }
    }
  }]
}
```

Microsoft Entra ID does the same check with a **federated credential**. You add it to an app registration (**Certificates & secrets > Federated credentials > Add credential**) or to a user-assigned managed identity (**Settings > Federated credentials**), and choose the GitHub Actions scenario. The values:

- Issuer: `https://token.actions.githubusercontent.com`
- Subject identifier: `repo:my-org/octo-app:environment:production`. The portal builds it from the organization, repository, entity type **Environment** and the environment name.
- Audience: `api://AzureADTokenExchange`

A standard federated credential compares the subject as an exact string, so each environment or branch needs its own credential. Entra also has a pattern-matching variant. Check the current documentation for its status before you rely on it.

## Customizing the subject claim

The default subject names the repository and the context, but not which workflow file ran. You can change the format with the GitHub REST API. An organization-level setting applies to all repositories. A repository-level setting applies to one repository. You need admin rights.

```bash
gh api --method PUT \
  repos/my-org/octo-app/actions/oidc/customization/sub \
  -F use_default=false \
  -f 'include_claim_keys[]=repo' \
  -f 'include_claim_keys[]=context' \
  -f 'include_claim_keys[]=job_workflow_ref'

gh api repos/my-org/octo-app/actions/oidc/customization/sub
```

The second command returns the setting as JSON, with `use_default` set to false and your claim keys listed. New tokens then carry a subject like `repo:my-org/octo-app:environment:production:job_workflow_ref:my-org/octo-app/.github/workflows/deploy.yml@refs/heads/main`. For an organization, use the path `orgs/my-org/actions/oidc/customization/sub` with only `include_claim_keys`.

Change the format and the trust policies together. Otherwise every role assumption for that repository fails. Adding ID claims such as `repository_owner_id` also protects you if a deleted repository or organization name is later created again by someone else.

## Test the policy by trying to break it

A working deploy proves only that the right job gets in. Also try the cases that should fail:

1. A job in the same repository without the environment: expect an access denied error.
2. A workflow in another repository that points at the same role: denied.
3. A run triggered by a pull request: denied.
4. The production job: succeeds.

If anything else gets in, the policy is too loose. To find the exact subject, print the decoded claims, never the raw token.

## Try it

You need only your GitHub fork. No cloud account is required.

1. In your fork, open **Settings > Environments > New environment**. Name: `production`. Select **Configure environment**.
2. Create `.github/workflows/show-oidc-claims.yml` with the content below and commit it to `main`.

```yaml
name: show-oidc-claims
on: workflow_dispatch
permissions:
  contents: read
  id-token: write
jobs:
  no-environment:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/github-script@v7
        with:
          script: |
            const token = await core.getIDToken('sts.amazonaws.com');
            const c = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
            core.info(JSON.stringify({ sub: c.sub, aud: c.aud, repository: c.repository, environment: c.environment, job_workflow_ref: c.job_workflow_ref }, null, 2));
  with-environment:
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/github-script@v7
        with:
          script: |
            const token = await core.getIDToken('sts.amazonaws.com');
            const c = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
            core.info(JSON.stringify({ sub: c.sub, aud: c.aud, repository: c.repository, environment: c.environment, job_workflow_ref: c.job_workflow_ref }, null, 2));
```

3. Open the **Actions** tab, select **show-oidc-claims**, then **Run workflow**.
4. Open each job's log. In `no-environment`, the `sub` ends with `ref:refs/heads/main` and there is no `environment` field. In `with-environment`, the `sub` ends with `environment:production`.
5. Write the exact AWS `sub` condition and Entra subject identifier that would trust only the second job.
6. Clean up: delete the workflow file. Keep the `production` environment if you plan to do the keyless AWS lab. Otherwise delete it in **Settings > Environments**.

In real workflows, pin actions to a full commit SHA, as covered when we look at hardening workflows.

## Common mistakes

- Checking only `aud`. The audience is the same for every workflow that talks to that cloud.
- Using `StringLike` with `repo:*` or `repo:my-org/*` for a production role.
- Pinning a policy to a branch, then adding an environment to the job. The subject changes and access is denied.
- Customizing the subject format without updating every trust policy at the same time.
- Printing the raw token to logs while debugging. Print decoded claims instead.

## Key terms

- **OIDC token**: a short-lived, signed JSON document that GitHub issues to a job to prove its identity.
- **Claim**: one field in the token, such as `sub` or `aud`.
- **Subject (`sub`)**: the claim that names the repository and the context of the job.
- **Audience (`aud`)**: the claim that says which service the token is meant for.
- **Trust policy**: the AWS IAM policy on a role that says who may assume it.
- **Federated credential**: the Entra ID setting that trusts tokens from an external issuer with a given subject.
- **`job_workflow_ref`**: the claim that names the workflow file and ref that defined the job.
