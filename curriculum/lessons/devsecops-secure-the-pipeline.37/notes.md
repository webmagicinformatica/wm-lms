# Capstone walk-through: the reference solution

Your capstone pipeline is green and every checklist item is ticked. A green run proves the checks ran. It does not prove they would stop an attack. A good way to find the gaps is to put your files next to a reference solution and ask one question about every line: why is this here?

Below, you'll go through the reference repository file by file. You'll see the reason for each permission, trigger, gate and exception, and you'll finish with the mistakes that come up most often in submissions.

## The repository at a glance

| File | Runs when | What it is for |
|---|---|---|
| `.pre-commit-config.yaml` | Each local commit | gitleaks hook, the first secret check |
| `.github/workflows/pr-security.yml` | Every pull request | Fast gates |
| `.github/workflows/release.yml` | Push to `main` | Build, SBOM, sign, attest |
| `scripts/deploy.sh` | You run it in the Codespace | Verify, then deploy to kind |
| `.github/dependabot.yml` | Weekly | npm, Docker digest and action updates |
| `.github/CODEOWNERS` | Every pull request | Security review of sensitive files |
| `policy/` | In Conftest | Rego rules for Terraform and manifests |
| `.trivyignore`, Checkov suppressions | In scans | Documented exceptions |
| `k8s/kyverno/` | In the cluster | Image signature policy |

Push protection and rulesets are settings, not files. Check them under **Settings > Code security** and **Settings > Rules > Rulesets**.

## Pull request workflow: fast gates

**Trigger.** `pr-security.yml` uses `pull_request`, never `pull_request_target`. Code from a fork then runs with a read-only `GITHUB_TOKEN` and without your secrets, so a malicious pull request has nothing to steal.

**Permissions.** The top level grants nothing. Each job asks only for what it needs. Excerpt:

```yaml
permissions: {}

jobs:
  codeql:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
```

Jobs that only read code get `contents: read`. Jobs that upload SARIF also get `security-events: write`.

**Gates and thresholds.**

- gitleaks scans for secrets, as a backstop to the local hook.
- CodeQL and Semgrep upload SARIF to code scanning; a ruleset blocks merge on new high or critical alerts.
- Dependency review uses `fail-on-severity: high` and a `deny-licenses` list.
- Trivy runs with `--severity CRITICAL --exit-code 1 --ignore-unfixed`, so it fails only on critical findings that have a fix.
- Checkov and Conftest check the Terraform and Kubernetes files.

The rule behind every threshold: block new high and critical findings in the pull request, and warn on the rest. The old backlog is handled separately, so it never stops today's work.

## Release workflow: build, sign, attest

`release.yml` runs on a push to `main` only, so pull requests never reach the job that holds write access. Excerpt:

```yaml
on:
  push:
    branches: [main]

permissions: {}

jobs:
  build-sign:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      id-token: write
      attestations: write
```

- `packages: write` pushes the image to GitHub Container Registry (GHCR).
- `id-token: write` lets cosign sign keylessly and lets the attestation action prove where the build came from.
- `attestations: write` stores the provenance attestation.

The steps are: build, push, capture the digest, create a CycloneDX SBOM, sign by digest, and attest provenance. Every later step refers to the image by digest, never by tag. Every third-party action is pinned to a full commit SHA, with the version in a comment.

## Deploy: verify first, then admit

`scripts/deploy.sh` starts with `set -euo pipefail`, so any failed command stops it. That is failing closed: no valid signature, no deploy. It verifies before it touches the cluster:

```bash
cosign verify \
  --certificate-identity "https://github.com/my-org/octo-app/.github/workflows/release.yml@refs/heads/main" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  "ghcr.io/my-org/octo-app@${DIGEST}"

gh attestation verify "oci://ghcr.io/my-org/octo-app@${DIGEST}" --repo my-org/octo-app
```

The identity is exact: only `release.yml` on `main` in this repository passes. `gh attestation verify` then rejects an image built anywhere else. For other options, such as pinning the signer workflow, check `gh attestation verify --help`.

The cluster checks again. Kyverno's image verification policy is in enforce mode, and the `app` namespace carries `pod-security.kubernetes.io/enforce=restricted`. A look-alike image or a container running as root is rejected at admission.

The reference keeps the AWS role from the identity lab. Its trust policy accepts one audience and one subject, so only a job in this repository's `production` environment can assume it:

```json
"Condition": {
  "StringEquals": {
    "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
    "token.actions.githubusercontent.com:sub": "repo:my-org/octo-app:environment:production"
  }
}
```

## Exceptions

The reference has exceptions too. Each one:

- targets a single finding (one CVE in `.trivyignore`, one check on one resource in Checkov), never a whole check or scanner;
- carries a comment with the reason, the owner and an expiry date, so it comes back for review;
- is protected by CODEOWNERS, which sends changes to `.github/workflows/`, `policy/` or the ignore files to the security reviewers.

## Common mistakes

| Seen in submissions | In the reference |
|---|---|
| `permissions: write-all`, or no permissions block | `permissions: {}`, then per job |
| Actions pinned to tags, which can be moved | Full commit SHA plus a version comment |
| Signing or deploying by tag | Sign, verify and deploy by digest |
| Kyverno left in audit mode, so unsigned images still run | Kyverno in enforce mode |
| An identity regex that matches any workflow in the organization | The exact workflow identity and issuer |

Two more: gates that fail on the whole existing backlog, which teams soon switch off, and suppressions with no reason or expiry.

## Try it

1. Open your capstone repository in a Codespace.
2. Install and run zizmor. It should report no high-severity findings.
   ```bash
   pip install zizmor
   zizmor .github/workflows/
   ```
3. List actions not pinned to a full SHA. This should print nothing.
   ```bash
   grep -rnE "uses: [^.]" .github/workflows/ | grep -vE "@[0-9a-f]{40}"
   ```
4. Confirm no workflow grants everything. This should also print nothing.
   ```bash
   grep -rn "write-all" .github/workflows/
   ```
5. If your kind cluster is running, check the Kyverno mode and the namespace label. You should see `Enforce` and `pod-security.kubernetes.io/enforce=restricted`.
   ```bash
   kubectl get clusterpolicy -o yaml | grep -i failureaction
   kubectl get namespace app --show-labels
   ```
6. Compare your files with the tables above and note each difference in `THREATS.md`.
7. Clean up: if you created a kind cluster only for this check, run `kind delete cluster`, then stop the Codespace.

## Key terms

- **Fail closed**: when a check cannot pass, the action it guards does not happen.
- **Digest**: the `sha256` hash of one exact image; unlike a tag, it cannot be moved.
- **Certificate identity**: the workflow path and ref recorded in a keyless signature.
- **New-code-only gate**: a gate that blocks findings a pull request adds, not the existing backlog.
- **Exception (waiver)**: a documented decision to accept one finding, with a reason, an owner and an expiry date.
