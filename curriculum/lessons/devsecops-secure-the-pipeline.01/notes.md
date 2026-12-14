# Welcome: what you will secure, and how the course works

Picture a pull request with three problems. It adds a hard-coded cloud key. It uses a third-party action pinned only to a tag. It ships a container image that runs as root. Many pipelines would build, test and deploy it without complaint. The goal here is a pipeline that notices each of those problems and refuses to merge or deploy until they are fixed.

This page gives you the map: what you will build, the sample app you will protect, and how the lessons, quizzes and labs fit together.

## What you will secure

You start with a repository that has no protection at all. Secrets can be committed, workflows trust anything they are given, and any image can run on the cluster. Step by step, you add a control at every stage of the pipeline:

- **Secrets**: blocked on your own machine, again at the push, and again in CI.
- **Identity**: short-lived cloud access through OIDC (OpenID Connect) instead of stored keys, with trust locked to one environment.
- **Workflows**: least-privilege permissions, actions pinned to a full commit SHA, no script injection, and a clean audit with zizmor.
- **Scanning**: your code, your dependencies, your container image and your infrastructure files.
- **Supply chain**: an SBOM, a keyless signature and a provenance record for every image.
- **Runtime**: a cluster that admits only verified images and pods that meet a strict security profile.

## The finished pipeline

| Stage | Controls you add | What they stop |
|---|---|---|
| Developer laptop | pre-commit hook running gitleaks | Secrets in a commit |
| Push to GitHub | Push protection | Known secret formats reaching the repository |
| Pull request | gitleaks in CI, CodeQL, Semgrep, dependency review, Trivy, Checkov, Conftest | Flaws in code, dependencies, the image and infrastructure files |
| Merge and build | SBOM, keyless signing with cosign, provenance attestation | Images nobody can trace back to a build |
| Deploy | OIDC trust locked to an environment, signature verification | Stolen keys and look-alike images |
| Cluster | Kyverno image verification, Pod Security restricted profile | Unsigned images and risky pods |

No single control catches everything. Together, they mean a problem that slips past one check is likely to be caught by the next.

## The sample app

Everything you secure is one small sample app. It is deliberately small so you can focus on the pipeline, not the code.

- **A Node.js API**: a few routes, including a database query with an SQL injection flaw for the scanners to find.
- **A Dockerfile**: so you can build, scan, shrink and sign a container image.
- **Terraform files**: they describe cloud resources, including a public storage bucket you will find and fix before anything is created.
- **Kubernetes manifests**: so you can enforce rules about what is allowed to run.

## Worked example: an insecure pull request, blocked

Here is the finished pipeline at work. A pull request does two things:

1. It adds an old version of a package that has a known high-severity vulnerability.
2. It adds a database query built directly from user input.

What happens next:

- **Dependency review** compares the packages before and after the change, finds the high-severity advisory and fails its check.
- **CodeQL** follows the user input to the query and raises a new high-severity alert on the changed line.
- A **ruleset** makes both checks required, so the pull request cannot be merged.

Each failed check says what is wrong and where. The author updates the package and rewrites the query with parameters. The checks pass, and the merge goes ahead. The pipeline did not slow anyone down for code that was already safe; it stopped only the new risk.

## How the course works

- **Short lessons, one idea each.** Some lessons are shared with other courses, so they refer to topics by name rather than by number.
- **A quiz at the end of every section.** Ten questions, mostly scenarios, on what the section taught.
- **Guided labs.** Most sections have one. Labs are mostly web UI steps, with commands where they help.
- **A capstone.** At the end you build the whole pipeline yourself against a twelve-item pass or fail checklist, with a run link or screenshot as evidence for each item.

## Free tiers and cost

The labs are designed to fit free accounts:

| Where it runs | What you need |
|---|---|
| GitHub web UI | A free GitHub account and a public fork of the sample app |
| GitHub Codespaces | The free monthly Codespaces hours on your account |
| AWS console | A free AWS account, for one lab only |
| Local kind cluster | Runs inside a Codespace, so there is no cluster to pay for |

Why a public fork: GitHub sells its advanced security features as GitHub Secret Protection and GitHub Code Security, and most of these features are free on public repositories. The AWS lab uses an IAM role, a small S3 bucket and CloudTrail event history, which stay within the free tier. Free allowances change, so check the current GitHub and AWS pricing pages before you start, and always do the clean-up step at the end of a lab.

## Try it

1. Sign in to GitHub with a free account, or create one.
2. Open the sample app repository linked from the course page and select **Fork**. Choose your account as the owner and select **Create fork**. Keep the fork public.
3. On your fork, select **Code > Codespaces > Create codespace on main** and wait for the editor to open.
4. In the terminal, run:

```bash
ls -a
node --version
```

You should see the app files, the `Dockerfile`, the `terraform/` folder and the Kubernetes manifests, followed by the installed Node.js version.

5. Clean up: go to `github.com/codespaces`, open the **...** menu next to your codespace and select **Delete**. Keep the fork; the first lab uses it.

## Common mistakes

- **Leaving a Codespace running.** It keeps using your free hours. Stop or delete it when you finish.
- **Making the fork private.** Many security features then need a paid plan, and some lab steps will not match what you see.
- **Using real cloud keys to test secret detection.** The labs use a fake key and a test token with no permissions that you revoke straight away.
- **Skipping clean-up in the AWS lab.** Delete the role, the identity provider and the bucket when you are done.

## Key terms

- **DevSecOps**: building security into every stage of delivery, owned by developers, platform and security together.
- **Gate**: a required check that blocks a merge or deploy when it fails.
- **SBOM (software bill of materials)**: a list of every component inside a piece of software.
- **Provenance**: a signed record of who built an artifact, from which source, with which workflow.
- **Keyless signing**: signing with a short-lived certificate tied to the workflow's identity, so there is no private key to store.
- **Admission policy**: a rule the cluster checks before it accepts a workload.
- **Codespaces**: a cloud development environment that opens a repository in a browser-based editor.
- **kind**: Kubernetes in Docker, a way to run a local test cluster.
