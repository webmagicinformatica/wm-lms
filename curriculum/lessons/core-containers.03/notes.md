# Images, layers, tags and digests

Your pipeline pulls the same image tag on Monday and again on Friday. The name has not changed, but the image behind it has, and a test that passed on Monday now fails. To understand why, and how to stop it, you need to know what an image is made of and how it is named.

## What an image is

A container image is not one big file. It has three parts:

- **Layers**: read-only archives of file changes. Each one holds what a single build step added, changed or removed.
- **A configuration file**: metadata such as the start command, environment variables, the working directory and the user.
- **A manifest**: a small document that lists the configuration and every layer, each by its content hash.

In a Dockerfile, steps that change files, such as `RUN`, `COPY` and `ADD`, usually add a layer. Steps that only set metadata, such as `CMD`, `ENV` or `USER`, change the configuration instead.

When you start a container, the runtime stacks the layers and adds a thin **writable layer** on top. The container writes there. The image underneath never changes, so many containers can share one image.

## Layers, sharing and deleted files

Each layer is identified by a hash of its contents. Two images built on the same base share those base layers. A registry stores them once, and your machine downloads them once.

Layers have one important security consequence. If one step adds a file and a later step deletes it, the file is still inside the earlier layer. The final container cannot see it, but anyone who pulls the image can extract that layer and read it. A secret copied into a build step stays in the image even if you remove it later. You can list an image's layers and the steps that made them with `docker history`.

## Tags and digests

You can refer to an image in two ways.

| | Tag | Digest |
|---|---|---|
| Looks like | `node:22-slim` | `node@sha256:` followed by 64 hex characters |
| What it is | A readable label that points to an image | A SHA-256 hash of the image manifest |
| Can it change? | Yes, the owner can move it to a new image | No, new content always means a new digest |
| Good for | People, trying things locally | Builds you test and ship |

If you leave the tag out, tools use `latest`. That is only a default name. It does not promise the newest version, and it can point anywhere the owner chooses.

Because the manifest lists every layer by its own hash, changing a single byte anywhere gives a new digest. A digest can never point to different content.

Many images are built for several platforms, for example `amd64` and `arm64`. Then the tag points to an **image index**, a list with one manifest per platform. Each platform manifest has its own digest, and the index has a digest too. Pin the index digest so each machine still pulls the image for its own platform.

### Finding and using a digest

```bash
docker pull alpine:3
docker image inspect --format '{{index .RepoDigests 0}}' alpine:3
docker buildx imagetools inspect alpine:3
```

`docker pull` prints a `Digest:` line. The `inspect` command prints the repository digest. `imagetools inspect` shows the index digest and the manifest for each platform. The local image ID that `docker images` shows may not match the registry digest, so use the repository digest when you pin.

You can write both a tag and a digest. The digest decides which image you get, and the tag stays for people to read:

```dockerfile
FROM alpine:3@sha256:<paste the digest from imagetools inspect>
```

The trade-off is updates. A pinned digest never picks up security fixes on its own. Let a tool such as Dependabot or Renovate open a pull request when a new digest appears, so updates are reviewed and tested.

## How the build cache works

The builder keeps a cache of layers it has already made. For each step, it checks whether it can reuse one:

- For `COPY` and `ADD`, it compares the contents of the files being copied.
- For `RUN`, it compares the command text. It does not check whether the outside world changed, so `RUN apt-get update` stays cached even when new packages exist.
- If nothing changed, it reuses the layer and prints `CACHED`. If something changed, it runs the step again.

The key rule: **once one step misses the cache, every step after it rebuilds**, because each layer sits on top of the one before. Use `docker build --no-cache` to rebuild everything, and `--pull` to check for a newer base image.

## Worked example: a cache-friendly Dockerfile

```dockerfile
FROM node:22-slim
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY . .
USER node
CMD ["node", "server.js"]
```

The slow dependency install comes before the source code. When you edit `server.js`, only the last `COPY` and the steps after it rerun, which takes seconds. The install stays cached until `package.json` or `package-lock.json` changes.

If you wrote `COPY . .` before `RUN npm ci`, every code change would miss the cache at the copy step and rerun the whole install.

## Try it

You need Docker on your machine or in a cloud development environment such as GitHub Codespaces.

1. Pull an image and note the `Digest:` line: `docker pull alpine:3`.
2. Print its repository digest: `docker image inspect --format '{{index .RepoDigests 0}}' alpine:3`.
3. Run `docker buildx imagetools inspect alpine:3` and find the index digest and one manifest per platform.
4. Run `docker history alpine:3` to see its layers.
5. Create a small build:

```bash
mkdir cache-demo && cd cache-demo
echo "version one" > app.txt
cat > Dockerfile <<'EOF'
FROM alpine:3
RUN echo "installing tools" && sleep 5
COPY app.txt /app/app.txt
CMD ["cat", "/app/app.txt"]
EOF
docker build -t cache-demo:1 .
```

6. Run `docker build -t cache-demo:1 .` again. The `RUN` and `COPY` steps show `CACHED` and the build finishes almost at once.
7. Run `echo "version two" > app.txt` and build again. The `RUN` step is still cached; the `COPY` step runs.
8. Clean up: `docker image rm cache-demo:1`, then `cd .. && rm -rf cache-demo`. Remove the base image too if you like: `docker image rm alpine:3`.

## Common mistakes

- Treating `latest` as "the newest version". It is only the default tag name.
- Deleting a secret in a later step and assuming it is gone from the image.
- Copying all source files before installing dependencies, so every edit reruns the install.
- Pinning digests with no update tool, so security fixes never arrive.
- Expecting a cached `RUN apt-get update` to fetch fresh package lists.

## Key terms

- **Layer**: a read-only archive of the file changes from one build step.
- **Manifest**: the document that lists an image's configuration and layers by hash.
- **Image index**: a list of manifests, one per platform, behind a multi-platform tag.
- **Tag**: a readable, movable label for an image.
- **Digest**: a SHA-256 hash of the manifest or index; it never changes.
- **Build cache**: stored layers the builder reuses when a step and its inputs are unchanged.
