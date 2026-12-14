# Least privilege and role-based access

Picture a build job that only needs to read one storage bucket. To save time, someone gave its credentials full admin rights. If those credentials leak, the attacker can do everything the job could do: read every bucket, delete data, create new users. Least privilege keeps that damage small. Role-based access control is how you manage it across many people and pipelines.

## What least privilege means

Least privilege means an identity gets only the permissions its task needs, and nothing more. An **identity** (also called a principal) is anything that signs in and makes requests. It can be a person, a group, a pipeline or a running service.

A least privilege grant is narrow in four ways:

- **Actions:** only the operations the task performs, such as "read an object", not "do anything with storage".
- **Resources:** only the things it touches. Reading one bucket is very different from reading every bucket in the account.
- **Time:** only for as long as it needs the access. Short-lived access leaves less to steal.
- **Default deny:** everything you did not grant is denied. You start from nothing and add, rather than starting from everything and taking away.

## Role-based access control (RBAC)

Granting permissions to every identity one by one does not scale. **Role-based access control (RBAC)** groups related permissions into a **role**. You then assign the role to an identity, such as a developer, a group or a deployment pipeline.

Each assignment also has a **scope**: the level where it applies. Depending on the cloud, that might be an account, a subscription, a resource group, a project or a single resource. The narrower the scope, the smaller the reach.

| Part | Question it answers | Example |
|---|---|---|
| Identity | Who? | A reporting pipeline |
| Role | What can it do? | Read storage objects |
| Scope | Where? | One bucket or one storage account |

Access is always these three things together. Change any one of them and you change what the identity can do.

## How cloud policy evaluation works

When a request arrives, the cloud checks it against every policy that applies to that identity and resource. The details differ by provider, but most clouds follow the same broad logic:

1. **Implicit deny.** The starting answer is no. If nothing matches, the request is refused.
2. **Explicit deny wins.** If any applicable policy explicitly denies the action, the request is refused, even when another policy allows it.
3. **An allow must match.** If there is no deny, at least one policy must allow that action on that resource. Allows from different roles add together.
4. **Guardrails must also allow.** Many clouds have guardrails, such as organization-level policies or permission boundaries. They cap what can be granted, so the final answer is what every layer allows.

The exact order and the names of each layer differ by provider. Check your cloud's documentation on policy evaluation before you rely on a specific rule.

## Building a minimal permission set

1. **List the tasks** the identity actually performs. For example, a reporting job reads files under one folder in one bucket.
2. **Map each task to specific actions.** Avoid wildcards like `*`. A wildcard also grants actions the provider adds later.
3. **Narrow the resources** to exact names or paths, and add conditions where the cloud supports them.
4. **Test, then review.** Run the job with the new policy. Later, compare the policy with what the identity really used. Access logs and analyzer tools help with that review.

## Worked example: a read-only reporting job

Here is the reporting job's policy in the JSON policy language that AWS uses. The bucket name `example-reports` is illustrative.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::example-reports/reports/*" },

    { "Effect": "Allow",
      "Action": "s3:ListBucket",
      "Resource": "arn:aws:s3:::example-reports",
      "Condition": { "StringLike": { "s3:prefix": "reports/*" } } }
  ]
}
```

- The first statement allows only reading objects under the `reports/` folder.
- The second statement lets the job list the bucket, but the condition limits the listing to the same prefix.
- There is no write, no delete and no other bucket. If these credentials leak, the attacker can read one folder of reports, and that is all.

The same idea in Azure uses a built-in role assigned at a narrow scope. Replace the values in angle brackets with your own:

```bash
az role assignment create \
  --assignee "<principal-object-id>" \
  --role "Storage Blob Data Reader" \
  --scope "/subscriptions/<subscription-id>/resourceGroups/<resource-group>/providers/Microsoft.Storage/storageAccounts/<storage-account>"
```

The identity, the role and the scope are all visible in one command.

## Broad grant vs least privilege

| Broad grant | Least privilege |
|---|---|
| Admin on the whole account | Read one bucket path |
| Wildcard actions | Named actions |
| Permanent access | Short-lived, reviewed |
| A leak exposes everything | A leak exposes little |

## Try it

This uses the AWS console with your own account. Creating an IAM policy has no charge, and the policy is never attached to anything.

1. Sign in to the AWS Management Console and open **IAM**.
2. Go to **Policies > Create policy**.
3. In the **Policy editor**, select **JSON** and replace the contents with the policy from the worked example.
4. Select **Next**. For **Policy name**, type `lab-reports-read`.
5. Read the **Permissions defined in this policy** summary. You should see only S3, with limited list and read access, on limited resources.
6. Select **Create policy**. You don't need to attach it to anyone.
7. **Clean up:** in **Policies**, search for `lab-reports-read`, select it, choose **Delete**, and type the policy name to confirm.

## Common mistakes

- Granting admin "just for now" and never coming back to narrow it.
- Using `*` for actions or resources because the exact names take time to find.
- Assigning roles at the account or subscription scope when one resource would do.
- Expecting a broad allow to override a deny. An explicit deny always wins.
- Never reviewing permissions against what the identity actually uses.

## Key terms

- **Identity (principal):** anything that signs in and makes requests: a person, group, pipeline or service.
- **Least privilege:** granting only the actions and resources a task needs, for only as long as it needs them.
- **Role:** a named group of permissions.
- **Scope:** the level where a role assignment applies.
- **Implicit deny:** the default answer when no policy matches.
- **Explicit deny:** a policy statement that refuses an action and overrides any allow.
- **Guardrail:** an organization-level policy or boundary that caps what can be granted.
