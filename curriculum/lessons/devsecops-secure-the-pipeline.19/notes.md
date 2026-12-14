# Smaller attack surface: multi-stage builds, distroless and hardened base images

You scan the container image for a small Node.js API, and the report scrolls on for pages. Most findings are in packages the app never touches. These include compilers, a shell, a package manager and system libraries that come with a full operating system base. Each one is something to patch, triage or explain. The fix is to ship less.

## Why a smaller image is safer

**Attack surface** is everything in an image that an attacker could use, or that could contain a flaw. Every package you ship adds to it.

- **Each package brings its own CVEs.** A CVE is a public id for a known vulnerability. Scanners report CVEs whether or not your app calls the affected code, so someone still has to triage them.
- **Tools help attackers too.** A shell, a package manager or `curl` are useful when you debug. If an attacker gets code running in your container, they are just as useful to the attacker.
- **Less to patch.** Fewer packages means fewer updates, and fewer rebuilds forced by code you never use.

Think of moving house and taking only what you use. There is less to lose, and less to check.

## How a multi-stage build works

A **multi-stage build** is one Dockerfile with more than one `FROM` line. Each `FROM` starts a new stage with its own base image.

1. Your source code goes into the **build stage**. This stage starts from a full image with everything needed to build: the runtime, npm, compilers and a shell. It installs dependencies and produces the app files.
2. The **final stage** starts fresh from a minimal base image.
3. `COPY --from=build` copies only the finished app files into the final stage.
4. Only the final stage becomes the image you ship. The build tools stay behind in the build stage and never reach production.

## Choosing the final base image

| Base | Shell | Package manager | Notes |
|---|---|---|---|
| Full image, for example `node:22-bookworm` | Yes | Yes | Good for the build stage, heavy for the final one |
| Slim variant, for example `node:22-bookworm-slim` | Yes | Yes | Fewer packages, but still a general-purpose OS |
| Distroless, for example `gcr.io/distroless/nodejs22-debian12` | No | No | The runtime and the few files it needs |
| Hardened minimal images | Usually none | Usually none | Built by vendors and rebuilt often |

**Distroless** images contain your language runtime and the few files it needs, and almost nothing else. There is no shell and no package manager. Runtime versions and the Debian release in the tag change over time, so check the distroless documentation for the current Node.js tags.

**Hardened minimal images**, from vendors such as Chainguard and Docker, follow the same idea and are rebuilt often to pick up fixes. Their free offerings change, so check each vendor's current documentation.

## Non-root and no shell

- **Run as a non-root user.** The official Node image runs as root unless you set a `USER`. Distroless offers `nonroot` tags with a user called `nonroot` already set up. Writing `USER nonroot` in the Dockerfile as well makes the choice visible in review.
- **Use the exec form** for `CMD` and `ENTRYPOINT`: a JSON list of strings, such as `CMD ["src/server.js"]`. A shell-form line such as `CMD node server.js` runs through `/bin/sh -c`, and there is no shell to run it.
- **No `RUN` in the final stage.** `RUN` also needs a shell. Do all installing and building in the build stage.
- The distroless Node.js images already use `node` as their entrypoint, so `CMD` only names the script to run.

## Worked example: the sample API

```dockerfile
FROM node:22-bookworm AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src/ ./src/

FROM gcr.io/distroless/nodejs22-debian12:nonroot
WORKDIR /app
COPY --from=build /app /app
USER nonroot
EXPOSE 3000
CMD ["src/server.js"]
```

The build stage starts from the full Node image, runs `npm ci` without dev dependencies, and copies in the source. The final stage starts from the distroless Node.js image with the `nonroot` tag, copies the app folder from the build stage, and sets the user. `CMD` names only the script, because `node` is already the entrypoint.

If your app has a build step, such as compiling TypeScript, install all dependencies in the build stage, run the build, then run `npm prune --omit=dev` before the final stage copies the files.

