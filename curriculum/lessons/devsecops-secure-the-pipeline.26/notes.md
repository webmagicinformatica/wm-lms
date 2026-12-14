# Verify before you deploy: cosign verify, gh attestation verify and failing closed

Picture this. A teammate tests a fix on their laptop, builds an image and pushes it to your registry with the same tag as the real one. Your deploy job pulls by tag. Nothing in the pipeline is broken, yet an unreviewed image is about to reach production.

Signing and attestations only protect you when something **checks** them before the deploy. This lesson shows how to verify an image with `cosign verify` and `gh attestation verify`, how to verify an SBOM attestation, and how to make the pipeline **fail closed**: no valid signature, no deploy.

## Signed is not the same as trusted

With keyless signing, anyone who has an OIDC identity (OpenID Connect, a standard way to prove who you are with a short-lived token) can sign an image. That includes a person on a laptop and a workflow in somebody else's repository. So the useful question is never only "is there a signature?" It is:

- **Who** signed it? For GitHub Actions, the identity is the workflow file and the ref it ran from.
- **Which issuer** vouched for that identity? For GitHub Actions, it is GitHub's token service, `https://token.actions.githubusercontent.com`.
- **Which image** was signed? Always check by **digest** (the `sha256:` hash of the image content), because a tag can be moved.

| Tool | What it checks | Where the evidence lives |
|---|---|---|
| `cosign verify` | A Sigstore signature and the signer's certificate | The registry, next to the image, plus the Rekor transparency log |
| `gh attestation verify` | Attestations such as build provenance or an SBOM | GitHub's attestations store (and optionally the registry) |

## cosign verify: pin the signer identity

For a keyless signature you pass two flags:

- `--certificate-oidc-issuer`: who issued the identity.
- `--certificate-identity`: the exact identity that must appear in the certificate. For a workflow, this is `https://github.com/<owner>/<repo>/.github/workflows/<file>@<ref>`. If the signing happened in a reusable workflow, it is the reusable workflow's path.

```bash
cosign verify "$IMAGE@$DIGEST" \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \
  --certificate-identity https://github.com/my-org/octo-app/.github/workflows/build.yml@refs/heads/main
```

When everything matches, cosign lists the checks it performed (the signature claims, the transparency log entry, the certificate chain), prints the signature payload as JSON and exits with `0`. When nothing matches, it reports that no matching signatures were found and exits with a non-zero code. There is also `--certificate-identity-regexp`; use it with care, because a loose pattern can accept workflows you never meant to trust. cosign flags change between major versions, so check the documentation for the version you pin.

## gh attestation verify: owner, repo and signer workflow

The GitHub CLI checks the attestations your build workflow created with `actions/attest-build-provenance`. You must pass either `--owner` or `--repo`:

```bash
# Any repository owned by my-org
gh attestation verify "oci://$IMAGE@$DIGEST" --owner my-org

# One repository and one workflow file
gh attestation verify "oci://$IMAGE@$DIGEST" \
  --repo my-org/octo-app \
  --signer-workflow my-org/octo-app/.github/workflows/build.yml
```

`--owner` is broad. `--repo` plus `--signer-workflow` is the tighter check that matches how you pinned cosign.

## Verifying an SBOM attestation

By default, `gh attestation verify` looks for SLSA build provenance. To check that a signed SBOM exists for this exact digest, set the predicate type. For a CycloneDX SBOM attested with GitHub's SBOM attestation action, that is `https://cyclonedx.org/bom`:

```bash
gh attestation verify "oci://$IMAGE@$DIGEST" \
  --repo my-org/octo-app \
  --predicate-type https://cyclonedx.org/bom
```

For SPDX SBOMs the predicate type is different; check the action's documentation for the value it writes.

## Failing closed

Failing closed means the safe outcome is the default. If verification cannot prove the image is good, for any reason (missing signature, wrong identity, network error, missing tool), the deploy does not run.

- Put the checks in a `verify` job and make the deploy job `needs:` it.
- Never add `continue-on-error: true` or `|| true` to a verify step.
- Deploy the **digest** you verified, not the tag.

## Where verification belongs

1. **A pipeline step** right before deploy. It gives fast, readable feedback in the run log.
2. **Cluster admission.** A pipeline check only covers deploys that go through the pipeline. Someone with cluster access can still run `kubectl apply` from a laptop. An admission policy (for example with Kyverno, covered when we look at admission policies) verifies the signature again for every pod, whatever route it took.

## Worked example: a verify job

Add these jobs under `jobs:` in the workflow that already has a `build` job with a `digest` output:

```yaml
  verify:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: read
      attestations: read
    env:
      IMAGE: ghcr.io/my-org/octo-app
      DIGEST: ${{ needs.build.outputs.digest }}
      GH_TOKEN: ${{ github.token }}
    steps:
      - uses: sigstore/cosign-installer@v3   # pin to a full commit SHA in your own workflow
      - name: Verify signature
        run: |
          cosign verify "$IMAGE@$DIGEST" \
            --certificate-oidc-issuer https://token.actions.githubusercontent.com \
            --certificate-identity https://github.com/my-org/octo-app/.github/workflows/build.yml@refs/heads/main
      - name: Verify provenance and SBOM
        run: |
          gh attestation verify "oci://$IMAGE@$DIGEST" --repo my-org/octo-app \
            --signer-workflow my-org/octo-app/.github/workflows/build.yml
          gh attestation verify "oci://$IMAGE@$DIGEST" --repo my-org/octo-app \
            --predicate-type https://cyclonedx.org/bom

  deploy:
    needs: [build, verify]
    runs-on: ubuntu-latest
    env:
      IMAGE: ghcr.io/my-org/octo-app
      DIGEST: ${{ needs.build.outputs.digest }}
    steps:
      - run: echo "Deploying $IMAGE@$DIGEST"
```

If the package is private, log in to GHCR before `cosign verify`. A `run:` script stops at the first failing command, so if any check fails, `verify` fails and `deploy` never starts.

## Try it

1. Open your fork that already has a signed and attested image in a Codespace.
2. Install cosign:
   ```bash
   curl -O -L "https://github.com/sigstore/cosign/releases/latest/download/cosign-linux-amd64"
   sudo mv cosign-linux-amd64 /usr/local/bin/cosign
   sudo chmod +x /usr/local/bin/cosign
   ```
3. Set `IMAGE` to your image (replace `my-org`) and `DIGEST` to the digest from your build run log or package page: `export IMAGE=ghcr.io/my-org/octo-app` and `export DIGEST=sha256:...`.
4. Run the `cosign verify` command above with your own repository in the identity, then `echo $?`. You should see the list of checks and `0`.
5. Change `refs/heads/main` to `refs/heads/dev` and run it again. You should see an error about no matching signatures and a non-zero exit code.
6. Run both `gh attestation verify` commands. Each should report that verification succeeded.
7. Clean up: stop the Codespace from the Codespaces page.

## Common mistakes

- Checking that a signature exists without pinning `--certificate-identity` tightly.
- Verifying a tag, then deploying the tag, which may have moved in between.
- Adding `continue-on-error: true` "just for now" on the verify step.
- Using `--owner` when you meant one repository and one workflow.
- Verifying only in the pipeline and leaving the cluster open to direct deploys.

## Key terms

- **Certificate identity**: the signer recorded in the short-lived signing certificate.
- **OIDC issuer**: the service that vouched for that identity.
- **Attestation**: a signed statement about an artifact, such as provenance or an SBOM.
- **Predicate type**: the kind of statement an attestation makes.
- **Fail closed**: when a check cannot succeed, the safe action (no deploy) happens.
