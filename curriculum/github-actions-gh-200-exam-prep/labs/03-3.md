# Lab: A Node version matrix and a flaky step

**Goal**

You turn the `test` job into a matrix of two Node.js versions, so two test jobs run beside `lint`. Then you add a "flaky" step with `continue-on-error: true` and print its `outcome` and `conclusion` to see how they differ.

**Where and cost**

- **Environment:** GitHub Codespaces for editing, and the **Actions** tab for reading runs.
- **Time:** about 12 minutes.
- **Cost:** none within the free Codespaces and Actions allowances. Each push now starts four Linux jobs.

**Before you start**

Continue in your Codespace from **Lab: Add a Postgres service container to the test job**, on `main`, with `.github/workflows/graph-lab.yml` open.

## Turn test into a matrix

1. Replace the top of the `test` job, from `test:` down to `runs-on:`, so that the job starts like this. Keep the `services`, `env` and `steps` blocks exactly as they are:

```yaml
  test:
    name: Test (${{ matrix.os }}, Node ${{ matrix.node }})
    strategy:
      matrix:
        os: [ubuntu-latest]
        node: [22, 24]
    runs-on: ${{ matrix.os }}
```

2. In the `test` job's `setup-node` step, change `node-version: 24` to read the version from the `matrix` context:

```yaml
      - uses: actions/setup-node@v5
        with:
          node-version: ${{ matrix.node }}
```

3. In **Notify on failure**, change the message so it names the version: `"::error::Tests failed on Node ${{ matrix.node }}. A real workflow would send a message to the team here."`
4. Save the file. The matrix has one operating system and two Node versions, so it creates 1 × 2 = 2 jobs. There is no `include` or `exclude` yet. Service containers only run on Linux runners, so keep `os` set to `ubuntu-latest`. If your app supports other Node versions, use those instead, and check the Node.js release schedule for the versions that are currently supported.

Because `test` is now a matrix job, `needs: [lint, test]` in `build` waits for **both** test jobs as well as `lint`.

## Add a flaky step and print its outcome and conclusion

5. In the `build` job, add these two steps at the end, after **Main branch only**:

```yaml
      - name: Flaky step
        id: flaky
        continue-on-error: true
        run: |
          echo "Pretending to call an unreliable service..."
          exit 1
      - name: Show flaky result
        run: echo "flaky outcome=${{ steps.flaky.outcome }} conclusion=${{ steps.flaky.conclusion }}"
```

6. Save the file. The flaky step always exits with code 1, so it really fails. Because of `continue-on-error: true`, its `outcome` (the result before `continue-on-error` is applied) is `failure`. Its `conclusion` (the result after it is applied) is `success`, and the job carries on.

## Check the full file

7. Your `test` and `build` jobs should now match this. The `lint` job is unchanged from the first lab.

```yaml
  test:
    name: Test (${{ matrix.os }}, Node ${{ matrix.node }})
    strategy:
      matrix:
        os: [ubuntu-latest]
        node: [22, 24]
    runs-on: ${{ matrix.os }}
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
          node-version: ${{ matrix.node }}
      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then npm ci; else npm install; fi
      - name: Check the database is reachable
        run: docker exec ${{ job.services.postgres.id }} psql -U postgres -d app_test -c "SELECT 1;"
      - name: Run tests
        run: npm run test --if-present
      - name: Notify on failure
        if: failure()
        run: echo "::error::Tests failed on Node ${{ matrix.node }}. A real workflow would send a message to the team here."

  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then npm ci; else npm install; fi
      - name: Build
        run: npm run build --if-present
      - name: Main branch only
        if: github.ref == 'refs/heads/main'
        run: echo "This run is on main, so a release step would go here."
      - name: Flaky step
        id: flaky
        continue-on-error: true
        run: |
          echo "Pretending to call an unreliable service..."
          exit 1
      - name: Show flaky result
        run: echo "flaky outcome=${{ steps.flaky.outcome }} conclusion=${{ steps.flaky.conclusion }}"
```

## Push and read the job graph and logs

8. Commit and push with the message `Add matrix and flaky step`, or in the terminal:

```bash
git add .github/workflows/graph-lab.yml
git commit -m "Add matrix and flaky step"
git push
```

9. Open **Actions > Graph lab** and select the newest run. On the **Summary** page:
   - `lint` and the `test` matrix sit side by side. Expand the matrix box to see `Test (ubuntu-latest, Node 22)` and `Test (ubuntu-latest, Node 24)`.
   - `build` sits to the right, with lines from both `lint` and `test`. It starts only after all three jobs have finished.
10. Select the `build` job:
    - **Flaky step** is marked as failed and prints its "Pretending..." line. The job continues anyway.
    - Expand **Show flaky result**. The log line reads `flaky outcome=failure conclusion=success`.
    - The `build` job and the whole run still finish green.

**Check your work**

You're done when the run started by your latest push shows all of these:

- The job graph shows `lint` and two `test` jobs (Node 22 and Node 24) running in parallel, and `build` running after them.
- The `build` job log contains the line `flaky outcome=failure conclusion=success`.
- The run as a whole is green, even though **Flaky step** failed.

**Clean up**

1. Stop the Codespace. Inside the editor, open the Command Palette with **Ctrl+Shift+P** (**Cmd+Shift+P** on macOS), type `Codespaces: Stop Current Codespace` and press Enter. You can also go to `https://github.com/codespaces`, select **...** next to the codespace and select **Stop codespace**. A stopped codespace no longer uses compute hours. It still uses some storage until you delete it, so delete it from the same menu if you won't come back to it.
2. If `lab-branch` from the optional exercise still exists, delete it with `git push origin --delete lab-branch`, or from **Code > Branches**.
3. Optional: `graph-lab.yml` runs on every push. To pause it without deleting it, go to **Actions**, select **Graph lab**, select **...** at the top right and choose **Disable workflow**. You can enable it again from the same menu later.
