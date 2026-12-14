# Lab: Add a Postgres service and reuse steps with YAML anchors

**Goal**

You give the `test` job a real PostgreSQL database that runs as a service container with a health check, and prove the job can reach it. Then you replace the three repeated setup steps with YAML anchors and aliases, so they are written once.

**Where and cost**

- **Where:** GitHub Codespaces (about 60%: the editor, Source Control view and the Actions tab) and YAML (about 40%).
- **Time:** about 13 minutes.
- **Cost:** none if you stay inside the free plans. Your fork of the sample app is public, so GitHub-hosted runner minutes are free. Codespaces gives personal accounts a free monthly allowance; this lab uses a small part of it, as long as you stop the Codespace when the section is done.

**Before you start**

Continue in your Codespace from **Lab: Run steps only on main or only on failure**, with `.github/workflows/integration.yml` open.

## Step 1: Add the Postgres service container

1. In the `test` job, between `runs-on: ubuntu-latest` and `steps:`, add this block at the same indentation as `runs-on`:

    ```yaml
        services:
          postgres:
            image: postgres:16
            env:
              POSTGRES_USER: app
              POSTGRES_PASSWORD: app-test-password
              POSTGRES_DB: app_test
            ports:
              - 5432:5432
            options: >-
              --health-cmd pg_isready
              --health-interval 10s
              --health-timeout 5s
              --health-retries 5
        env:
          DATABASE_URL: postgres://app:app-test-password@localhost:5432/app_test
    ```

2. In the same job, add this step between **Install dependencies** and **Run tests**:

    ```yaml
          - name: Check the database connection
            run: psql "$DATABASE_URL" -c 'SELECT version();'
    ```

3. Read it before you move on:
    - `services.postgres` starts a PostgreSQL container next to the job.
    - The `options` lines are a **health check**. The job waits until `pg_isready` reports that the database accepts connections, so your tests don't start too early.
    - The job runs directly on the runner host, not in a container. That is why it reaches the database at `localhost:5432` through the mapped port.
    - The password is a throwaway value for a database that exists only while the job runs. For real credentials, use secrets instead.
    - The **Check the database connection** step proves the job can reach the database. The `psql` client comes with the Ubuntu runner image. If your tests use a database, they can read `DATABASE_URL`.

## Step 2: Reuse the setup steps with YAML anchors

4. The three setup steps now appear three times. An **anchor** (`&name`) labels a node, and an **alias** (`*name`) repeats it. Select everything in `integration.yml` and replace it with this final version, which also contains the service from Step 1 and the conditional steps from the previous lab:

    ```yaml
    name: Integration tests

    on:
      push:
        branches: [main]
      pull_request:
        branches: [main]
      workflow_dispatch:

    permissions:
      contents: read

    jobs:
      lint:
        runs-on: ubuntu-latest
        steps:
          - &checkout
            name: Check out the code
            uses: actions/checkout@v5
          - &setup-node
            name: Set up Node.js
            uses: actions/setup-node@v5
            with:
              node-version: 22
          - &install
            name: Install dependencies
            run: npm ci
          - name: Lint
            run: npm run lint --if-present

      test:
        runs-on: ubuntu-latest
        services:
          postgres:
            image: postgres:16
            env:
              POSTGRES_USER: app
              POSTGRES_PASSWORD: app-test-password
              POSTGRES_DB: app_test
            ports:
              - 5432:5432
            options: >-
              --health-cmd pg_isready
              --health-interval 10s
              --health-timeout 5s
              --health-retries 5
        env:
          DATABASE_URL: postgres://app:app-test-password@localhost:5432/app_test
        steps:
          - *checkout
          - *setup-node
          - *install
          - name: Check the database connection
            run: psql "$DATABASE_URL" -c 'SELECT version();'
          - name: Run tests
            run: npm test
          - name: Notify on failure
            if: failure()
            run: echo "Tests failed on $GITHUB_REF_NAME at commit $GITHUB_SHA. A real team would post this to chat."

      build:
        needs: [lint, test]
        runs-on: ubuntu-latest
        steps:
          - *checkout
          - *setup-node
          - *install
          - name: Build
            run: npm run build --if-present
          - name: Main branch only
            if: github.ref == 'refs/heads/main'
            run: echo "This run is on main, so a later stage could publish from here."
    ```

5. Expand the aliases in your head. Each `- *checkout` line is read exactly as the full **Check out the code** step defined in `lint`. The anchors are defined once, in `lint`, and used in `test` and `build`. An anchor must come before its alias in the file.

    This lab uses only plain anchors and aliases on whole steps, which is the simplest pattern. Before you use other YAML features such as `<<` merge keys, check the GitHub Actions workflow syntax documentation for what is currently supported.
6. If you installed the GitHub Actions extension, look for red underlines in the editor. There should be none. Save the file with **Ctrl+S** (**Cmd+S** on macOS).

## Step 3: Push and read the graph

7. Commit with the message `Add Postgres service and YAML anchors`, and click **Sync Changes** (or use the terminal fallback from the first lab of this section).
8. In **Actions > Integration tests**, open the newest run. The graph still shows `lint` and `test` side by side and `build` after both.
9. Click the **test** job. Expand **Initialize containers**. You should see the `postgres:16` image being pulled and the job waiting for the service to become healthy.
10. Expand **Check the database connection**. You should see a single row that starts with `PostgreSQL 16`.
11. Check that **Notify on failure** is skipped and that **Main branch only** in `build` still ran. The aliased steps behave exactly like the full steps did.

---

**Check your work**

You are done when all of these are true for this section:

- [ ] The graph of an **Integration tests** run shows `lint` and `test` side by side, and `build` connected after both.
- [ ] The run for **Break a test on purpose** shows `test` failed, `build` skipped and the **Notify on failure** step ran.
- [ ] The green runs show **Notify on failure** as skipped.
- [ ] The `test` job's **Check the database connection** step printed a PostgreSQL version line.
- [ ] Your committed `integration.yml` uses `&checkout`, `&setup-node` and `&install` once each, and aliases them in the other jobs.

**Clean up**

1. Stop the Codespace so it stops using your free hours. Go to `https://github.com/codespaces`, click the **...** menu next to your Codespace, and choose **Stop codespace**.

   From inside the Codespace, you can instead open the Command Palette (**Ctrl+Shift+P**, or **Cmd+Shift+P** on macOS) and run **Codespaces: Stop Current Codespace**.

   CLI fallback, from any machine with the GitHub CLI signed in:

   ```bash
   gh codespace stop
   ```

   It asks you to pick the Codespace if you have more than one. Then it confirms that the Codespace is stopping.
2. Keep the `integration.yml` workflow in your fork. Later labs build on it.
