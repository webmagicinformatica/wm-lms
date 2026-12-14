# Keyless signing with Sigstore cosign: Fulcio, Rekor and identities

A teammate pulls `ghcr.io/my-org/octo-app` from the registry. The name looks right. But how do they know your pipeline built the image, and nobody pushed it from a laptop under the same name? A digital signature answers that question. Keyless signing answers it without leaving you a private key to protect.

## Why keyless signing matters

Classic signing has several steps:

- You create a private key and store it as a CI secret.
- You share it with every pipeline that signs.
- You rotate it.

If the key leaks, an attacker can sign anything as you, and you may not notice.

Sigstore is an open source project that removes the long-lived key. It has three parts:

- **cosign**: the command line tool that signs and verifies container images.
- **Fulcio**: a certificate authority that issues short-lived certificates based on an identity.
- **Rekor**: a public transparency log. This is an append-only record of signing events that anyone can search.

"Keyless" does not mean there are no keys. cosign still creates a key pair. The pair lives in memory for one signing, and then cosign throws the private key away. What ties the signature to you is your **identity**. In GitHub Actions, that identity comes from the workflow's OIDC token.

Think of a notary. The notary checks your ID, stamps the document and writes the stamp in a public ledger. In Sigstore, Fulcio checks the identity, the certificate is the stamp, and Rekor is the ledger.

## How it works, step by step

1. cosign generates a fresh key pair in memory.
2. It requests an OIDC (OpenID Connect) token from GitHub. The token is a signed statement of which repository, workflow and ref are running. The job needs the `id-token: write` permission for this.
3. cosign sends the token and the public key to Fulcio. Fulcio checks the token and issues an X.509 certificate. The certificate binds the public key to the workflow identity and is valid for only a few minutes.
4. cosign signs the image digest with the private key, then discards the key.
5. cosign records the signature, the certificate and the digest in Rekor. Rekor returns proof of when the entry was made.
6. cosign pushes the signature to the registry, next to the image.

The certificate expires long before anyone verifies the image. That is expected. A verifier checks that the signature was logged in Rekor while the certificate was still valid.

## The identity in the certificate

| Certificate field | Example value from GitHub Actions |
|---|---|
| Issuer | `https://token.actions.githubusercontent.com` |
| Identity (subject alternative name) | `https://github.com/my-org/octo-app/.github/workflows/build.yml@refs/heads/main` |
| Extra details | the repository, the commit and other details copied from the token |

When someone verifies the image, they pin both the identity and the issuer. That proves *which workflow* signed the image, not only that *someone* signed it. Here is a preview. You will use it in full when we look at verifying before you deploy:

```bash
IMAGE_REF="ghcr.io/my-org/octo-app@sha256:replace-with-your-digest"
cosign verify \
  --certificate-identity "https://github.com/my-org/octo-app/.github/workflows/build.yml@refs/heads/main" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  "$IMAGE_REF"
```

## Sign by digest, never by tag

A tag such as `v1` or `latest` is a pointer, and anyone with push rights can move it to another image. A digest (`sha256:...`) is a hash of the image content, so it always means the exact image you built. The signature always covers a digest.

If you pass a tag, cosign resolves it to whatever the tag points to at that moment and prints a warning. If the tag moved between your push and your sign step, you have signed the wrong image. Take the digest from your build step's output instead.

## Where the signature is stored

The signature lives in the same registry repository as the image, so it travels with the image.

- Older cosign versions store it under a separate tag built from the digest and ending in `.sig`.
- Newer versions can store a Sigstore bundle linked to the image through the OCI referrers feature.

Check the cosign documentation for the default in the version you install. Either way, the Rekor entry is separate from the registry. It is public, and it cannot be deleted.

## Worked example

This workflow builds the image, pushes it to GitHub Container Registry (GHCR) and signs it by digest:

```yaml
name: build-and-sign
on:
  push:
    branches: [main]
permissions: {}
jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write
      id-token: write
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: sigstore/cosign-installer@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - id: build
        uses: docker/build-push-action@v6
        with:
          push: true
          tags: ghcr.io/${{ github.repository }}:${{ github.sha }}
      - name: Sign the image by digest
        env:
          IMAGE: ghcr.io/${{ github.repository }}
          DIGEST: ${{ steps.build.outputs.digest }}
        run: cosign sign --yes "${IMAGE}@${DIGEST}"
```

The three permissions do different jobs:

- `contents: read` lets the job read the code.
- `packages: write` lets it push the image and the signature.
- `id-token: write` lets it request the OIDC token.

The `--yes` flag skips cosign's prompt about uploading to the public transparency log, because nobody can answer a prompt in CI.

GHCR image names must be lowercase. If your owner or repository name has capital letters, write the image name in lowercase instead of using `github.repository`.

Tags are shown here so the example is easy to read. In your own workflows, pin each action to a full commit SHA and check the current release.

When the run finishes, look at the sign step's log. You should see four things in order: cosign generating ephemeral keys, then retrieving a signed certificate, then creating a transparency log entry with an index number, and finally pushing the signature.

## Try it

1. Use a public repository you own that has a Dockerfile, such as a public fork of the course sample app.
2. Add the workflow above as `.github/workflows/build-and-sign.yml` and commit it to `main`.
3. Open the **Actions** tab, open the run, then open the **build** job and expand **Sign the image by digest**. Note the transparency log index.
4. Open Sigstore's Rekor search page, linked from the Sigstore documentation, and search for that log index. Read the certificate's identity and issuer.
5. Open your profile, then **Packages**, then your image. Look for the signature entry next to the image version.
6. Clean up: in the package, open **Package settings** and choose **Delete this package**, then delete or disable the workflow. The Rekor entry stays. It is permanent.

## Common mistakes

- Leaving out `id-token: write`, so cosign cannot get an OIDC token and the sign step fails.
- Signing by tag instead of by the digest from the build step.
- Verifying without pinning identity and issuer. Without those flags, a check proves only that someone signed the image.
- Signing from a private repository without realising that its name and workflow path go into a public, permanent log.
- Assuming the expired certificate breaks verification. Rekor's timestamp is what makes it valid.

## Key terms

- **Sigstore**: an open source project for signing software without long-lived keys.
- **cosign**: Sigstore's tool for signing and verifying container images.
- **Fulcio**: Sigstore's certificate authority. It turns an OIDC identity into a short-lived certificate.
- **Rekor**: Sigstore's public, append-only transparency log of signing events.
- **Keyless signing**: signing with a one-time key pair and an identity, with no stored private key.
- **Digest**: a hash of an image's content that always identifies exactly one image.
- **OIDC token**: a signed statement from GitHub about which repository, workflow and ref are running.
