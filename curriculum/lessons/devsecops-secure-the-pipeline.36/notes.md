# Capstone brief: harden the pipeline end to end

Imagine a reviewer asks you one question about your pipeline: how do you know an unsigned image can never run in your cluster? "We installed a policy engine" is not an answer. A deploy that was rejected, with a link to the run that shows it, is an answer.

The capstone asks you to build a pipeline where you can answer questions like that for every control. This brief explains what you will build, how the pieces fit together, and what each item on the checklist must prove.

## What the capstone is

You start from the sample app: a small Node.js API with a Dockerfile, Terraform files and Kubernetes manifests. You take it from an unprotected repository to a pipeline that:

- blocks secrets on your laptop and at the push
- reaches the cloud with OIDC (OpenID Connect) and no stored keys
- runs hardened, pinned workflows that pass zizmor
- gates pull requests with CodeQL, Semgrep, dependency review, Trivy, Checkov and Conftest
- produces an SBOM (software bill of materials), a keyless signature and build provenance for every merged image
- lets only verified images run on a local kind cluster, with Kyverno at the door

The goal is not one large scan at the end. It is a control at every stage, so a problem is caught as close as possible to where it starts.

## How the controls fit together

Follow one change as it travels:

1. **Laptop.** A pre-commit hook runs gitleaks before the commit exists.
2. **Push.** GitHub push protection rejects a supported secret that slipped past the hook.
3. **Pull request.** Fast gates run on every pull request: CodeQL and Semgrep for your code, dependency review for packages, Trivy for the image, Checkov and Conftest for Terraform and manifests, zizmor for the workflows themselves.
4. **Merge.** The build pushes the image, records its digest, generates an SBOM, signs it with cosign keylessly and attests its provenance.
5. **Deploy.** A verify step checks the signature and attestation by digest. If either is missing or wrong, the job fails closed.
6. **Cluster.** Kyverno checks the signature again at admission, and the namespace enforces the restricted Pod Security profile.

Underneath, the deploy job reaches the cloud through OIDC with a trust policy locked to the `production` environment.

## The 12-item checklist

The capstone repository holds a pass or fail checklist. Each item needs evidence: a link to a workflow run or a screenshot.

| # | Item | What proves it |
|---|---|---|
| 1 | Local secret blocking | The gitleaks pre-commit hook blocks the fake key from the lab notes |
| 2 | Push and CI secret blocking | Push protection is on, and a gitleaks job runs on every pull request |
| 3 | Keyless cloud access | A run without the `production` environment is denied; one with it succeeds |
| 4 | Least-privilege tokens | Top-level `permissions: {}`, per-job grants, `persist-credentials: false` on checkout |
| 5 | Pinned actions | Every third-party action pinned to a full commit SHA; Dependabot for `github-actions`; CODEOWNERS on `.github/workflows/` |
| 6 | Clean workflows | zizmor runs in CI with SARIF upload and reports no high findings, including no script injection |
| 7 | Code scanning | CodeQL and Semgrep results appear in the Security tab |
| 8 | Dependency review | A pull request with a high-severity or denied-license package is blocked |
| 9 | Image gate | Trivy fails the build on critical findings and uploads SARIF |
| 10 | IaC gate | Checkov and Conftest run on pull requests; any suppression has a reason, owner and expiry date |
| 11 | Build trust | The merged image has an SBOM, a keyless signature and provenance, verified by digest before deploy |
| 12 | Cluster admission | Kyverno rejects an unsigned image; the app namespace enforces Pod Security restricted |

## Turned on vs proven

The habit the capstone tests is the difference between a control that is switched on and a control that is proven.

| Turned on | Proven |
|---|---|
| Push protection enabled | A secret push rejected |
| Trust policy written | A run from the wrong environment denied |
| Kyverno installed | An unsigned image rejected |
| Trivy job added | A build failed on a critical finding |

For every item, try to break the control on purpose and keep the failure as evidence. A signed image that runs only shows the policy lets good images through. It says nothing about stopping bad ones.

## Worked example: proving the signing item

For item 11, set `DIGEST` to the image digest your build job wrote as an output (it starts with `sha256:`). Then verify the signature, naming the exact workflow that should have signed it, and the provenance:

```bash
cosign verify \
  --certificate-identity https://github.com/my-org/octo-app/.github/workflows/release.yml@refs/heads/main \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  "ghcr.io/my-org/octo-app@${DIGEST}"

gh attestation verify "oci://ghcr.io/my-org/octo-app@${DIGEST}" \
  --repo my-org/octo-app
```

Replace `my-org/octo-app` and `release.yml` with your own repository and workflow file. For the real image, both commands report successful verification. Then push a look-alike image from your Codespace and run both commands against its digest: both should fail. Those two results side by side are your evidence.

## Planning your build order

Build in the same order the code travels:

- **Secrets and workflow hardening first.** Every later job runs inside these workflows, so fix permissions, pins and injection before adding more jobs.
- **Pull request gates next.** Start each gate in a mode you can read, then set thresholds: block new high and critical findings, warn on the rest.
- **Build trust on merge.** Sign and attest by digest, never by tag.
- **The cluster last.** Kyverno and Pod Security only help once there is a signed image to admit.

All of this fits a free GitHub account, Codespaces free monthly hours and, for the OIDC item, a free AWS account. Check the current pricing pages before you start.

## Try it

This is a planning exercise before the capstone lab.

1. Open your fork of the sample app and read the checklist in the capstone repository.
2. Create a branch named `capstone-plan` and add a file `CAPSTONE-PLAN.md`.
3. For each of the 12 items, write the file or setting you will change, and how you will try to break it.
4. Mark which items you already finished in earlier labs and what evidence you kept.
5. Commit the plan and open a pull request so the plan sits next to the work.
6. Clean up: keep the plan file, and delete the `capstone-plan` branch after you merge it.

## Common mistakes

- **Collecting only success runs.** A green run shows the control does not block good changes. Keep the failing run too.
- **Verifying by tag.** Tags can move. Sign, verify and deploy by digest.
- **A loose identity in `cosign verify`.** Name your workflow file and branch, not just your organization.
- **Suppressions with no expiry.** Every exception needs a reason, an owner and an expiry date.
- **Forgetting clean-up.** Delete the kind cluster, test tokens and any AWS role you reused when you finish.

## Key terms

- **Evidence:** a run link or screenshot that shows a control doing its job.
- **Fail closed:** when verification cannot succeed, the deploy stops instead of continuing.
- **Digest:** the content hash of an image (`sha256:...`); unlike a tag, it cannot point to different content.
- **Provenance:** a signed record of who built an artifact, from which source, with which workflow.
- **Admission:** the cluster's check of a workload before it is allowed to run.
