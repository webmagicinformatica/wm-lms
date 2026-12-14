# Lab: Cache npm downloads and keep the test report

**Goal**

You add dependency caching with a lock-file hash key to **Lab CI** and time a warm run against your cold run. In the same change, you save the test output as an artifact that is kept for 7 days.

**Where and cost**

- **Environment:** the GitHub web UI. A Codespace or local clone is optional, only for the CLI fallbacks.
- **Time:** about 15 minutes.
- **Cost:** nothing on a public fork. A private fork uses a few of your free monthly Actions minutes and a little artifact and cache storage.

**Before you start**

Continue in your fork from **Lab: Time a cold run and pass a version between jobs**, with your timing table at hand.

You cache npm's download folder, `~/.npm`, not `node_modules`, because `npm ci` deletes `node_modules` before it installs. The cache key works like this:

- **The key** includes a hash of `package-lock.json`. When the lock file changes, the key changes, so you never restore stale dependencies.
- **The `restore-keys` prefix** is a fallback. On a miss, the action restores the newest cache that starts with that prefix.

## Part 1: Add the cache and the artifact

1. On the **Code** tab, open `.github/workflows/lab-ci.yml` and click the pencil icon (**Edit this file**).
2. Replace the whole `test` job with this version. The `version` and `build` jobs stay as they are.

```yaml
  test:
    runs-on: ubuntu-latest
    steps:
      - name: Check out the code
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Cache npm downloads
        id: npm-cache
        uses: actions/cache@v4
        with:
          path: ~/.npm
          key: ${{ runner.os }}-npm-${{ hashFiles('**/package-lock.json') }}
          restore-keys: |
            ${{ runner.os }}-npm-

      - name: Show cache result
        env:
          CACHE_HIT: ${{ steps.npm-cache.outputs.cache-hit }}
        run: echo "Exact cache hit: ${CACHE_HIT:-false}"

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        id: test
        shell: bash
        run: npm test 2>&1 | tee test-report.txt

      - name: Upload the test report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: test-report
          path: test-report.txt
          retention-days: 7
```

What changed in the test steps:

- **Run tests** now copies its output into `test-report.txt` with `tee`. It sets `shell: bash` explicitly. When you leave out `shell:`, the runner uses `bash -e`. With an explicit `shell: bash`, it uses `bash -eo pipefail`, so a failing `npm test` still fails the step even though its output goes through a pipe.
- **Upload the test report** keeps the file for 7 days instead of the default 90. It uses `if: always()` so you get the report even when tests fail.

3. Commit to `main` with the message `Lab CI: add npm cache`.

## Part 2: Read the cache miss, then time a warm run

1. Open **Actions > Lab CI** and click the run **Lab CI: add npm cache**. Open the **test** job and check two steps:
   - Expand **Cache npm downloads**. The log says the cache was not found for the input keys, because this is the first time this key is used.
   - Near the bottom, expand **Post Cache npm downloads**. The log says the cache was saved with a key like `Linux-npm-<hash>`. The cache is saved only when the job succeeds.
2. Record this run in the **Cache miss** row. It is often no faster than the cold run, and can be slightly slower, because it also uploads the cache.
3. In the left sidebar of the **Actions** tab, under **Management**, click **Caches**. You see one entry with the `Linux-npm-` key and its size.
4. Go back to the run page. Click **Re-run jobs > Re-run all jobs**, then confirm with **Re-run jobs**. This starts attempt #2 on the same commit, so the lock file and the key are the same.
5. When it finishes, open the **test** job and check three steps:
   - **Cache npm downloads** says the cache was restored from the key.
   - **Show cache result** prints `Exact cache hit: true`.
   - **Post Cache npm downloads** says a cache hit occurred on the primary key, so it does not save again.
6. Record the **Install dependencies** time and **Total duration** in the **Warm run** row.

The install step should be shorter than in the cold run. For a small app the gain may be only a few seconds, because `npm ci` still unpacks every package. The gain grows with the number of dependencies.

**Built-in alternative:** `actions/setup-node` can do the same caching for you. Add `cache: npm` under its `with:` and remove the separate cache step. You use `actions/cache` here so you can see the key and `restore-keys` yourself.

## Part 3: Download the artifact

1. On the run's **Summary** page, scroll down to the **Artifacts** section. You see `test-report` with its size.
2. Click the name `test-report`. Your browser downloads a zip file. Open it and check that `test-report.txt` contains your test output.

CLI fallback to download the artifact (replace the run ID with the one from `gh run list`):

```bash
gh run download <run-id> --name test-report
cat test-report.txt
```

`gh run download` unzips the artifact into the current folder, so `cat` prints the test output.

To see when the artifact expires, list the run's artifacts through the REST API. Replace `OWNER/REPO` with your fork, for example `octo-user/octo-app`:

```bash
gh api repos/OWNER/REPO/actions/runs/<run-id>/artifacts --jq '.artifacts[] | {id, name, expires_at}'
```

The `expires_at` date is about 7 days after the run, not 90.

**Check your work**

- **The warm run is faster.** In your table, the **Install dependencies** time for the warm run is lower than for the cold run, and **Show cache result** printed `Exact cache hit: true`.
- **The artifact downloads from the UI.** Clicking `test-report` under **Artifacts** downloads a zip file that contains `test-report.txt`.

**Clean up**

Keep `lab-ci.yml` and the npm cache: the next lab adds a summary and reuses the cache. The `test-report` artifact on this run expires in 7 days; you can delete it now with the trash can icon next to it under **Artifacts**.
