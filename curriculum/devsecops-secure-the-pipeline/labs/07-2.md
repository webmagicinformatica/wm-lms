# Lab: Lint the Dockerfile and rebuild it on distroless

**Goal**

You lint the original Dockerfile with hadolint and fix its first findings, then rewrite it as a multi-stage build whose final stage is a distroless Node.js image, pinned by digest and running as a numeric non-root user.

**Where and cost**

- **Environment:** a GitHub Codespace on your public fork.
- **Time:** about 10 minutes.
- **Cost:** nothing on a free GitHub account, as long as you stay inside the free monthly Codespaces allowance. The default 2-core machine is enough. Check your remaining allowance under **Settings > Billing and licensing**.

**Before you start**

Continue in your fork's Codespace, on the `harden-image` branch, from **Lab: Build and scan the sample image as provided**.

## Lint the Dockerfile and fix the first findings

1. Run hadolint against the original Dockerfile. It runs as a throwaway container that reads the file from standard input:

   ```bash
   docker run --rm -i hadolint/hadolint < Dockerfile
   ```

   For a Dockerfile like the one above, you should see two findings:

   | Rule | Meaning |
   |---|---|
   | `DL3007` | Using `latest` is prone to errors. Pin the version explicitly. |
   | `DL3002` | The last `USER` should not be `root`. |

   > hadolint only reports `DL3002` when the Dockerfile sets `USER root` explicitly. A Dockerfile with no `USER` line at all also runs as root, and hadolint stays silent about it. Trivy's config scan catches that case. If you want to see it, run `trivy config .`. It also scans the Terraform and Kubernetes files in the repository.

2. Make the quick fixes in `Dockerfile`, which is the copy without `.before`:
    - Change the first line to `FROM node:22-bookworm-slim`.
    - Change `USER root` to `USER node`. The official Node.js images include a non-root user called `node`.

3. Run hadolint again:

    ```bash
    docker run --rm -i hadolint/hadolint < Dockerfile
    ```

    No output means no findings.

## Rewrite as a multi-stage build on a distroless base

4. Look up the current digests of the two base images you will use. The build stage uses a slim Node.js image. The final stage uses Google's distroless Node.js image with the `nonroot` tag.

    ```bash
    BUILD_IMAGE=node:22-bookworm-slim
    RUNTIME_IMAGE=gcr.io/distroless/nodejs22-debian12:nonroot
    BUILD_DIGEST=$(docker buildx imagetools inspect "$BUILD_IMAGE" | awk '/^Digest:/ {print $2; exit}')
    RUNTIME_DIGEST=$(docker buildx imagetools inspect "$RUNTIME_IMAGE" | awk '/^Digest:/ {print $2; exit}')
    echo "$BUILD_IMAGE@$BUILD_DIGEST"
    echo "$RUNTIME_IMAGE@$RUNTIME_DIGEST"
    ```

    - Each `echo` prints the image name followed by `@sha256:` and 64 hexadecimal characters.
    - Before you go on, check the distroless project's README on GitHub for the Node.js variants it currently publishes. If a newer one is listed, use it in both variables and keep the build stage on the matching Node.js major version and Debian release. Then run the commands again.

5. Replace the whole `Dockerfile` with the multi-stage version. This command writes the file with your two digests filled in:

    ```bash
    cat > Dockerfile <<EOF
    # Build stage: has npm and a shell, never shipped
    FROM ${BUILD_IMAGE}@${BUILD_DIGEST} AS build
    WORKDIR /app
    COPY package.json package-lock.json ./
    RUN npm ci --omit=dev --ignore-scripts
    COPY src ./src

    # Runtime stage: Node.js runtime only, no shell, no package manager
    FROM ${RUNTIME_IMAGE}@${RUNTIME_DIGEST}
    WORKDIR /app
    COPY --from=build /app /app
    USER 65532:65532
    EXPOSE 3000
    CMD ["src/server.js"]
    EOF
    cat Dockerfile
    ```

    Some notes on the choices in this file:

    - **`npm ci`** installs exactly what `package-lock.json` lists.
    - **`--omit=dev`** leaves out test and build tools.
    - **`--ignore-scripts`** stops packages from running install scripts. If a dependency genuinely needs its install script, remove this flag and note the reason in `THREATS.md`.
    - **No `node` in `CMD`.** The distroless Node.js image already sets the Node.js binary as its entrypoint, so `CMD` lists only the script.
    - **`USER 65532:65532`** is the distroless `nonroot` user, written as a number. Kubernetes can only prove that a container is non-root when the user is numeric. This matters when you enforce the restricted Pod Security profile later.
    - **Files stay owned by root.** The app code is copied without changing its owner. The non-root process can read the files but cannot change them.
    - **Different contents.** If your app needs files outside `src/`, add a `COPY` line for them in the build stage.

6. Lint the new file:

    ```bash
    docker run --rm -i hadolint/hadolint < Dockerfile
    ```

    You should see no output.

**Check your work**

You are done when both of these are true:

- `Dockerfile` has two `FROM` lines, each pinned with `@sha256:`, and ends with `USER 65532:65532`.
- `docker run --rm -i hadolint/hadolint < Dockerfile` prints nothing.

**Clean up**

Keep the Codespace, the `harden-image` branch and the local images: the next lab uses them. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**). Codespaces storage counts against your allowance while a codespace exists, even when it is stopped.
