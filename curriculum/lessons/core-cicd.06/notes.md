# Secrets and cloud access from pipelines: OIDC instead of keys

A pipeline that deploys to the cloud needs permission to change things in your cloud account. For a long time the usual answer was an access key. You create a key for a service account, paste it into the pipeline's secret store, and let the deploy step read it. That works. It also leaves a powerful, long-lived credential in a place that many people and tools can reach.

This lesson explains how OpenID Connect (OIDC) lets a pipeline deploy without any stored cloud key. It covers how the token exchange works and which settings decide whether it is safe.

## The trouble with stored cloud keys

- **Long-lived.** A key keeps working until someone rotates it (replaces it) or deletes it.
- **Works from anywhere.** It is not tied to your pipeline. Anyone who copies it can use it from their own laptop.
- **Easy to leak.** Common leaks are a debug line that prints the key to a log, a compromised build dependency, or the same key reused in a second system.
- **Rotation is manual.** Replacing keys across many pipelines is work, so in practice it is often skipped.

## What OIDC changes

OpenID Connect is a standard way for one system to prove an identity to another, using signed tokens. In a pipeline it works like this:

- The CI/CD platform acts as an **identity provider**. When a job runs, the platform can issue it an **ID token** that says exactly which pipeline it is.
- The token is **signed**, so it can't be forged. It is **short-lived**, so a stolen copy soon becomes useless.
- Ahead of time, you tell your cloud account to **trust** that platform as an issuer, but only for tokens that meet conditions you choose.
- When a job presents a matching token, the cloud returns **temporary credentials**. No cloud secret is stored in the pipeline.

Cloud providers use different names for this. Microsoft Entra ID and Google Cloud call it workload identity federation. In AWS, you add an OIDC identity provider in IAM and a role that can be assumed with the token. Many CI/CD platforms, including GitHub Actions, GitLab CI/CD and Azure Pipelines, can issue these tokens. Check your platform's and your cloud's documentation for the exact setup.

## How the exchange works

1. **One-time setup.** In the cloud, register the platform as a trusted issuer, create a role (or identity) for deployments, and write a trust rule with the conditions a token must meet.
2. **The job asks for an ID token.** The job must be allowed to request one. On some platforms this is a permission you switch on (in GitHub Actions it is `id-token: write`).
3. **The platform signs a token** for that job and hands it back.
4. **The job sends the token** to the cloud's token service and asks to act as the role.
5. **The cloud verifies it.** It checks the signature with the public keys the issuer publishes, then checks the token's claims against the trust rule.
6. **The cloud returns short-lived credentials** for that role.
7. **The job deploys.** The credentials expire on their own soon after, so nothing is left to rotate or leak later.

## What is inside the token

The ID token is a JSON Web Token (JWT): a small signed set of facts called **claims**. Here are the claims that matter, with illustrative values:

```json
{
  "iss": "https://ci.example.com",
  "aud": "cloud-deploy",
  "sub": "repo:my-org/octo-app:environment:production",
  "iat": 1767225600,
  "exp": 1767226500
}
```

| Claim | Name | What it tells the cloud |
|---|---|---|
| `iss` | Issuer | Who signed the token |
| `aud` | Audience | Who the token is meant for; a token meant for someone else is rejected |
| `sub` | Subject | Which pipeline it is, for example a repository and environment |
| `iat` | Issued at | When the token was created |
| `exp` | Expiry | When it stops working, even for someone who copied it |

Platforms add their own claims too, such as the branch or the person who started the run. The exact subject format depends on the platform.

## The trust rule is the lock

The trust rule on the cloud side decides which tokens are accepted. Different clouds call it a federated credential or a trust policy.

- **Always check issuer and audience.**
- **The subject check matters most.** Tie it to one repository and one branch or environment, not to everything the issuer signs. If you check only the issuer, any pipeline that issuer signs tokens for could get access. On a shared platform, that includes other people's pipelines.
- **Give the role least privilege.** OIDC removes the stored key, but it doesn't make a powerful role safe.

## Stored keys vs OIDC

| | Stored key | OIDC |
|---|---|---|
| Lifetime | Lives until rotated | Expires soon after the job |
| Who can use it | Anyone, from anywhere | Only pipelines the trust rule names |
| Stored in the pipeline | Yes, as a secret | No cloud secret |
| Rotation | By hand | Nothing to rotate |

## What OIDC does not solve

- You may still need secrets for services that don't support OIDC, such as some third-party APIs.
- If code on a trusted branch is compromised, it can still request credentials while the job runs. Keep branch protection and approvals for production.
- The role still needs least privilege.

## Worked example: a production deploy

A team in `my-org` deploys `octo-app`. Production deployments run in an environment called `production`. The trust rule says:

- Issuer: the platform's issuer URL
- Audience: the value the cloud expects
- Subject: `repo:my-org/octo-app:environment:production`
- Role permissions: update one web app only

Here is what happens to tokens from different jobs:

| Token from | Subject | Result |
|---|---|---|
| The production deploy job | `repo:my-org/octo-app:environment:production` | Accepted |
| A test job on a feature branch | `repo:my-org/octo-app:ref:refs/heads/feature-x` | Rejected |
| A job in another repository | `repo:my-org/other-app:environment:production` | Rejected |

Once the OIDC deploy works, delete the old key from the pipeline's secret store and from the cloud account.

## Try it

This exercise is a review. You don't create anything.

1. Open your pipeline platform's secret settings and list every cloud access key stored there.
2. For each key, note which cloud account it reaches and what it is allowed to do.
3. Find your cloud provider's documentation on workload identity federation, or OIDC, for your CI/CD platform.
4. For one pipeline, write down the trust rule you would use: issuer, audience and subject.
5. Nothing was created, so there is nothing to clean up.

## Common mistakes

- A subject condition that is too broad, such as any branch or any repository.
- Keeping the old key in the secret store after the switch to OIDC.
- Giving the deployment role far more permission than the deploy needs.
- Forgetting to allow the job to request an ID token, so the login step fails.
- Printing tokens or credentials to the log while debugging.

## Key terms

- **OIDC (OpenID Connect):** a standard for proving an identity with signed tokens.
- **Identity provider:** the system that issues the tokens; here, the CI/CD platform.
- **ID token / JWT:** the signed, short-lived token a job receives.
- **Claim:** one fact inside the token, such as issuer, audience or subject.
- **Trust rule:** the cloud-side conditions a token must meet.
- **Workload identity federation:** the name some clouds use for trusting an outside identity provider.
- **Short-lived credentials:** temporary cloud credentials that expire on their own.