Before you ship, pin both base images by digest rather than by tag. You can see the digest behind a tag with:

```bash
docker buildx imagetools inspect gcr.io/distroless/nodejs22-debian12:nonroot
```

The output includes a `Digest:` line starting with `sha256:`. Keeping pinned digests current is covered when we look at keeping images patched.

## Comparing before and after

Build the old single-stage image and the new one, then compare them:

```bash
docker images sample-app
trivy image --severity HIGH,CRITICAL sample-app:full
trivy image --severity HIGH,CRITICAL sample-app:slim
```

The full image carries a shell, a package manager and compilers. The distroless image carries the runtime and your app. The image size and the high and critical CVE count usually drop sharply. Your exact numbers will differ, so record yours before and after. That comparison is your evidence that the change was worth it.

## Debugging an image with no shell

The cost is debugging: you cannot `docker exec` into a container that has no shell. Plan another way in.

- **Debug tags.** Distroless publishes `debug` tags (for example `debug-nonroot`) that add a busybox shell. Use them on your laptop or in test, never as the image you ship.
- **A separate tools container** that shares the target's process and network namespaces. You get a shell beside the app, not inside its image:

```bash
docker run -d --name api sample-app:slim
docker run --rm -it --pid=container:api --network=container:api busybox:1.36 sh
```

Inside, `ps` lists the app's `node` process and `wget -qO- http://localhost:3000/` calls the app.

- **On Kubernetes**, `kubectl debug` does the same by adding an ephemeral container to a running pod: `kubectl debug -it my-pod --image=busybox:1.36 --target=api`.
- **Copy files out** with `docker cp api:/app/package.json ./package.json`. This works with no shell in the container.

## Try it

1. In a Codespace or on your machine, open the course sample app (any small Node.js app with `package-lock.json` and `src/server.js` on port 3000 also works).
2. Save a single-stage `Dockerfile.full`:

```dockerfile
FROM node:22-bookworm
WORKDIR /app
COPY . .
RUN npm install
CMD ["node", "src/server.js"]
```

3. Save the multi-stage Dockerfile from the worked example as `Dockerfile`.
4. Build both: `docker build -f Dockerfile.full -t sample-app:full .` and `docker build -t sample-app:slim .`
5. Run `docker images sample-app` and note the two sizes.
6. Install Trivy from its official documentation, then scan both images with the `trivy image` commands above and note the counts.
7. Run `docker run --rm --entrypoint sh sample-app:slim`. Docker reports that the `sh` executable was not found.
8. Run `docker inspect --format '{{.Config.User}}' sample-app:slim`. It prints `nonroot`.
9. Clean up: `docker rm -f api` if you started it, then `docker rmi sample-app:full sample-app:slim`.

## Common mistakes

- Writing `CMD` or `ENTRYPOINT` in shell form, so the container fails to start.
- Adding a `RUN` step to the distroless stage. It fails because there is no shell.
- Shipping a `debug` tag to production because it was easier to troubleshoot.
- Using `COPY . .` without a `.dockerignore`, which copies `.git`, `.env` files and local `node_modules` into the build.
- Assuming a small image has no vulnerabilities. Keep scanning it.

## Key terms

- **Attack surface**: everything in an image an attacker could use or that could contain a flaw.
- **CVE**: a public id for a known vulnerability.
- **Multi-stage build**: a Dockerfile with several `FROM` stages, where only the last becomes the image.
- **Build stage**: the stage with the tools to install and build the app.
- **Final stage**: the stage that becomes the shipped image.
- **Distroless image**: a base image with a language runtime and no shell or package manager.
- **Hardened minimal image**: a vendor-built minimal base image that is rebuilt often.
- **Exec form**: a `CMD` or `ENTRYPOINT` written as a JSON list, run without a shell.
- **Ephemeral container**: a temporary debug container that Kubernetes adds to a running pod.
