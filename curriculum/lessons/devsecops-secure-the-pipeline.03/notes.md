# Threat modeling a CI/CD pipeline with the OWASP Top 10 CI/CD Security Risks

Your pipeline builds the sample app, pushes an image and deploys it to a cluster. A colleague asks a simple question: is it secure? Without a map of what the pipeline touches, and who controls each part, you can only guess. Threat modeling gives you that map. It also gives you a short, ranked list of what to fix first.

## What threat modeling is

Threat modeling is a structured way to think through how a system can be attacked before someone attacks it. For a pipeline, it has four steps:

1. **Draw** how code and data flow, from a developer's laptop to production.
2. **Mark the trust boundaries.** A trust boundary is any place where control passes from one system, or one group of people, to another.
3. **Ask what can go wrong** at each boundary. Use a known list of risks so you don't rely on memory alone.
4. **Record** each risk with its asset, threat, control and owner, then rank the list.

You don't need special software. Boxes and arrows on paper are enough, and the table can live in the repository as a Markdown file.

## Trust boundaries in a pipeline

The sample app is a small Node.js API with a Dockerfile, Terraform files and Kubernetes manifests. Its pipeline crosses six places:

| Boundary | What arrives | What it usually holds |
|---|---|---|
| Developer laptop | Code being written | Git credentials, sometimes cloud keys |
| Repository | Pushes and pull requests | Source, workflow files, secrets |
| Runner | Jobs triggered by the repository | Checked-out code, job secrets, a token |
| Registry | Images pushed by the runner | Built images |
| Cloud | Terraform applied by the runner | Live infrastructure and data |
| Cluster | Images pulled from the registry | Running workloads |

A **runner** is the machine that executes your pipeline jobs. A **registry** is the service that stores container images. Each stage tends to trust whatever arrives from the stage before it. That trust is what an attacker uses.

## The OWASP Top 10 CI/CD Security Risks in plain words

OWASP is an open community project focused on application security. Its Top 10 CI/CD Security Risks list was first published in 2022. Check the OWASP project page for the current version.

| ID | Risk | In plain words |
|---|---|---|
| CICD-SEC-1 | Insufficient flow control mechanisms | A change can reach production without review or checks |
| CICD-SEC-2 | Inadequate identity and access management | Too many accounts with too much access |
| CICD-SEC-3 | Dependency chain abuse | A malicious package is pulled into your build |
| CICD-SEC-4 | Poisoned pipeline execution | An attacker changes what the pipeline runs, for example by editing a build script in a pull request |
| CICD-SEC-5 | Insufficient pipeline-based access controls | A job can reach more secrets and systems than it needs |
| CICD-SEC-6 | Insufficient credential hygiene | Secrets leak into code or logs, or live too long |
| CICD-SEC-7 | Insecure system configuration | Weak settings on runners, the repository or the tools around them |
| CICD-SEC-8 | Ungoverned usage of third-party services | Apps and actions with broad access that nobody reviews |
| CICD-SEC-9 | Improper artifact integrity validation | Nothing proves the image you deploy is the one your pipeline built |
| CICD-SEC-10 | Insufficient logging and visibility | No trail to investigate when something goes wrong |

## Asking what can go wrong at each boundary

Walk the diagram one arrow at a time and ask the same four questions:

- **Who can change what crosses here?** At the runner, that includes anyone who can open a pull request that runs a workflow.
- **Which secrets live here?** A runner that deploys holds cloud credentials, so it is a target.
- **What does the next stage trust without checking?** The cluster runs any image the registry hands it, unless you add a check.
- **How would you know it happened?** If no log records it, you cannot investigate it.

Then match each answer to an OWASP risk. The ID gives your team a shared name for the problem.

## A simple threat table

Each row has four columns:

- **Asset**: what you protect, such as a secret, a branch or an image.
- **Threat**: what could happen to it, in one sentence.
- **Control**: what prevents or detects it.
- **Owner**: the person or team responsible for the control.

To rank the rows, rate each one high, medium or low for **impact** (how bad it is if it happens) and **likelihood** (how easy it is today). Fix the rows that are high on both first.

## Worked example: the sample app

```markdown
| Asset | Threat | Control | Owner |
|---|---|---|---|
| Deploy credentials | A pull request job reads the secret (CICD-SEC-4, CICD-SEC-6) | Short-lived OIDC credentials; no secrets in pull request jobs | Platform team |
| main branch | A change merges with no review (CICD-SEC-1) | Ruleset requiring review and passing checks | Repo maintainers |
| Third-party action | A moved tag runs new code (CICD-SEC-3, CICD-SEC-8) | Pin to a full commit SHA | Developers |
| Container image | A look-alike image is deployed (CICD-SEC-9) | Sign the image, then verify before deploy | Platform team |
| Self-hosted runner | Files from an earlier job remain (CICD-SEC-7) | Hosted or ephemeral runners | Platform team |
```

**OIDC** (OpenID Connect) lets a workflow prove its identity to a cloud provider and receive short-lived credentials, so no long-lived key is stored. A **commit SHA** is the full hash that identifies one exact commit. A tag can be moved to point at different code; a full SHA always means the same commit.

The deploy credentials row has high impact. Its likelihood depends on whether pull request jobs can see the secret. If they can, rate it high on both and fix it first. Each control here gets its own treatment when we look at OIDC trust policies, action pinning and image signing.

## Try it

1. Pick a pipeline you know, or use the sample app's.
2. On paper, draw boxes for laptop, repository, runner, registry, cloud and cluster, with arrows between them.
3. At each arrow, ask the four questions and write one threat per answer.
4. Tag each threat with its OWASP CICD-SEC ID.
5. In a local file called `THREATS.md`, write the rows as a table with asset, threat, control and owner.
6. Rate each row for impact and likelihood, and mark your top five.
7. Clean up: nothing was created in any account. Keep the file if you want to reuse it when you take a security baseline of the sample app; otherwise delete it.

## Common mistakes

- Modeling only the application and leaving out the pipeline, its runners and its tokens.
- Leaving the owner column empty. A control nobody owns tends to be switched off, or never turned on.
- Trying to fix all ten OWASP risks at once instead of ranking.
- Treating the model as a one-time document. Update it when you add a stage, a secret or a third-party action.

## Key terms

- **Threat modeling**: thinking through how a system can be attacked, before it happens.
- **Trust boundary**: a place where control passes from one system or group to another.
- **Runner**: the machine that executes pipeline jobs.
- **Poisoned pipeline execution**: an attacker changing what the pipeline runs.
- **Threat table**: a list of risks with asset, threat, control and owner.
