# Lab: Attest provenance and the SBOM for the sample image

**Goal**

You add build provenance and an SBOM attestation with GitHub artifact attestations, run the complete workflow, and read its results: the digest, the attestations and the SBOM artifact. Then you make the package public and prepare a Codespace with the same cosign version, ready for verification in the next lab.

**Where and cost**

- **Environment:** the GitHub web UI, plus a Codespace on your fork at the end.
- **Time:** about 13 minutes.
- **Cost:** nothing on a free GitHub account. Actions minutes on public repositories are free. Storage and transfer for public packages in GHCR are free. The Codespace uses your free monthly Codespaces hours.
- **Public record:** keyless signing and attestations from a public repository are written to the public Sigstore transparency log (Rekor). Each entry holds your repository, workflow path and the image digest. Entries cannot be deleted. That is expected for a public project, but it is worth knowing.

**Before you start**

Continue in your fork from **Lab: Sign the sample image keylessly with cosign**.

## Attest provenance and the SBOM, then run

1. Edit the file again. Add `attestations: write` to the `build` job's permissions. This lets the job store attestations through GitHub's attestations API.

2. After the `Sign the image by digest` step, before `  report:`, paste at column one:

```yaml
      - name: Attest build provenance
        uses: actions/attest-build-provenance@v2
        with:
          subject-name: ${{ steps.image.outputs.name }}
          subject-digest: ${{ steps.build.outputs.digest }}
          push-to-registry: true

      - name: Attest the SBOM
        uses: actions/attest-sbom@v2
        with:
          subject-name: ${{ steps.image.outputs.name }}
          subject-digest: ${{ steps.build.outputs.digest }}
          sbom-path: sbom.cdx.json
          push-to-registry: true
```

   - `subject-name` is the image name **without** a tag.
   - `push-to-registry: true` also stores each attestation next to the image in GHCR. It uses the registry login from the `Log in to GHCR` step.

3. Optionally, change `### Image pushed` in the `report` job to `### Image pushed and signed`. Before you commit, compare your file with the complete version below. It must match apart from that heading.

```yaml
name: Build image

on:
  workflow_dispatch:

permissions: {}

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      id-token: write
      attestations: write
    outputs:
      image: ${{ steps.image.outputs.name }}
      digest: ${{ steps.build.outputs.digest }}
    steps:
      - name: Check out code
        uses: actions/checkout@v4
        with:
          persist-credentials: false

      - name: Set lowercase image name
        id: image
        run: echo "name=ghcr.io/$(echo "$GITHUB_REPOSITORY" | tr '[:upper:]' '[:lower:]')" >> "$GITHUB_OUTPUT"

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to GHCR
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Build and push
        id: build
        uses: docker/build-push-action@v6
        with:
          context: .
          push: true
          tags: ${{ steps.image.outputs.name }}:${{ github.sha }}
          provenance: false
          sbom: false

      - name: Generate CycloneDX SBOM
        uses: anchore/sbom-action@v0
        with:
          image: ${{ steps.image.outputs.name }}@${{ steps.build.outputs.digest }}
          registry-username: ${{ github.actor }}
          registry-password: ${{ secrets.GITHUB_TOKEN }}
          format: cyclonedx-json
          output-file: sbom.cdx.json
          upload-artifact: false

      - name: Upload SBOM as an artifact
        uses: actions/upload-artifact@v4
        with:
          name: sbom-cyclonedx
          path: sbom.cdx.json

      - name: Install cosign
        uses: sigstore/cosign-installer@v3

      - name: Show cosign version
        run: cosign version

      - name: Sign the image by digest
        env:
          IMAGE: ${{ steps.image.outputs.name }}
          DIGEST: ${{ steps.build.outputs.digest }}
        run: cosign sign --yes "${IMAGE}@${DIGEST}"

      - name: Attest build provenance
        uses: actions/attest-build-provenance@v2
        with:
          subject-name: ${{ steps.image.outputs.name }}
          subject-digest: ${{ steps.build.outputs.digest }}
          push-to-registry: true

      - name: Attest the SBOM
        uses: actions/attest-sbom@v2
        with:
          subject-name: ${{ steps.image.outputs.name }}
          subject-digest: ${{ steps.build.outputs.digest }}
          sbom-path: sbom.cdx.json
          push-to-registry: true

  report:
    needs: build
    runs-on: ubuntu-latest
    permissions: {}
    steps:
      - name: Write the image digest to the run summary
        env:
          IMAGE: ${{ needs.build.outputs.image }}
          DIGEST: ${{ needs.build.outputs.digest }}
        run: |
          echo "### Image pushed and signed" >> "$GITHUB_STEP_SUMMARY"
          echo "" >> "$GITHUB_STEP_SUMMARY"
          echo "Image: \`${IMAGE}\`" >> "$GITHUB_STEP_SUMMARY"
          echo "Digest: \`${DIGEST}\`" >> "$GITHUB_STEP_SUMMARY"
```

   This table summarises why the `build` job needs each permission:

   | Permission | Why the `build` job needs it |
   |---|---|
   | `contents: read` | Check out the code |
   | `packages: write` | Push the image, signature and attestations to GHCR |
   | `id-token: write` | Request the OIDC token for keyless signing and attestations |
   | `attestations: write` | Store attestations through the GitHub attestations API |

