# Container security basics

Picture this. A web app in a container uses a library with a flaw, and an attacker finds a way to run commands inside the container. What can they do next? Can they install tools, change your code or reach the host? The answer depends mostly on a few settings you choose when you build and run the container.

This lesson covers three of them: running as a non-root user, making the root filesystem read-only, and dropping Linux capabilities.

## Why the defaults are not enough

- **A container shares the host kernel.** A container is a process on the host, fenced off by kernel features called namespaces and cgroups. It is not a separate machine.
- **Processes run as root by default.** Unless the image sets a user, the process runs as root, user ID 0. Unless you use rootless mode or user namespace remapping, that is the same user ID as root on the host. If an attacker escapes through a kernel bug or a careless mount, they arrive as root.
- **Root keeps a default set of capabilities.** Docker trims root's powers and applies a default seccomp profile, which is a filter on system calls. But the default set still includes powers most apps never use, such as changing file ownership.
- **The filesystem is writable.** An attacker can download tools, edit your code or leave files behind.

No single setting stops every attack. Each one closes one door, and together they limit how far a break-in can go. This is called defence in depth.

## Run as a non-root user

Set the user in the image with the `USER` instruction:

```dockerfile
FROM node:22-slim
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev
COPY . .

USER node
CMD ["node", "server.js"]
```

- Dependencies are installed and code is copied while the build still runs as root, so those files are owned by root. The app can read its code but cannot change it.
- The official Node.js images include a user called `node`. For other base images, create a user or use a numeric ID such as `USER 10001`.
- On many systems a non-root process cannot listen on ports below 1024. Listen on a high port such as 8080 and map it with `-p` when you run the container.
- The `--user` flag at run time overrides the image. Always give a user and a group, for example `--user 10001:10001`. With only a user, the group stays 0, which is root.

## Make the root filesystem read-only

The `--read-only` flag mounts the container's root filesystem read-only. Nothing can be written to it, so an attacker cannot drop a tool into it or edit your code.

Most apps still need to write somewhere:

- **Temporary files:** add `--tmpfs /tmp`. A tmpfs is a small in-memory filesystem. It is empty at every start and its contents are gone when the container stops.
- **Data you must keep**, such as uploads: mount a volume.
- **Finding what writes:** run the app normally, then run `docker diff <container>`. It lists every path that was added (`A`), changed (`C`) or deleted (`D`) in the container.

## Drop capabilities

Linux splits root's powers into named units called capabilities. For example, `CHOWN` lets a process change file owners, `NET_BIND_SERVICE` lets it listen on ports below 1024, and `SYS_ADMIN` covers a very broad set of administrative actions.

- **Drop them all:** `--cap-drop ALL`. Most web apps need none of them.
- **Add back only what fails:** if the app breaks, add a single capability with `--cap-add`, and only that one.
- **Block privilege gain:** `--security-opt no-new-privileges` stops a program in the container from gaining more privileges than the process that started it, for example through a setuid binary.
- **Never use `--privileged`.** It gives the container every capability and access to the host's devices, and lifts most other restrictions.
- **Never mount the Docker socket** (`/var/run/docker.sock`). Control of the Docker engine is as good as root on the host.

## A worked example

Here are all the settings together, for an image called `my-app:1.0` that listens on port 8080:

```bash
docker run -d --name web \
  --user 10001:10001 \
  --read-only --tmpfs /tmp \
  --cap-drop ALL \
  --security-opt no-new-privileges \
  -p 8080:8080 my-app:1.0

docker exec web id
```

The `id` output should show `uid=10001 gid=10001`, not root. If the app fails to start, read the error. It usually names a path it cannot write or an action it is not allowed to do. Fix that one thing instead of removing all the settings.

## The same settings in Kubernetes

In Kubernetes, each container has a `securityContext` block with the same ideas:

| Docker | Kubernetes `securityContext` |
|---|---|
| `--user 10001:10001` | `runAsUser: 10001`, `runAsGroup: 10001` |
| `--read-only` | `readOnlyRootFilesystem: true` |
| `--cap-drop ALL` | `capabilities: drop: ["ALL"]` |
| `no-new-privileges` | `allowPrivilegeEscalation: false` |

`runAsNonRoot: true` makes Kubernetes refuse to start the container as root. Unless your cluster sets a default, Kubernetes runs containers without a seccomp profile, so set `seccompProfile` to `RuntimeDefault` too.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: my-app:1.0
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        runAsGroup: 10001
        readOnlyRootFilesystem: true
        allowPrivilegeEscalation: false
        capabilities:
          drop: ["ALL"]
        seccompProfile:
          type: RuntimeDefault
      volumeMounts:
        - name: tmp
          mountPath: /tmp
  volumes:
    - name: tmp
      emptyDir: {}
```

## Try it

You need Docker on your machine or in a cloud development environment. Each command uses `--rm`, so the containers are removed when they exit.

1. Run `docker run --rm alpine id`. The output starts with `uid=0(root) gid=0(root)`.
2. Run `docker run --rm --user 10001:10001 alpine id`. You see `uid=10001 gid=10001` with no names, because the image has no user with that ID.
3. Run `docker run --rm --read-only alpine touch /hello`. You see `touch: /hello: Read-only file system`.
4. Run `docker run --rm --read-only --tmpfs /tmp alpine touch /tmp/hello`. There is no output, which means the write worked.
5. Run `docker run --rm alpine sh -c "touch /tmp/f && chown 1000 /tmp/f && echo changed"`. It prints `changed`, because root keeps the `CHOWN` capability by default.
6. Run the same command with `--cap-drop ALL` after `--rm`. You see `chown: /tmp/f: Operation not permitted`. Root without capabilities cannot do it.
7. Clean up: the containers are already gone. If you want, remove the image with `docker image rm alpine`.

## Common mistakes

- Giving only a user ID with `--user`, which leaves the group as root.
- Adding `--privileged` to fix a permission error. Find the one path or capability the app needs instead.
- Turning on `--read-only` without a tmpfs or volume for the places the app writes, so it crashes at start.
- Dropping all capabilities, then adding back broad ones such as `SYS_ADMIN`.
- Mounting the Docker socket into a container for convenience.

## Key terms

- **Root (user ID 0):** the all-powerful user on Linux.
- **Capability:** one named unit of root's powers, such as `CHOWN`.
- **Read-only root filesystem:** a container filesystem that cannot be written to.
- **tmpfs:** a small in-memory filesystem, empty at every start.
- **no-new-privileges:** an option that stops a process from gaining more privileges than its parent.
- **seccomp:** a kernel filter that limits which system calls a process may make.
- **Privileged container:** a container with every capability and access to host devices; avoid it.
