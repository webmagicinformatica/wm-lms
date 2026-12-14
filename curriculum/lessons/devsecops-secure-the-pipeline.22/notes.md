# Keeping images patched: rebuild schedules, digest pinning and Dependabot for Docker

Your image passed every scan on the day you built it. A few months later, a scanner reports a list of known vulnerabilities in that same image, and nobody changed a line of code. The image did not get worse. The world around it moved on.

This lesson shows you how to keep base images current without losing reproducible builds. It comes down to three habits:

- pin the base image by digest
- let Dependabot bump the pin
- rebuild and rescan on a schedule

## Why images go stale

- An image is **frozen at build time**. Its operating system packages and its runtime stay exactly as they were.
- New vulnerabilities keep being published after you build. Each one gets a CVE (Common Vulnerabilities and Exposures) id.
- Base image publishers ship patched versions. None of those fixes reach your image until you rebuild it on the newer base.

Nothing happens by itself. The goal is to make updates **deliberate and reviewed**, not accidental.

## Pin the base image by digest

A tag such as `node:24-slim` is a moving label. The publisher can point it at a new image at any time. Two builds a week apart can start from different bases, and you would not know.

A **digest** is the SHA-256 hash of the image content, written as `sha256:` followed by 64 hexadecimal characters. It never changes, so it always means the same bytes. This is what makes builds reproducible. If a build breaks, you know the base did not quietly change underneath you.

Look up the digest:

```bash
docker buildx imagetools inspect node:24-slim
```

The output shows the name, the media type and a `Digest:` line. For a multi-platform image, this top-level digest belongs to the image index, which covers every platform. The same `FROM` line therefore works on Intel and Arm machines.

Write the digest after the tag in your `FROM` line:

```dockerfile
FROM node:24-slim@sha256:<digest-you-copied>
```

Replace the placeholder with the full value from the `Digest:` line. When both are present, Docker uses the digest. The tag stays as a note for humans, and tools such as Dependabot read it too. Pin every `FROM` line, including the build stages of a multi-stage build. The same approach works for any base image, including distroless ones.

## Let Dependabot bump the digest

A digest pin is safe, but it never moves by itself. Left alone, it freezes your vulnerabilities in place as well. Dependabot version updates solve this. Add a `docker` entry to `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: "docker"
    directory: "/"
    schedule:
      interval: "weekly"
```

`directory` is the folder that holds your Dockerfile. On each run, Dependabot checks the registry. When the publisher has a newer image, it opens a pull request that updates the digest and, where it applies, the tag.

That pull request runs your normal checks, including your Trivy gate. A new base is built, scanned and reviewed before it ships. To control which updates Dependabot proposes, use its options such as `ignore`; see the Dependabot options reference in the GitHub documentation.

## Rebuild on a schedule

Digest pinning and Dependabot cover the base. One gap remains in your own layers. If your Dockerfile installs operating system packages, the build cache can reuse those layers for months, so patched packages never arrive.

A scheduled rebuild closes that gap. Build with `--pull` and `--no-cache` so every instruction runs again against current package sources. Be aware of the trade-off: packages your own layers install are not pinned the way the base is, so they can differ between rebuilds.

```yaml
name: rebuild-image
on:
  schedule:
    - cron: "0 3 * * 1"
  workflow_dispatch:
permissions:
  contents: read
  packages: write
jobs:
  rebuild:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Log in to GHCR
        env:
          GHCR_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          GHCR_USER: ${{ github.actor }}
        run: echo "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin
      - name: Build without cache
        run: docker build --pull --no-cache -t ghcr.io/my-org/octo-app:main .
      - name: Push
        run: docker push ghcr.io/my-org/octo-app:main
```

Replace `my-org` with your lowercase account or organization name. In a hardened repository, pin `actions/checkout` to a full commit SHA, as you do in your other workflows.

Two details about scheduled workflows:

- The cron time is in UTC, and the run uses the latest commit on the default branch. Runs can be delayed when GitHub is busy.
- In a public repository, GitHub disables scheduled workflows after 60 days with no repository activity. `workflow_dispatch` lets you run the workflow by hand.

## Rescan images already in the registry

The second gap is time. A new CVE can be published against an image that is already sitting in your registry, unchanged. A clean scan last month says nothing about today.

```bash
trivy image --severity HIGH,CRITICAL ghcr.io/my-org/octo-app:main
```

Rescan the images you actually run on a schedule, not only at build time. A new finding tells you to rebuild, or to merge a waiting Dependabot pull request. For private images, log in to the registry first. Uploading the results as SARIF keeps them in the Security tab, as described for Trivy scanning gates.

## The patch loop

Put together, the habits form a loop:

1. The publisher ships a patched base, and Dependabot notices the new digest.
2. Dependabot opens a pull request that changes your `FROM` line.
3. Your CI checks build and scan the result.
4. A person reviews and merges it, and the next build pushes a patched image to your registry.

| Control | What it protects against |
|---|---|
| Digest pin | The base changing silently between builds |
| Dependabot `docker` updates | A pin that is never updated |
| Scheduled rebuild without cache | Stale packages in cached layers |
| Scheduled rescan | New CVEs in images you already shipped |

| Tag only | Digest plus Dependabot |
|---|---|
| Base can change silently | Base changes only by pull request |
| Builds not reproducible | Same bytes every build |
| Updates skip review | Updates pass CI and review |

## Try it

1. Open your fork of the sample app in a Codespace, or on any machine with Docker.
2. Find the image name in your Dockerfile's `FROM` line and run `docker buildx imagetools inspect <image>:<tag>`. Copy the value on the `Digest:` line.
3. Change the `FROM` line to `<image>:<tag>@sha256:<digest>`. Run `docker build -t octo-app:pinned .` and confirm it builds.
4. Create `.github/dependabot.yml` with the `docker` entry shown above. Commit both files and push to `main`.
5. In GitHub, open the **Insights** tab, then **Dependency graph**, and find the Dependabot view listing the `docker` entry. If the page has moved, check the Dependabot documentation. Watch the **Pull requests** tab for update pull requests.
6. Rescan the local image with `trivy image octo-app:pinned` and note the high and critical counts.
7. Clean up: run `docker image rm octo-app:pinned` and stop the Codespace. If you do not want update pull requests on your fork, delete `.github/dependabot.yml`.

## Common mistakes

- Pinning by tag only and assuming the tag always points to the same image.
- Pinning by digest and never updating it, so known vulnerabilities stay in place.
- Rebuilding with the cache, so packages installed in your own layers are never refreshed.
- Scanning only at build time and never rescanning images in the registry.
- Forgetting that scheduled workflows in a public repository stop after 60 days with no activity.

## Key terms

- **Tag**: a readable label for an image that the publisher can move.
- **Digest**: the SHA-256 hash of the image content; it always means the same bytes.
- **Image index**: the top-level object of a multi-platform image; its digest covers every platform.
- **Dependabot version updates**: scheduled checks that open pull requests to update dependencies, including Docker base images.
- **Scheduled rebuild**: a workflow run on a cron trigger that rebuilds an image without cache.
- **Rescan**: scanning an image already in the registry against the latest vulnerability data.
