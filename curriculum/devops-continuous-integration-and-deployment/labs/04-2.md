# Lab: Cache dependencies and keep the test report as an artifact

**Goal**

You add dependency caching to **Fast CI** and time a warm run against your cold run. Then you save the test output to a file and keep it as an artifact for 7 days, so you can download it from the run page.

**Where and cost**

- **Where:** the GitHub web UI (about 70%) and the workflow YAML (about 30%). The `gh` CLI is an optional fallback for one check.
- **Time:** about 13 minutes.
- **Cost:** nothing. Your fork of the sample app is a public repository. Standard GitHub-hosted runners and artifact storage are free for public repositories. If you made your fork private, the runs use your account's included minutes and storage instead. Check the current GitHub billing documentation if that applies to you.

**Before you start**

Continue in your fork from **Lab: Pass a version number from one job to the next**. You need `fast-ci.yml` with the `version`, `test` and `build` jobs, and your timing table with the cold run filled in.

## Step 1: Add dependency caching and time a warm run

1. Open **Code > .github/workflows/fast-ci.yml** and select the pencil icon (**Edit this file**).
2. Between the `actions/setup-node@v5` step and the **Install dependencies** step, insert this step. Keep the 6-space indent so that `- name:` lines up with the other steps:

   ```yaml
         - name: Cache npm downloads
           id: npm-cache
           uses: actions/cache@v4
           with:
             path: ~/.npm
             key: lab-npm-${{ runner.os }}-${{ hashFiles('package-lock.json') }}
             restore-keys: |
               lab-npm-${{ runner.os }}-
   ```

   This caches npm's download folder (`~/.npm`), not `node_modules`. The key changes whenever `package-lock.json` changes, so a stale cache is never an exact match. `restore-keys` lets a run fall back to the newest older cache with the same prefix.

3. Select **Commit changes...**. Use the message `Cache npm downloads`, keep **Commit directly to the `main` branch** selected, and select **Commit changes**.
4. Open the new run, then the **Test** job, and expand **Cache npm downloads**. You should see `Cache not found for input keys: lab-npm-Linux-...`. This run is still cold.
5. Near the bottom of the job, expand **Post Cache npm downloads**. You should see `Cache saved with key: lab-npm-Linux-...`. The cache is saved only when the job succeeds.
6. Optional check: in the **Actions** tab, in the left sidebar under **Management**, select **Caches**. A cache whose key starts with `lab-npm-Linux-` is listed.
7. Start a warm run. Go to **Actions > Fast CI**, open the **Run workflow** drop-down on the right, keep **Branch: main**, and select **Run workflow**.
8. Open that run's **Test** job. Expand **Cache npm downloads**. It now shows `Cache restored from key: lab-npm-Linux-...`.
9. Write down the warm **Install dependencies** time and the job total in your table.

The sample app is small, so the saving may be only a few seconds. The `Cache restored from key` line is the real proof that the cache works. On larger projects the gap grows.

## Step 2: Upload the test report as an artifact

1. Edit `fast-ci.yml`. In the `test` job, replace the whole **Run tests** step with this version, which also saves the output to a file:

   ```yaml
         - name: Run tests
           id: tests
           run: |
             set -o pipefail
             npm test 2>&1 | tee test-report.txt
   ```

   The default `bash` shell on Ubuntu runners does not set `pipefail`. Without that line, a failing `npm test` would be hidden behind `tee`, and the step would pass.

2. Directly after that step, add the upload step:

   ```yaml
         - name: Upload test report
           if: always()
           uses: actions/upload-artifact@v5
           with:
             name: test-report
             path: test-report.txt
             retention-days: 7
   ```

   `if: always()` uploads the report even when the tests fail, which is exactly when you need it. `retention-days: 7` overrides the default of 90 days for this artifact.

3. Commit with the message `Upload test report`, directly to `main`.
4. When the run finishes, scroll to the bottom of the run summary page to the **Artifacts** section. Select **test-report** to download a zip file. Open it and check that it contains `test-report.txt` with your test output.

CLI fallback. Run this from a clone of your fork, for example in a Codespace. Replace `<run-id>` with the number at the end of the run's URL:

```bash
gh run download <run-id> --name test-report --dir report
cat report/test-report.txt
```

Expect the test output to print. To check the retention, run this:

```bash
gh api 'repos/{owner}/{repo}/actions/artifacts' --jq '.artifacts[] | {name, expires_at}'
```

The `test-report` entry shows an `expires_at` date about 7 days after the run.

**Check your work**

- **The warm run is faster.** Your table shows a shorter **Install dependencies** time on the warm run than on the cold run. The warm run's **Cache npm downloads** step logs `Cache restored from key: lab-npm-Linux-...`.
- **The artifact downloads from the UI.** **test-report** appears under **Artifacts** on the run page and downloads as a zip that contains `test-report.txt`.

**Clean up**

Nothing to clean up. The `test-report` artifacts expire on their own after 7 days, and GitHub evicts unused caches automatically. Keep `fast-ci.yml`: the next lab adds a summary and a lint check to it.
