# Build and push images to GitHub Container Registry

Your workflow builds a container image and the tests pass. Then the runner shuts down, and the image is gone with it. Later someone asks which commit the running image came from, and nobody can say.

The fix is to push every image to a registry, with tags that record where it came from. GitHub Container Registry (GHCR) is a registry built into GitHub: a service that stores container images so other machines can pull them. A workflow can push to it with the token every job already has, so you have no extra credentials to manage.

## What a push to GHCR needs

- **An address.** Every image lives at `ghcr.io/OWNER/IMAGE`, for example `ghcr.io/my-org/octo-app`. Registry names must be lowercase. If your account or repository name has capital letters, check that the image name you push is lowercase.
- **A login.** The job signs in with the automatic `GITHUB_TOKEN`. You don't need a personal access token. The token is created for each job and expires when the job ends, so there is no secret for you to create or rotate.
- **Permission to write packages.** Grant `packages: write` in the `permissions` block. When a workflow sets `permissions`, anything it doesn't list becomes `none`, so add `contents: read` as well, for the checkout.
- **Tags.** Each image needs tags that say which commit or release it came from. Without them, a pushed image is hard to trust.

## How the job works

The job has five steps:

1. `actions/checkout` gets the code.
2. `docker/setup-buildx-action` sets up Buildx, Docker's builder, which supports features such as external caches.
3. `docker/login-action` signs in to `ghcr.io` using `github.actor` (the account that triggered the run) and `GITHUB_TOKEN`.
4. `docker/metadata-action` works out tags and labels from the event: a commit on a branch, or a version tag. One of its labels, `org.opencontainers.image.source`, links the package to the repository.
5. `docker/build-push-action` builds the image, pushes it with those tags, and reads and writes a layer cache.

On a pull request you skip the login and build without pushing. That proves the Dockerfile still works and publishes nothing. Pull requests from forks get a read-only token anyway, so they could not push.

## A complete workflow

Save this as `.github/workflows/image.yml`. The action versions shown are real major tags; check each action's README for its latest major version, and consider pinning to a full commit SHA.

```yaml
name: Container image

on:
  push:
    branches: [main]
    tags: ['v*']
  pull_request:
    branches: [main]

permissions:
  contents: read
  packages: write

jobs:
  image:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - uses: docker/setup-buildx-action@v3

      - name: Log in to GHCR
        if: github.event_name != 'pull_request'
        uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Work out tags and labels
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ghcr.io/${{ github.repository }}
          tags: |
            type=sha
            type=semver,pattern={{version}}
            type=semver,pattern={{major}}.{{minor}}

      - name: Build and push
        uses: docker/build-push-action@v6
        with:
          context: .
          push: ${{ github.event_name != 'pull_request' }}
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

The `id: meta` matters: the build step reads `steps.meta.outputs.tags` and `steps.meta.outputs.labels`, and step outputs are only reachable through a step `id`.

## Tagging by commit and by version

Say the repository is `my-org/octo-app`.

| Event | Pushed? | Tags |
|---|---|---|
| Push to `main` | Yes | `sha-` plus a short commit id |
| Push of Git tag `v1.4.2` | Yes | `1.4.2`, `1.4` and a `sha-` tag |
| Pull request | No | Built only |

- The **commit tag** (`type=sha`) answers "which commit is running?". It is tied to exactly one build, so deploy with it. A rollback means pointing back to an older commit tag.
- The **version tags** (`type=semver`) answer "which release is running?". The leading `v` is dropped. A tag like `1.4` moves forward with each patch release.
- Depending on the metadata action's `flavor` settings, it can also add a `latest` tag. Check its documentation if you rely on that.

## Build cache

The two cache lines use the GitHub Actions cache as a store for image layers:

- `cache-from: type=gha` reads layers saved by earlier runs.
- `cache-to: type=gha,mode=max` saves them for the next run. `mode=max` also saves layers from intermediate build stages, not only the final image, which helps multi-stage Dockerfiles.

This cache uses your repository's Actions cache storage, so check the current documentation for size limits.

## Try it

1. Create a new public repository named `octo-app` in your account, with a README.
2. Choose **Add file > Create new file**. Name: `index.html`. Content: `<h1>Hello</h1>`. Commit to `main`.
3. Create a file named `Dockerfile` with these two lines, and commit:
   ```dockerfile
   FROM nginx:alpine
   COPY index.html /usr/share/nginx/html/index.html
   ```
4. Create `.github/workflows/image.yml` with the workflow above and commit to `main`.
5. Open the **Actions** tab and the new run. Expand **Build and push** and watch the layers being built and pushed.
6. Go back to the repository home page. Under **Packages** in the right sidebar, open `octo-app`. You should see a `sha-` tag. A new package may start as private; you can change this under **Package settings**.
7. From a terminal or a Codespace in the repository, push a version tag:
   ```bash
   git pull
   git tag v0.1.0
   git push origin v0.1.0
   ```
   When the run finishes, the package page shows `0.1.0` and `0.1` as well.
8. Re-run the latest run from its run page (**Re-run all jobs**). In the build log, steps that came from the cache are marked `CACHED`.
9. Clean up: on the package page, open **Package settings** and use **Delete this package** under **Danger Zone**. If you no longer need the repository, delete it under **Settings > General > Danger Zone**.

Public repositories use standard GitHub-hosted runners without charge. For private repositories and private packages, check the current pricing page for included minutes and storage.

## Exam tips

- A push to GHCR needs `packages: write`. If the login passes but the push is denied, check the `permissions` block first.
- Log in to `ghcr.io` with `github.actor` and `secrets.GITHUB_TOKEN`; a personal access token is not needed to push from the same repository.
- Know the pattern `push: ${{ github.event_name != 'pull_request' }}`: build on pull requests, push on merge or tag.
- Reading `steps.meta.outputs.tags` only works if the metadata step has `id: meta`.
- `cache-from: type=gha` and `cache-to: type=gha,mode=max` store layers in the Actions cache.

## Key terms

- **GitHub Container Registry (GHCR):** GitHub's registry for container images, at `ghcr.io`.
- **`GITHUB_TOKEN`:** the token GitHub creates for each job; it expires when the job ends.
- **`packages: write`:** the permission that lets the token push packages.
- **Buildx:** Docker's builder, needed for external caches such as `type=gha`.
- **Commit tag:** an image tag built from the commit SHA, one per commit.
- **Semantic version tag:** a tag such as `1.4.2`, taken from a Git tag like `v1.4.2`.
