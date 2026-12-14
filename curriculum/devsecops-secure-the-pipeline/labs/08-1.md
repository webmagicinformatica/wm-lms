# Lab: Push the sample image to GHCR with a CycloneDX SBOM

**Goal**

Your sample app image already builds and passes a Trivy gate. Nothing yet proves *who* built it or *what* is inside. In this lab you start a build workflow that pushes the image to GitHub Container Registry (GHCR), captures its digest as a job output, and generates a CycloneDX SBOM (software bill of materials) that it keeps as a run artifact.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** nothing on a free GitHub account. Actions minutes on public repositories are free. Storage and transfer for public packages in GHCR are free.

**Before you start**

- You have your public fork of the course sample app from the earlier labs. Its `Dockerfile` (the multi-stage distroless version from the container image lab) is at the repository root.
- Actions is enabled on the fork. If the **Actions** tab shows "Workflows aren't being run on this forked repository", select **I understand my workflows, go ahead and enable them**.
- Check whether your fork restricts actions. Go to **Settings > Actions > General > Actions permissions**.
  - If only selected actions are allowed, add `docker/*`, `anchore/sbom-action`, `sigstore/cosign-installer` and the `actions/*` actions used below.
  - If the policy requires actions to be pinned to a full commit SHA, replace each `@vN` in the YAML with the full SHA from that action's release page. Keep the version as a comment, as you did in the workflow hardening lab.
- The YAML below uses major-version tags so it runs as written. Check each action's release page for its current major version before you rely on this workflow in a real project.
- Note your exact repository name, for example `my-org/octo-app`. Upper and lower case matter for the signing identity.

## Push the image to GHCR and capture the digest

This lab keeps the image build in one file: `.github/workflows/build-image.yml`. The path matters because it becomes part of the signing identity you verify later.

1. On your fork's main page, open the **Code** tab.

2. Open the file or create it:
   - If `.github/workflows/build-image.yml` already exists, open it and select the pencil icon (**Edit this file**). Delete its contents.
   - Otherwise, select **Add file > Create new file**. In the name field, type `.github/workflows/build-image.yml`. Typing the slashes creates the folders.

3. Paste this complete workflow:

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
          echo "### Image pushed" >> "$GITHUB_STEP_SUMMARY"
          echo "" >> "$GITHUB_STEP_SUMMARY"
          echo "Image: \`${IMAGE}\`" >> "$GITHUB_STEP_SUMMARY"
          echo "Digest: \`${DIGEST}\`" >> "$GITHUB_STEP_SUMMARY"
```

   Here is what each part does:
   - GHCR image names must be lowercase, so the `image` step lowercases `owner/repo`.
   - `build-push-action` returns the pushed image's digest as `steps.build.outputs.digest`. The `outputs:` block turns that value into a **job output**, so other jobs (later, a deploy job) can use it. The `report` job proves this by reading `needs.build.outputs.digest`.
   - `provenance: false` and `sbom: false` turn off BuildKit's own attestations. You create provenance and the SBOM with GitHub attestations instead, and the image stays a single, simple manifest.
   - The tag is the commit SHA, but you will always refer to the image by **digest** from here on.
   - If your Dockerfile is not at the repository root, change `context`.

4. Select **Commit changes...**. In the dialog:
   - **Commit message:** `Build and push image to GHCR`
   - Choose **Commit directly to the `main` branch**.
   - Select **Commit changes**.

   The workflow only has a `workflow_dispatch` trigger, so committing does not start a run.

5. (Optional progress check.) Open **Actions > Build image > Run workflow**, leave **Branch: main**, and select **Run workflow**. When the run finishes, open it. The summary page shows "Image pushed" with an image name and a digest that starts with `sha256:`.

## Add a CycloneDX SBOM

6. Open `.github/workflows/build-image.yml` and select the pencil icon.

7. Find the end of the `Build and push` step, just before the line `  report:`. Add an empty line there. Put the cursor at the very start of that line (column one) and paste:

```yaml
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
```

   - `anchore/sbom-action` runs Syft against the pushed image, by digest, and writes a CycloneDX JSON file.
   - `upload-artifact: false` stops the action from uploading its own copy. The next step uploads the file under a clear name, `sbom-cyclonedx`.
   - Artifacts are kept for 90 days by default.

8. Check the indentation. Every `- name:` line must line up with `- name: Build and push`. Then select **Commit changes...** with the message `Add CycloneDX SBOM` and commit to `main`.

**Check your work**

You are done when both of these are true:

- `.github/workflows/build-image.yml` on `main` has the `build` job with its `outputs:` block, the `Generate CycloneDX SBOM` and `Upload SBOM as an artifact` steps, and the `report` job.
- If you ran the workflow in step 5, its summary page shows "Image pushed" with a digest that starts with `sha256:`.

**Clean up**

Nothing to clean up. Keep `build-image.yml` and the pushed image: the next lab builds on them.
