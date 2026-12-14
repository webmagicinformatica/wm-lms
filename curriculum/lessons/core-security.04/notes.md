# Workload identity: roles, managed identities and OIDC federation

A deployment pipeline needs to reach your cloud account. The quick fix is to create an access key and paste it into the pipeline's secret store. It works. Months later, nobody remembers who has a copy. Workload identity removes that stored key completely.

## The problem with long-lived keys

A **long-lived key** is a secret that stays valid until someone revokes it. Common examples are a cloud access key, a client secret for an application, and a service account key file.

- **Keys get copied.** They end up on laptops and in logs, old scripts and backups. Every copy is a way in.
- **Rotation is manual**, so it is often skipped.
- **A leaked key works from anywhere**, for as long as it stays valid.

## What workload identity means

A **workload** is any running code: a virtual machine, a container, a function or a pipeline job. **Workload identity** gives that software its own identity, the same way people have user accounts. The workload never holds a permanent secret. It proves who it is, and the platform gives it a **short-lived credential** that expires on its own.

You will meet three patterns:

| Pattern | Where the workload runs | How it gets credentials |
|---|---|---|
| Role | Inside the cloud, or through federation | Assumes the role and receives temporary credentials |
| Managed identity | On the cloud platform itself | The platform creates and rotates credentials; code asks a local endpoint for a token |
| OIDC federation | Outside the cloud, such as a hosted CI service or a cluster in another cloud | Exchanges a signed token from its own issuer for short-lived cloud credentials |

## Roles

A **role** is a set of permissions with no password of its own. A workload assumes the role and receives temporary credentials with an expiry time.

In AWS, for example, a virtual machine gets a role through an **instance profile**, and the AWS Security Token Service (STS) hands out temporary keys. Other clouds have similar ideas, such as a service account attached to a virtual machine in Google Cloud.

## Managed identities

In Azure, a **managed identity** is an identity in Microsoft Entra ID that the platform manages for you. Azure creates and rotates the credentials, and your code asks a local endpoint for a token. There are two kinds:

- **System-assigned**: tied to one resource. It is created with the resource and deleted with it.
- **User-assigned**: a separate Azure resource that you can attach to several workloads.

The automatic credentials of a managed identity only reach code running on that cloud platform.

## OIDC federation

A CI pipeline on a hosted service, or a Kubernetes cluster in another cloud, does not run on your cloud platform. It needs **federation**. **OpenID Connect (OIDC)** is a standard way for an identity provider to issue signed tokens about who someone, or something, is.

1. Your CI system runs its own **token issuer**. When a job starts, it can ask the issuer for a signed token, a **JSON Web Token (JWT)**, that describes the job.
2. The job sends the token to the cloud's token service.
3. The cloud checks the signature and the claims against a **trust** you configured in advance, for example a federated identity credential in Entra ID or a role trust policy in AWS IAM.
4. If everything matches, the cloud returns short-lived credentials for one role or identity, and the job uses them to deploy. Nothing secret was ever stored.

In Azure, federation works with an app registration or a user-assigned managed identity. So a hosted CI runner cannot use a managed identity's automatic credentials, but it can federate with a user-assigned identity.

## Worked example: the claims in a token

Here is the body of a token that GitHub Actions issued for a deploy job. The values are illustrative.

```json
{
  "iss": "https://token.actions.githubusercontent.com",
  "aud": "sts.amazonaws.com",
  "sub": "repo:my-org/octo-app:environment:production"
}
```

- `iss` (issuer): who signed the token.
- `aud` (audience): which service the token is meant for. The expected value depends on the cloud provider, so check its documentation.
- `sub` (subject): which repository and, here, which deployment environment. This is the claim your trust rule should check most carefully.
- The token also carries a short expiry time (`exp`), so a stolen copy stops working soon after.

In GitHub Actions, a job can request this token only with the `id-token: write` permission:

```yaml
permissions:
  id-token: write
  contents: read
```

That permission alone grants nothing in the cloud. Access comes from the trust and the role's permissions.

## Writing a safe trust

- Match the **issuer** and the **audience** exactly.
- Pin the **subject** to one repository and one branch or environment. A broad wildcard can let other repositories from the same issuer use your role.
- Give the role **least privilege**: only the permissions the job needs.
- Use **separate roles** for test and production.

## Try it

You can see a real OIDC token's claims with a free GitHub account and no cloud account. The workflow prints only the claims, never the full signed token.

1. Create a new public repository named `oidc-claims-demo`, with a README.
2. Add the file `.github/workflows/show-oidc-claims.yml`:

```yaml
name: show-oidc-claims
on: workflow_dispatch
permissions:
  id-token: write
  contents: read
jobs:
  claims:
    runs-on: ubuntu-latest
    steps:
      - name: Request an OIDC token and print its claims
        run: |
          TOKEN=$(curl -sS -H "Authorization: bearer $ACTIONS_ID_TOKEN_REQUEST_TOKEN" "$ACTIONS_ID_TOKEN_REQUEST_URL&audience=example-audience" | jq -r '.value')
          echo "$TOKEN" | cut -d '.' -f 2 | python3 -c 'import base64, json, sys; p = sys.stdin.read().strip(); p += "=" * (-len(p) % 4); print(json.dumps(json.loads(base64.urlsafe_b64decode(p)), indent=2))'
```

3. Open the **Actions** tab, select **show-oidc-claims**, then **Run workflow** > **Run workflow**.
4. Open the run, then the **claims** job, then the step log. You should see JSON with `iss` set to the GitHub Actions issuer, `aud` set to `example-audience`, and `sub` in the form `repo:<your-account>/oidc-claims-demo:ref:refs/heads/main`.
5. Clean up: open **Settings > General**, scroll to **Danger Zone** and choose **Delete this repository**.

## Exam tips

- When a scenario asks for a pipeline to deploy with no stored cloud credentials, look for OIDC federation.
- `id-token: write` lets a GitHub Actions job request an OIDC token. It does not grant any cloud access by itself.
- To limit a trust to one branch or environment, match the subject (`sub`) claim.
- A managed identity's automatic credentials work only for workloads running in Azure. A hosted runner federates instead.

## Key terms

- **Workload**: any running code, such as a virtual machine, container, function or pipeline job.
- **Workload identity**: an identity for software that yields short-lived credentials instead of stored secrets.
- **Role**: a set of permissions with no password, assumed for temporary credentials.
- **Managed identity**: an Azure identity whose credentials the platform creates and rotates.
- **OIDC (OpenID Connect)**: a standard for issuing signed identity tokens.
- **JWT (JSON Web Token)**: the signed token format that carries the claims.
- **Claim**: one fact in a token, such as `iss`, `aud`, `sub` or `exp`.
- **Trust**: the rule in the cloud that says which tokens may use a role or identity.
