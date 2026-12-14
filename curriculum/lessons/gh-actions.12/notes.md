# Service containers for databases and queues

Your integration tests pass on your laptop, where a database is always running in the background. Then they run in a pipeline. Each job starts on a fresh machine with no database, so every test that touches one fails with a connection error. Service containers solve this. You ask the runner to start a database or a queue next to your job, just for that job, and to remove it when the job ends.

## What a service container is

A service container is a Docker container that the runner starts for one job. You declare it under the `services:` key inside that job.

- Each service has a **label** and an **image**. The label is the key you write under `services:`, such as `postgres` or `redis`. The image is the container image to run.
- Typical choices are Postgres or MySQL for databases, and Redis or RabbitMQ for queues and caches. Other images work too. For an image in a private registry, add `credentials`.
- The runner creates the service containers before your first step runs. It removes them when the job finishes, whether the job passed or failed.
- Services belong to one job. If another job also needs a database, it declares its own service.
- Service containers need Docker, so they only work on **Linux runners**: GitHub-hosted Ubuntu runners, or self-hosted Linux runners with Docker installed. Windows and macOS runners can't use them.

## How it works

When a job with services starts, the runner works through this order:

1. It creates a Docker network for the job and pulls each service image.
2. It starts the service containers on that network.
3. If a service has a health check, the runner waits until the container reports healthy.
4. It runs your steps.
5. When the steps are done, it stops and removes the service containers, so the next job starts with a clean database.

In the run log you can see this as an **Initialize containers** step near the start and a **Stop containers** step at the end.

The health check matters more than it looks. A database container needs a few seconds before it accepts connections. Without a health check, your tests can start too early and fail with a connection error that has nothing to do with your code. You add the health check through `options`, which passes extra Docker options to the container. The Postgres image includes the `pg_isready` tool, and the Redis image includes `redis-cli`, so both make good health commands.

## Keys you can set on a service

| Key | What it does |
|---|---|
| `image` | The container image to run, for example `postgres:17` |
| `env` | Environment variables for the container, such as a test password |
| `ports` | Maps a container port to a port on the runner host |
| `options` | Extra Docker options, most often the health check |
| `credentials` | Username and password for a private registry |
| `volumes` | Volumes to mount into the container |

## Two ways to reach a service

Where your job runs changes how it reaches the service.

| | Job on the runner host | Job in a container (`container:`) |
|---|---|---|
| Hostname | `localhost` | The service label, for example `postgres` |
| Ports | You must map them with `ports:` | No mapping needed; containers share a Docker network |
| Port number | The host port you mapped | The service's own port, for example `5432` |

In host mode, if you list only the container port (for example `- 5432`), Docker picks a free host port for you. You read it with the `job.services` context: `${{ job.services.postgres.ports['5432'] }}`.

In container mode, `localhost` is the job container itself, not the service. Use the label.

## Worked example: Postgres on the runner host

This job runs directly on an Ubuntu runner and tests against Postgres:

```yaml
name: Integration tests

on:
  push:
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:17
        env:
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - run: npm ci
      - run: npm test
        env:
          DATABASE_URL: postgres://postgres:postgres@localhost:5432/postgres
```

Walk through it:

- `image` and `env` start Postgres and set the password the image needs. This password is a throwaway value that only exists inside this job. For anything real, use a secret.
- `ports` maps port 5432 in the container to port 5432 on the runner, so the test step connects to `localhost:5432`.
- `options` runs `pg_isready` every ten seconds, up to five retries. Your steps start only after the container reports healthy.

### The same idea from a job container

Here the job runs inside a `node:24` container, and Redis sits beside it:

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    container: node:24
    services:
      redis:
        image: redis:7
        options: >-
          --health-cmd "redis-cli ping"
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v5
      - run: npm ci
      - run: npm test
        env:
          REDIS_HOST: redis
          REDIS_PORT: 6379
```

There is no `ports:` key. The test connects to the host `redis`, the service label, on the shared network. If you wrote `localhost` here, the test would fail, because `localhost` inside the job container is the job container itself.

## Try it

1. In a test repository you own, create the file `.github/workflows/services-check.yml` with this content:

```yaml
name: Service container check

on: workflow_dispatch

jobs:
  check:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:17
        env:
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - name: Query the database
        run: psql -h localhost -U postgres -c 'SELECT version();'
        env:
          PGPASSWORD: postgres
```

2. Commit the file to the default branch.
3. Open the **Actions** tab, select **Service container check** and choose **Run workflow**.
4. Open the run and the `check` job. Expand **Initialize containers** and find where the runner pulls the image and waits for the health check.
5. Expand **Query the database**. You should see one row with the PostgreSQL version string. The Ubuntu runner image includes the `psql` client; if the command is missing, check the runner image's software list in the documentation.
6. Expand **Stop containers** at the end of the job and see the service removed.
7. Clean up: delete `services-check.yml` from the repository, or delete the test repository. The service container itself is already gone.

## Exam tips

- Services are declared per job under `services:`. The runner starts them before the steps and removes them when the job ends.
- On the runner host, connect to `localhost` through mapped `ports`. In a job container, connect to the service label; no port mapping is needed.
- A health check in `options` makes the runner wait until the service is healthy before the steps run.
- Service containers need Linux runners with Docker.
- With an unmapped host port, read the assigned port from `job.services.<label>.ports`.

## Key terms

- **Service container**: a Docker container the runner starts for one job, declared under `services:`.
- **Service label**: the name of a service in `services:`; in container mode it is also the hostname.
- **Job container**: a container that the whole job's steps run in, set with `container:`.
- **Health check**: a command Docker runs to decide whether the container is ready.
- **Port mapping**: linking a container port to a port on the runner host, set with `ports:`.
