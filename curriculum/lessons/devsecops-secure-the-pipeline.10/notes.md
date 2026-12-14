# Auditing pipeline identities: CloudTrail, Entra sign-in logs and token permissions

A role called `octo-app-deploy` in your AWS account was used in the middle of the night. Was that your nightly workflow, a pull request from someone else, or a person with stolen access? Keyless access with OIDC (OpenID Connect) removes stored cloud keys. It does not remove the need to check what your pipeline identities actually do.

## What an audit of pipeline identities answers

An audit answers two questions:

- **Who used this identity?** You want the repository, the environment and, ideally, the single workflow run.
- **Does it hold more access than it uses?** Permissions that are never used add risk and give no benefit.

The evidence lives in two places: the cloud provider's logs, and the workflow files and run logs in GitHub.

## Tracing an AWS role back to a workflow run

When a job uses OIDC, it asks GitHub for a short-lived token. The token describes the repository, the environment and the workflow. The job sends that token to AWS STS (Security Token Service) in a call named `AssumeRoleWithWebIdentity`. CloudTrail records that call as a management event.

CloudTrail **Event history** keeps the last 90 days of management events for each Region at no extra charge. STS calls usually appear in the Region your workflow configured, so switch the console to that Region before you search.

The fields that matter in the event:

| Field | What it tells you |
|---|---|
| `eventName` | `AssumeRoleWithWebIdentity` |
| `userIdentity.type` | `WebIdentityUser`: a federated identity, not an IAM user |
| `userIdentity.userName` | The token's subject claim, for example `repo:my-org/octo-app:environment:production` |
| `requestParameters.roleArn` | The role that was assumed |
| `requestParameters.roleSessionName` | The session name the workflow asked for |
| `eventTime` | When it happened |

The subject tells you the repository and the environment, but not the run. The **session name** is your link to the run. Set it from the run id with the `role-session-name` input:

```yaml
- uses: aws-actions/configure-aws-credentials@v5
  with:
    role-to-assume: ${{ vars.AWS_ROLE_ARN }}
    aws-region: eu-west-1
    role-session-name: gh-${{ github.run_id }}
```

Pin the action to a full commit SHA, as described when we look at using Marketplace actions safely, and check the action's README for the current major version.

Every later call made with those credentials is logged with an identity that ends in the session name, for example `arn:aws:sts::111122223333:assumed-role/octo-app-deploy/gh-1234567890`. In Event history, the **User name** column shows that session name, so you can filter on it to list what the run did.

One limit: object-level S3 calls, such as listing a bucket's contents, are data events. They do not appear in Event history unless you create a trail that records data events, which can cost money.

## Workload identity sign-ins in Microsoft Entra ID

On Azure, a workflow that uses a federated credential signs in as an app registration (a service principal) or as a user-assigned managed identity in Microsoft Entra ID.

- In the Microsoft Entra admin center, open **Sign-in logs** (under Monitoring and health). Workflow sign-ins appear on the **Service principal sign-ins** tab, not with user sign-ins.
- If you federated a managed identity, look on the **Managed identity sign-ins** tab.
- Use the Azure **Activity log** to see what that identity changed in your subscription.

Log retention, and which sign-in details are shown, depend on your Entra ID licence. Check the current documentation.

## Finding unused access

- **Last accessed tab (free).** In the IAM console, open a role and choose **Last accessed**. It shows which services the role has used and when. For a single deploy role, this is often enough.
- **IAM Access Analyzer unused access analysis.** For many roles at once, create an analyzer for unused access, scoped to an account or an organization. It reports unused roles, unused access keys, unused passwords and unused permissions over a tracking period you choose. This analysis is charged, so check the current pricing page before you turn it on.

When a permission went unused for the whole period, remove it, then watch the next runs for access-denied errors.

## Reviewing `permissions:` blocks across repositories

**Code search** finds risky requests across an organization:

```text
org:my-org path:.github/workflows "id-token: write"
org:my-org path:.github/workflows "write-all"
```

**Missing blocks** are harder to find, because a workflow with no `permissions:` key silently gets the default token permissions. A quick first pass on a cloned repository:

```bash
gh repo clone my-org/octo-app -- --depth 1
grep -rL "permissions:" octo-app/.github/workflows/
```

`grep -L` lists files with no match, so each path printed is a workflow with no `permissions:` key anywhere.

- **Set the default to read.** In **Settings > Actions > General > Workflow permissions** (organization or repository), choose **Read repository contents and packages permissions**. Grant more per job only where needed.
- **Check what a run received.** Open the run and expand the **Set up job** step. The log lists the `GITHUB_TOKEN` permissions for that job.
- Tools from other topics help too: OpenSSF Scorecard has a token permissions check, and zizmor flags excessive permissions.

## Worked example

The `octo-app-deploy` role was assumed overnight.

1. In CloudTrail Event history, Region `eu-west-1`, filter **Event name** = `AssumeRoleWithWebIdentity` and open the newest event.
2. `userName` is `repo:my-org/octo-app:environment:production` and `roleSessionName` is `gh-1234567890`.
3. Open `https://github.com/my-org/octo-app/actions/runs/1234567890`. You see the workflow, its commit and the person who triggered it.
4. Filter Event history by **User name** = `gh-1234567890` to list the management calls that run made.
5. Open the role's **Last accessed** tab. If the role has only ever used S3, remove the other services from its policy.

## Try it

You need the role, OIDC provider and workflow from the keyless AWS access lab.

1. Add `role-session-name: gh-${{ github.run_id }}` to the credentials step, commit, and run the workflow.
2. Copy the run id from the run's URL.
3. In the CloudTrail console, open **Event history**, set the Region your workflow uses, and filter **Event name** = `AssumeRoleWithWebIdentity`. Open the newest event and find `userName` and `roleSessionName`.
4. CLI fallback (the output is one JSON document per event, each containing your subject and session name):

```bash
aws cloudtrail lookup-events --region eu-west-1 --lookup-attributes AttributeKey=EventName,AttributeValue=AssumeRoleWithWebIdentity --max-results 5 --query 'Events[].CloudTrailEvent' --output text
```

5. In the IAM console, open the role and read its **Last accessed** tab.
6. In GitHub, run the code search for `"id-token: write"` on your account, then open your run's **Set up job** step and read the token permissions.
7. Clean up: if you created an Access Analyzer unused access analyzer, delete it. When you have finished with the lab resources, delete the role, the OIDC identity provider and the bucket.

## Common mistakes

- Searching CloudTrail in the wrong Region and concluding nothing happened.
- Leaving the session name at a fixed value, so every run looks the same in the logs.
- Expecting S3 object reads in Event history; they are data events.
- Treating a workflow with no `permissions:` block as safe; it gets the default, which may be read and write.
- Turning on unused access analysis without checking the pricing page, then forgetting to delete the analyzer.

## Key terms

- **AssumeRoleWithWebIdentity**: the STS call that swaps an OIDC token for short-lived AWS credentials.
- **Role session name**: a label chosen by the caller that appears on every call made with the session.
- **Service principal sign-ins**: the Entra ID log of sign-ins by applications rather than people.
- **Unused access analysis**: an IAM Access Analyzer feature that reports roles and permissions not used within a tracking period.
- **Default workflow permissions**: the `GITHUB_TOKEN` permissions a job gets when its workflow sets none.
