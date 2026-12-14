# Lab: Sign the sample image keylessly with cosign

**Goal**

You add a keyless signing step to the build workflow. The job requests an OIDC token, Fulcio issues a short-lived certificate for your workflow's identity, and cosign signs the image by digest. No private key is stored anywhere. Then you run the workflow and find the public transparency log entry for your signature.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 8 minutes.
- **Cost:** nothing on a free GitHub account. Actions minutes on public repositories are free. Storage and transfer for public packages in GHCR are free.
- **Public record:** keyless signing and attestations from a public repository are written to the public Sigstore transparency log (Rekor). Each entry holds your repository, workflow path and the image digest. Entries cannot be deleted. That is expected for a public project, but it is worth knowing.

**Before you start**

Continue in your fork from **Lab: Push the sample image to GHCR with a CycloneDX SBOM**.

## Sign the image keylessly by digest

1. Edit the file again. In the `build` job's `permissions:` block, add `id-token: write`, so it reads:

```yaml
    permissions:
      contents: read
      packages: write
      id-token: write
```

   `id-token: write` lets the job request an OIDC token. Cosign sends that token to Fulcio, which issues a short-lived signing certificate for your workflow's identity. No private key is stored anywhere.

2. After the `Upload SBOM as an artifact` step, before `  report:`, paste at column one:

```yaml
      - name: Install cosign
        uses: sigstore/cosign-installer@v3

      - name: Show cosign version
        run: cosign version

      - name: Sign the image by digest
        env:
          IMAGE: ${{ steps.image.outputs.name }}
          DIGEST: ${{ steps.build.outputs.digest }}
        run: cosign sign --yes "${IMAGE}@${DIGEST}"
```

   - You sign `image@sha256:...`, never a tag. A tag can be moved to other content later, but a digest always names the same bytes.
   - The values reach the shell through `env:`, not `${{ }}` inside `run:`. This is the injection-safe pattern from the workflow hardening lessons.
   - `--yes` skips the prompt that asks you to agree to upload to the public transparency log.
   - You will use the printed cosign version later, so your Codespace runs the same version.

3. Commit with the message `Sign image keylessly with cosign`.

4. Run the workflow: open **Actions**, select **Build image** in the left list, then select **Run workflow**, keep **Branch: main**, and select **Run workflow**. Wait for both jobs to show a green tick.

5. Open the build job's log:
    - Expand **Show cosign version** and note the `GitVersion` value, for example a value starting with `v`.
    - Expand **Sign the image by digest**. Find the line that reports the transparency log (tlog) entry created in Rekor, with its index. That entry is the public record of your signature.

**Check your work**

You are done when all of these are true:

- The `build` job's permissions include `id-token: write`.
- The latest **Build image** run is green, and its **Sign the image by digest** step reports a transparency log entry in Rekor.
- You have noted the cosign `GitVersion` from the **Show cosign version** step.

**Clean up**

Nothing to clean up. Keep `build-image.yml` and the pushed image: the next lab builds on them.
