# Dockerfile linting and misconfiguration checks: hadolint and Trivy config

You open a pull request that changes one line in a Dockerfile. The base image is now `node:latest`, and the image scan still passes. Nothing is vulnerable today. But the next build may pull a different image, and a scanner that reads the finished image has no rule for that. The problem is in the instructions, not in the packages.

A Dockerfile linter reads the Dockerfile itself, before anything is built. It catches risky instructions while they are still one line in a pull request.

## Five risky instructions

| Instruction | Why it is risky | Safer choice |
|---|---|---|
| No `USER`, or `USER root` last | The container runs as root. An attacker who breaks in starts with full rights inside it. | Switch to a non-root user, for example `USER node` |
| `FROM node:latest` or no tag | Each build can pull a different image, so builds are not repeatable. | Pin a version tag, or a digest |
| Secrets in `ARG` or `ENV` | `ENV` values are stored in the image metadata. `ARG` values can show up in the image history. Anyone who pulls the image can read them. | A BuildKit secret mount |
| `ADD https://...` | `ADD` fetches whatever the server returns at build time, and you cannot easily check what you got. | `COPY` for local files; a download with a checksum you verify |
| No `HEALTHCHECK` | A container that is running but stuck still looks healthy to Docker. | Add a `HEALTHCHECK`, or use probes if the image runs on Kubernetes |

A note on health checks: Kubernetes does not use the Dockerfile `HEALTHCHECK`. It uses the liveness and readiness probes in your manifests. If your image only runs on Kubernetes, ignoring this finding with a reason is a fair decision.

## How hadolint works

hadolint is a Dockerfile linter. It parses the file and checks it against rules, so it finishes in seconds and needs no Docker build.

- **DL rules** check Dockerfile practice. For example, `DL3007` warns about the `latest` tag and `DL3002` warns when the last `USER` is root.
- **ShellCheck** runs on the shell commands inside each `RUN` instruction, so quoting mistakes and unsafe shell patterns are caught too. These findings have codes that start with `SC`.
- hadolint focuses on build practice and shell. It does not look for secrets, so leave that to Trivy and to secret scanning.

When a finding does not apply, add an ignore comment on the line directly above the instruction. Put the reason on its own line above that:

```dockerfile
# Reason: curl is kept current by the scheduled rebuild. Owner: platform team
# hadolint ignore=DL3008
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
```

For settings the whole team shares, add a `.hadolint.yaml` file to the repository:

```yaml
failure-threshold: warning
ignored:
  - DL3008
```

`failure-threshold` sets the lowest severity that makes hadolint exit with an error. A rule in `ignored` is off for every Dockerfile, so prefer inline ignores for one-off cases.

## How Trivy config works

Trivy config is Trivy's misconfiguration scanner. You point it at a folder, and it checks infrastructure as code files, including Dockerfiles, Terraform files and Kubernetes manifests.

- Its Dockerfile checks focus on security: a root user, the `latest` tag, a missing health check, and secret-like names passed through `ARG` or `ENV`. The check list changes over time, so read the current list in the Trivy documentation.
- Each finding has a severity.
- It is the same tool you use for image scans, so the gate options carry over: `--severity`, `--exit-code`, the `.trivyignore` file and SARIF output.

## hadolint vs Trivy config

| | hadolint | Trivy config |
|---|---|---|
| Files | Dockerfiles only | Dockerfiles, Terraform, Kubernetes and more |
| Focus | Build practice and shell commands | Security misconfigurations |
| Exceptions | Inline ignore comments, `.hadolint.yaml` | `.trivyignore`, severity filters |
| Fits with | A single fast binary | Your existing Trivy image gates |

Many teams run both. They are fast, they finish before the build starts, and together they cover practice and security.

## Worked example

This Dockerfile makes four of the mistakes above:

```dockerfile
FROM node:latest
ARG NPM_TOKEN
ENV NPM_TOKEN=$NPM_TOKEN
ADD https://example.com/config.tar.gz /app/
COPY . /app
CMD ["node", "/app/server.js"]
```

- `hadolint Dockerfile` flags the `latest` tag with its rule code and line number. It says nothing about the token, because hadolint does not look for secrets.
- `trivy config .` reports the root user, the `latest` tag and the missing health check. Its check for secret-like names in `ARG` and `ENV` can flag the token too.
- Whether the `ADD` download is flagged depends on the rule, so review that line yourself.

The fixed version:

```dockerfile
FROM node:22-slim
WORKDIR /app
COPY package*.json ./
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc npm ci --omit=dev

COPY . .
USER node
HEALTHCHECK CMD ["node", "healthcheck.js"]
CMD ["node", "server.js"]
```

It pins a version tag and reads the npm credentials from a BuildKit secret mount. The secret is available to that one `RUN` step and is not saved in any layer. You pass it at build time with `docker build --secret id=npmrc,src=$HOME/.npmrc .`. The image then switches to the non-root `node` user that the base image provides, and adds a health check (this assumes the app ships a `healthcheck.js` script). A version tag still moves when the publisher updates it; pinning by digest fixes that, at the cost of more updates to manage.

## Running both in CI

```yaml
name: dockerfile-lint
on:
  pull_request:
permissions:
  contents: read
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: hadolint
        run: docker run --rm -i hadolint/hadolint < Dockerfile
      - name: Trivy config
        run: docker run --rm -v "$PWD:/src" aquasec/trivy config --severity HIGH,CRITICAL --exit-code 1 /src
```

In your own repository, pin the action to a full commit SHA and pin both tool images to a version tag or digest. Check the current releases before you choose them.

## Try it

1. Open a Codespace on your fork, or any terminal with Docker.
2. Create a folder and a risky Dockerfile:

```bash
mkdir lint-demo && cd lint-demo
cat > Dockerfile <<'EOF'
FROM node:latest
ARG NPM_TOKEN
ENV NPM_TOKEN=$NPM_TOKEN
WORKDIR /app
COPY . .
CMD ["node", "server.js"]
EOF
```

3. Run hadolint: `docker run --rm -i hadolint/hadolint < Dockerfile`. You should see a line with a line number, the code `DL3007` and a severity.
4. Run Trivy config: `docker run --rm -v "$PWD:/src" aquasec/trivy config /src`. You should see a table of Dockerfile findings, each with a severity, including the root user and the `latest` tag.
5. Change the first line to `FROM node:22-slim`, add `USER node` before `CMD`, and run both commands again. The root user and `latest` tag findings are gone. The health check finding stays until you add one.
6. Clean up: `cd .. && rm -rf lint-demo`, then `docker rmi hadolint/hadolint aquasec/trivy`.

## Common mistakes

- Ignoring a rule for the whole repository in `.hadolint.yaml` when only one line needed an exception.
- Adding an ignore comment with no reason, so nobody knows later why it is there.
- Assuming hadolint will catch a secret in `ENV`. It does not look for secrets.
- Running the lint tools from their own `latest` image tag, the same mistake the linters warn about.
- Treating a clean image scan as proof that the Dockerfile is safe.

## Key terms

- **Linter**: a tool that checks a file against rules without running or building it.
- **hadolint**: a Dockerfile linter with `DL` rules and ShellCheck for `RUN` commands.
- **Trivy config**: Trivy's misconfiguration scanner for infrastructure as code files, including Dockerfiles.
- **Misconfiguration**: a setting that is valid but unsafe, such as running as root.
- **BuildKit secret mount**: a way to give a `RUN` step a secret without storing it in the image.
- **Inline ignore**: a comment that turns off one rule for one instruction.