4. Commit with the message `Add provenance and SBOM attestations`.

5. Run the workflow:
    - Open **Actions**.
    - In the left list, select **Build image**.
    - Select **Run workflow**, keep **Branch: main**, and select **Run workflow**.

6. Open the new run and wait for both jobs to show a green tick. Then read the results:
    - **Summary page:** the "Image pushed and signed" block shows the image and digest. Copy the full digest (`sha256:` followed by 64 hex characters) into a scratch note.
    - **Attestations:** the attestation steps add links to their attestations on the summary page.
    - **Artifacts:** the **Artifacts** section near the bottom lists `sbom-cyclonedx`.

7. Select `sbom-cyclonedx` to download it. You get `sbom-cyclonedx.zip`, which contains `sbom.cdx.json`. Open the JSON file. Near the top it has `"bomFormat": "CycloneDX"`, followed by a `components` list of the packages in your image.

8. Make the package public, so the Codespace can read it without extra logins:
    - Go to your profile, open the **Packages** tab, and select the package named after your repository. You can also select it under **Packages** on the repository's main page.
    - Select **Package settings**.
    - Under **Danger Zone**, select **Change visibility**, choose **Public**, type the package name to confirm, and confirm the change.
    - If the package is already public, skip this step.

## Prepare a Codespace for verification

9. On your fork's main page, select **Code > Codespaces**. Select **Create codespace on main**, or open an existing Codespace for the fork. When the editor loads, open a terminal with **Terminal > New Terminal**. The commands below assume bash, the usual Codespaces terminal. If the prompt shows zsh, type `bash` first.

10. Install the same cosign version the workflow used. Replace the placeholder with the `GitVersion` you noted in **Lab: Sign the sample image keylessly with cosign**.

```bash
COSIGN_VERSION="replace-with-GitVersion-from-the-log"
curl -sSfL -o /tmp/cosign "https://github.com/sigstore/cosign/releases/download/${COSIGN_VERSION}/cosign-linux-amd64"
sudo install -m 0755 /tmp/cosign /usr/local/bin/cosign
cosign version
```

   `cosign version` prints the same `GitVersion` as the workflow log. If `curl` reports a 404 error, the version string is mistyped. Copy it again, including the leading `v`.

**Check your work**

You are done when all of these are true:

- The latest **Build image** run is green, its summary shows the image and digest, and you have copied the full digest into a scratch note.
- The `sbom-cyclonedx` artifact downloads from the run and contains a CycloneDX SBOM.
- The package is public, and `cosign version` in the Codespace prints the same `GitVersion` as the workflow log.

**Clean up**

Keep the Codespace open, or stop it if you take a break: the next lab uses it. Keep `build-image.yml` and the image.
