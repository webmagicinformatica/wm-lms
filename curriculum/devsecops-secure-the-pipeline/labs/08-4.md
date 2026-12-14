# Lab: Verify the image and catch a look-alike

**Goal**

You verify the real image from a Codespace, pinning both the signer identity and the issuer, and check its provenance and SBOM attestations. Then you push a look-alike image built from the same code and watch both checks fail closed.

**Where and cost**

- **Environment:** a Codespace on your fork, plus the GitHub web UI for the token and the package page.
- **Time:** about 15 minutes.
- **Cost:** nothing on a free GitHub account. Actions minutes on public repositories are free. Storage and transfer for public packages in GHCR are free. The Codespace uses your free monthly Codespaces hours, so stop it at the end.

**Before you start**

Continue in your fork from **Lab: Attest provenance and the SBOM for the sample image**. Open a terminal in the same Codespace, where cosign is installed. The commands below assume bash. If the prompt shows zsh, type `bash` first.

## Verify the real image in a Codespace

1. Set some variables. Replace the `DIGEST` value with the digest you copied in the previous lab.

```bash
export REPO="$GITHUB_REPOSITORY"
export IMAGE="ghcr.io/$(echo "$GITHUB_REPOSITORY" | tr '[:upper:]' '[:lower:]')"
export DIGEST="sha256:replace-with-the-digest-from-the-run-summary"
export IDENTITY="https://github.com/${REPO}/.github/workflows/build-image.yml@refs/heads/main"
export ISSUER="https://token.actions.githubusercontent.com"
echo "${IMAGE}@${DIGEST}"
```

   The last line prints your full image reference. Check that it matches the run summary.

2. Verify the signature, pinning both the signer identity and the issuer:

```bash
cosign verify \
  --certificate-identity "$IDENTITY" \
  --certificate-oidc-issuer "$ISSUER" \
  "${IMAGE}@${DIGEST}"
```

   - **Expected:** a short list of checks that passed. The claims were validated, the transparency log entry was verified, and the certificate was verified against the Sigstore certificate authority. Then a JSON block describing the signature.
   - **If you see an identity mismatch:** cosign prints the subject it found in the certificate. Compare it with `$IDENTITY`. The workflow path, branch and repository name (including case) must match exactly.

3. Optionally, prove that the identity is really being checked. Run the same command with a workflow file you never used:

```bash
cosign verify \
  --certificate-identity "https://github.com/${REPO}/.github/workflows/other.yml@refs/heads/main" \
  --certificate-oidc-issuer "$ISSUER" \
  "${IMAGE}@${DIGEST}"
```

   This fails, even though the image is signed. A valid signature from the wrong signer is still a failure.

4. Verify the build provenance with the GitHub CLI:

```bash
gh attestation verify "oci://${IMAGE}@${DIGEST}" \
  --repo "$REPO" \
  --signer-workflow "${REPO}/.github/workflows/build-image.yml"
```

   - **Expected:** `gh` loads the digest and the attestations, then reports that verification succeeded. It shows a table with your repository and the `build-image.yml` workflow.
   - By default it checks the SLSA provenance predicate.

5. Verify the SBOM attestation by asking for its predicate type:

```bash
gh attestation verify "oci://${IMAGE}@${DIGEST}" \
  --repo "$REPO" \
  --predicate-type https://cyclonedx.org/bom
```

   This also reports success.

   If either `gh` command fails with an authentication or permission error, the Codespace's built-in token may lack access. Run `unset GITHUB_TOKEN` and then `gh auth login`, follow the browser prompts, and run the command again. If `gh` says `attestation` is not a known command, update the GitHub CLI.

## Push a look-alike and watch verification fail

The look-alike is built from the same source code and pushed to the same package. The only difference is that it was not built by your workflow.

6. Create a short-lived token that can push to GHCR. GHCR accepts personal access tokens (classic) for this.
    - Open `https://github.com/settings/tokens/new?scopes=write:packages`. This pre-selects only the package scopes. The menu path is **Settings > Developer settings > Personal access tokens > Tokens (classic) > Generate new token > Generate new token (classic)**.
    - **Note:** `lab-ghcr-lookalike`
    - **Expiration:** choose **Custom** and pick tomorrow's date, or the shortest option offered.
    - **Scopes:** `write:packages` (and `read:packages`, ticked with it). Make sure `repo` is **not** ticked.
    - Select **Generate token** and copy the token.
    - Treat it like a password. Never paste it into a file or a commit.

7. In the Codespace terminal, log in to GHCR without writing the token to disk or shell history:

```bash
read -rsp "Paste the token, then press Enter: " GHCR_TOKEN; echo
echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GITHUB_USER" --password-stdin
unset GHCR_TOKEN
```

   Docker prints `Login Succeeded`. It may also warn that credentials are stored unencrypted. You log out in the clean-up.

8. Build and push the look-alike from the repository root:

```bash
docker build --label lab=lookalike -t "${IMAGE}:lookalike" .
docker push "${IMAGE}:lookalike"
```

   - The last push line shows `lookalike: digest: sha256:...`.
   - This digest is different from the real one, because the image was built on a different machine at a different time, with an extra label.

9. Try to verify its signature:

```bash
cosign verify \
  --certificate-identity "$IDENTITY" \
  --certificate-oidc-issuer "$ISSUER" \
  "${IMAGE}:lookalike"
echo "cosign exit code: $?"
```

   - cosign reports that no matching signatures were found, and the exit code is not 0.
   - Here you verify a tag on purpose: cosign resolves it to the look-alike's digest and finds nothing signed for it.

10. Try to verify its provenance:

```bash
gh attestation verify "oci://${IMAGE}:lookalike" --repo "$REPO"
echo "gh exit code: $?"
```

   `gh` reports that it found no attestations for that digest, and the exit code is not 0.

11. Think about what just happened. The look-alike has the same code, the same package and a believable tag. But nothing links its digest to your workflow's identity.
    - Both tools **fail closed**: a missing or wrong signature gives a non-zero exit code.
    - Used as a step before deploy, that exit code stops the job.
    - When you look at admission policies with Kyverno, the cluster makes the same check at the door.

**Check your work**

You are done when all of these are true:

- `cosign verify` with your workflow identity and the GitHub issuer succeeds for the real image, by digest (step 2).
- `gh attestation verify` succeeds for the real image's provenance, and for its SBOM with the CycloneDX predicate type (steps 4 and 5).
- Both `cosign verify` and `gh attestation verify` fail, with non-zero exit codes, for the `lookalike` image (steps 9 and 10).

**Clean up**

1. **Delete the look-alike from the package page.**
   - Open your profile, then **Packages**, then the package. If only recent versions are shown, open the full list of versions.
   - Find the version tagged `lookalike`, open its menu, select **Delete version**, and confirm.
   - You may see extra versions for the real image's signature and attestations. Leave those, and keep the real image: the Kubernetes lab admits it with Kyverno.
2. **Log Docker out of GHCR** in the Codespace:

```bash
docker logout ghcr.io
```

3. **Delete the token.** Go to **Settings > Developer settings > Personal access tokens > Tokens (classic)**. Select **Delete** next to `lab-ghcr-lookalike` and confirm.
4. **Stop the Codespace.** In the Codespace, open the Command Palette and run **Codespaces: Stop Current Codespace**. You can also go to `https://github.com/codespaces`, open the menu next to your Codespace and select **Stop codespace**.
5. Keep `build-image.yml` and the real image. Later labs use them. Rekor entries are permanent by design, so there is nothing to remove there.
