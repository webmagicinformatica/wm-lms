# Interview questions on DevSecOps

An interviewer asks: "A developer just pushed a cloud key to a public repository. What do you do?" You know the answer. But under pressure it often comes out as a list of tool names. This page gives you ten questions that come up often in DevSecOps interviews, a simple shape for your answers, and a short model answer for each. Every answer draws on controls you have already built into a pipeline.

## How to shape an answer

Most interviewers are not testing whether you remember a flag. They want to hear that you know why a control exists, can put steps in the right order, understand the cost, and have actually done it. A four-part answer covers all of that.

| Part | What you say | Example |
|---|---|---|
| Control | The practice or tool | "Pin actions to a full commit SHA." |
| Why | The risk it removes | "A tag can be moved to new code." |
| Trade-off | What it costs | "Pins need updating, so Dependabot bumps them." |
| Evidence | Something you built | "In my pipeline, zizmor flags any unpinned action." |

Keep each answer under about a minute. If the interviewer wants more, they will ask.

## Ten questions with model answers

### 1. What is DevSecOps, and how is it different from a scan at the end?
Security becomes part of every stage, from the developer's laptop to the running cluster, instead of one final gate. Developers, the platform team and security share ownership of the controls. The main goal is fast feedback inside the pull request.

### 2. What is the difference between SAST, SCA and DAST?
SAST reads your own code. SCA reads your dependencies. DAST attacks the running app, so it finds issues such as missing security headers that code scanning cannot see. Each has false positives and blind spots, which is why a pipeline uses more than one.

### 3. A cloud key was pushed to a public repository. What do you do?
Revoke the key first. Deleting the commit does not make it safe, because someone may already have copied it. Then rotate it and update every system that uses it, and check the provider's logs for any use of the leaked key. Only then decide whether rewriting history with `git filter-repo` is worth the cost, and close the secret scanning alert with the right state, such as revoked.

### 4. How does a pipeline reach the cloud without stored keys?
With OIDC (OpenID Connect) federation. The job asks GitHub for a short-lived token, which needs the `id-token: write` permission. The cloud checks the token against a trust policy and returns short-lived credentials. The audience must be the value the cloud expects, and the subject claim should name one repository and one environment. A wildcard subject lets any repository assume the role.

### 5. Why pin a third-party action to a full commit SHA?
A tag can be moved to point at new code. That is how the tj-actions/changed-files compromise spread: a retagged action printed secrets into build logs. A full commit SHA cannot move. The trade-off is updates, so let Dependabot for `github-actions` raise pull requests that bump the pins.

### 6. What is the risk with `pull_request_target`?
It runs in the context of the base repository, with access to its secrets. If the job checks out the pull request's code, untrusted code runs next to those secrets. Use `pull_request` for untrusted code and keep secret-using work in a separate, trusted workflow.

### 7. What is an SBOM, and when is it useful?
A software bill of materials is a list of every component in your software, in a format such as SPDX or CycloneDX. When a new CVE appears, you search your SBOMs to answer "am I affected?"

### 8. How do you make sure only images your pipeline built reach production?
Sign the image by digest with keyless cosign, so the signer is the workflow's own identity, and attach build provenance that records who built it and from which source. Verify the signer identity before deploy, and again at the cluster door with an admission policy such as Kyverno. No valid signature means no deploy: the check fails closed.

### 9. You have forty vulnerability alerts. Which do you fix first?
Combine severity from CVSS, the probability of exploitation from EPSS, whether the CVE is in the known exploited list (CISA KEV), and whether the vulnerable code is reachable and exposed. If you accept a risk, record a reason, an owner and a review date.

### 10. How do you design gates that developers accept?
Block new high and critical findings in the pull request and warn on the rest, so the old backlog does not stop every merge. Run fast checks on every pull request and slow scans at night, with messages that say how to fix.

## Worked example: going one level deeper

Interviewers often follow up with "show me". For question 4, you might sketch an AWS trust policy:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::111122223333:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:my-org/octo-app:environment:production"
        }
      }
    }
  ]
}
```

Then explain it: the principal is the GitHub OIDC provider, `aud` must be `sts.amazonaws.com`, and `sub` allows only the `production` environment of `my-org/octo-app`. If asked how you tested it, say you ran a job without the environment and saw access denied, then found the `AssumeRoleWithWebIdentity` event in CloudTrail.

## Try it

1. Pick three of the ten questions.
2. Write each answer in four parts: control, why, trade-off, evidence.
3. Add one piece of evidence from your own pipeline: a workflow run link, a blocked pull request or a policy file.
4. Say each answer out loud and time it. Aim for under a minute, then ask someone to follow up with "what is the trade-off?"

Nothing to clean up: you created no resources.

## Common mistakes

- Listing tools without the risk each one removes.
- Getting the incident order wrong, for example cleaning history before revoking a key.
- Absolute claims such as "signed means secure". Every control has blind spots.
- Making up numbers or limits. Say you would check the current documentation.

## Key terms

- **SAST / SCA / DAST**: scanning your code, your dependencies and the running app.
- **OIDC federation**: trading a short-lived identity token for cloud credentials.
- **Subject claim (`sub`)**: the token field that names the repository and environment.
- **SBOM**: a list of every component in a piece of software.
- **Fail closed**: when verification fails, nothing is deployed.
