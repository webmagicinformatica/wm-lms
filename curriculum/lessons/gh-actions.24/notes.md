# Running jobs in containers

## What it is and why it matters

Your tests pass on your laptop, then fail in CI because the runner has a different version of a tool. Or the hosted runner image updates, and a build that worked last week breaks. A **job container** is one way to stop this.

A container image packages an operating system base, tools and libraries into one unit. When you add the `container` key to a job, GitHub Actions starts that image and runs the job inside it. Every `run:` step in the job executes inside the container, not directly on the runner machine. The tools your steps see come from your image, so you get the same toolchain on every run.

The runner's own preinstalled software can change when the hosted image is updated. Your container tag changes only when you change it.

## How it works

When the job starts:

1. The runner, which must be a Linux machine with Docker, pulls your image from a registry.
2. It creates the container and mounts the job's workspace into it, so files you check out stay there from one step to the next.
3. The container stays idle in the background, and the runner executes each step inside it, one after another.
4. If the job also has service containers, the runner puts them on the same Docker network as the job container, so they can reach each other by name.

Actions run there too. JavaScript actions run inside your container, so a very minimal image can be missing tools that some actions expect, such as `git` or `bash`. For example, `actions/checkout` can still download the files without `git`, but you lose the Git history and Git commands. If `bash` is not in the image, `run:` steps fall back to `sh`.

## Key options

The short form is a single image name: `container: node:22-bookworm`. The full form is a mapping:

| Key | What it does |
|---|---|
| `image` | The image to run the job in |
| `credentials` | `username` and `password` for a private registry |
| `env` | Environment variables set inside the container |
| `ports` | Ports to expose on the container |
| `volumes` | Extra volumes to mount |
| `options` | Extra Docker create options (some are not supported; check the documentation) |

For a private image, add credentials from your secrets. For GitHub Container Registry, the job's `GITHUB_TOKEN` needs `packages: read`:

```yaml
container:
  image: ghcr.io/my-org/build-tools:1.4.0
  credentials:
    username: ${{ github.actor }}
    password: ${{ secrets.GITHUB_TOKEN }}
```

## Job containers vs service containers

| | Job container | Service container |
|---|---|---|
| Where your steps run | Inside it | Alongside it |
| How many per job | One, with `container:` | Several, under `services:`, each with a label |
| Typical use | Your toolchain | A database, cache or queue your tests talk to |

## Reaching a service

How your steps reach a service depends on where the job runs:

- **Job in a container:** use the service label as the host name, on the service's normal port (for Postgres, 5432). No port mapping is needed.
- **Job on the runner host:** there is no shared container network for your steps. Map the port with `ports:` and connect to `localhost`.

```yaml
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: example
        ports:
          - 5432:5432
```

In both cases, add health check `options` so the runner waits until the service is ready before your steps start.

## Limits

- **Linux only.** Job containers, service containers and Docker container actions all need a Linux runner. On Windows or macOS runners the `container` key is not supported.
- On GitHub-hosted runners that means an Ubuntu runner. On a self-hosted runner, Linux with Docker installed.
- **Pin the image.** Use a specific tag, or an image digest, rather than `latest`, which can move under you.
- **Pull time.** On hosted runners each job starts on a fresh machine, so the image is pulled again every time. A large image adds time to every job.

## Worked example

A test job for a Node.js project with a Postgres database:

```yaml
name: Tests in a container
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    container:
      image: node:22-bookworm
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: example
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v5
      - run: npm ci
      - run: npm test
        env:
          DATABASE_URL: postgres://postgres:example@postgres:5432/postgres
```

The job runs on an Ubuntu runner inside a Node 22 image based on Debian bookworm. The `services` block starts Postgres from its own image, with the password set through an environment variable. The steps check out the code, install dependencies with `npm ci` and run the tests. Look at the database address: the host is `postgres`, the service label, not `localhost`. That works because the job itself is in a container.

## Try it

1. In any repository you own, create `.github/workflows/container-check.yml` with this content and commit it to the default branch:

```yaml
name: Container check
on: workflow_dispatch
jobs:
  on-host:
    runs-on: ubuntu-latest
    steps:
      - run: node --version
      - run: cat /etc/os-release
  in-container:
    runs-on: ubuntu-latest
    container: node:22-bookworm
    steps:
      - run: node --version
      - run: cat /etc/os-release
```

2. Open **Actions**, select **Container check**, then **Run workflow**.
3. Open the `on-host` job. The OS release shows Ubuntu, and Node is whatever the runner image ships.
4. Open the `in-container` job. You should see an extra step that initialises the container, the OS release shows Debian, and Node reports a 22 version.
5. Clean up: delete `container-check.yml` and commit, or delete the repository if you created it for this.

## Exam tips

- `container` is set per job, under `jobs.<job_id>`, and every step of that job runs inside the image.
- Job containers, service containers and Docker container actions need a Linux runner. A Windows or macOS runner is the wrong answer.
- From a containerized job, reach a service by its label. From the runner host, map `ports` and use `localhost`.
- A private image needs `credentials` with a username and a password or token from secrets.
- Know the short string form and the full mapping form of `container`.

## Key terms

- **Job container:** the image a whole job runs in, set with `container:`.
- **Service container:** a side container, such as a database, set under `services:`.
- **Service label:** the key under `services:`; it is also the host name from a job container.
- **Image tag / digest:** a name or content hash that selects one version of an image.
- **Health check:** a Docker option that tells the runner when a service is ready.
