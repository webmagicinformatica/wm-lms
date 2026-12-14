# Lab: Add a Postgres service container to the test job

**Goal**

You give the `test` job a real Postgres database in a service container, with a health check so the steps wait until it is ready. Then you read the container start-up in the logs and query the database from a step.

**Where and cost**

- **Environment:** GitHub Codespaces for editing, and the **Actions** tab for reading runs.
- **Time:** about 10 minutes.
- **Cost:** none within the free Codespaces and Actions allowances. Stop the Codespace when you take a break.

**Before you start**

Continue in your Codespace from **Lab: A job graph with needs and conditions**, with `.github/workflows/graph-lab.yml` open. Make sure you are on `main` (`git checkout main`).

The YAML below sets `DATABASE_URL`. If the app's README names a different variable for the database connection, add that name next to `DATABASE_URL` with the same value.

## Add the service and the database check

1. Replace the whole `test` job with this version. The `lint` and `build` jobs stay as they are.

```yaml
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: app_test
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    env:
      DATABASE_URL: postgres://postgres:postgres@localhost:5432/app_test
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then npm ci; else npm install; fi
      - name: Check the database is reachable
        run: docker exec ${{ job.services.postgres.id }} psql -U postgres -d app_test -c "SELECT 1;"
      - name: Run tests
        run: npm run test --if-present
      - name: Notify on failure
        if: failure()
        run: echo "::error::Tests failed. A real workflow would send a message to the team here."
```

2. Save the file. Here is what each part of the `services` block does:

| Part | What it does |
|---|---|
| `services.postgres` | Starts a Postgres container for this job and stops it when the job ends. |
| `env` (in the service) | Sets the database password and creates a database called `app_test`. |
| `ports: 5432:5432` | Maps the container port to the runner. The job runs directly on the runner, so your steps connect to `localhost:5432`. |
| `options` with `--health-cmd` | Adds a Docker health check. The runner waits until Postgres reports healthy before it starts your steps. |
| `job.services.postgres.id` | The container's ID from the `job` context. The check step uses it to run `psql` inside the container. |

The `postgres:16` tag works, but a newer one may exist when you take this lab. You can check the Postgres image page on Docker Hub. Service containers only run on Linux runners, so keep this job on `ubuntu-latest`.

## Push and read the logs

3. Commit and push with the message `Add Postgres service to graph lab` (Source Control view, **Commit**, **Sync Changes**), or in the terminal:

```bash
git add .github/workflows/graph-lab.yml
git commit -m "Add Postgres service to graph lab"
git push
```

4. Open **Actions > Graph lab** and select the newest run. Open the `test` job's logs:
   - Expand **Initialize containers**. You'll see the runner pull the Postgres image, start the container and wait for its health check to pass.
   - Expand **Check the database is reachable**. The output shows a small table with a column called `?column?`, the value `1`, and the text `(1 row)`.
   - **Notify on failure** shows as skipped, because nothing failed.
5. The graph is the same as before: `lint` and `test` in parallel, `build` after them.

| What you see | Likely cause and fix |
|---|---|
| **Check the database is reachable** fails | Check that the `services` block is inside the `test` job, at the same level as `steps`, and that the service is named `postgres`. |
| **Run tests** fails | The app's tests may expect a different database variable name or schema. Read the first error in the log and check the app's README. |

**Check your work**

- The `test` job log shows **Initialize containers** starting Postgres and waiting for it to be healthy.
- **Check the database is reachable** prints the value `1` and `(1 row)`, and the run is green.

**Clean up**

Nothing to delete. Keep the Codespace and `graph-lab.yml`: the next lab turns `test` into a matrix. If you are taking a break, stop the Codespace (Command Palette, `Codespaces: Stop Current Codespace`).
