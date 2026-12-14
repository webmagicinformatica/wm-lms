# Lab: Pass a version number from one job to the next

**Goal**

You create a new **Fast CI** workflow for the sample app and time its first, cold run. Then you compute a version number in one job, expose it as a job output with `GITHUB_OUTPUT`, and read it in a build job through `needs`.

**Where and cost**

- **Where:** the GitHub web UI (about 70%) and the workflow YAML (about 30%).
- **Time:** about 12 minutes.
- **Cost:** nothing. Your fork of the sample app is a public repository. Standard GitHub-hosted runners and artifact storage are free for public repositories. If you made your fork private, the runs use your account's included minutes and storage instead. Check the current GitHub billing documentation if that applies to you.

**Before you start**

- Have your fork of the course sample app (the small Node.js API with tests) from the first CI lab, with Actions enabled.
- Open the **Code** tab and confirm that the repository root has a `package.json` and a `package-lock.json`. The workflow below uses `npm ci`, which needs the lock file.
- Confirm that `npm test` passed in your earlier runs, so you start from a green state.
- Optional: the GitHub CLI (`gh`) in a Codespace or on your own machine, signed in with `gh auth login`.
- About action versions: this lab uses major version tags such as `actions/checkout@v5`. Each action's README shows its newest major version. If a newer one exists, it accepts the same inputs used here.

Your older starter workflow (for example "Node.js CI") will keep running next to the new one. That does no harm. To keep the run list tidy, you can disable it: **Actions** tab, select the workflow in the left list, then the **...** menu at the top right, then **Disable workflow**.

## Step 1: Time a cold run

1. In your fork, open the **Code** tab and select **Add file > Create new file**.
2. In the name box, type `.github/workflows/fast-ci.yml`. The editor creates the folders as you type the slashes.
3. Paste this workflow:

   ```yaml
   name: Fast CI

   on:
     push:
       branches: [main]
     pull_request:
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     test:
       name: Test
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v5

         - uses: actions/setup-node@v5
           with:
             node-version: 22
             package-manager-cache: false

         - name: Install dependencies
           run: npm ci

         - name: Run tests
           run: npm test
   ```

   Setting `package-manager-cache: false` stops `setup-node` from caching on its own. That way the first timing is a true cold run.

4. Select **Commit changes...**. In the dialog, enter:
   - **Commit message:** `Add Fast CI workflow`
   - **Commit directly to the `main` branch** (selected)

   Then select **Commit changes**.
5. Open the **Actions** tab. In the left list, select **Fast CI**, then select the run named **Add Fast CI workflow**.
6. Wait for it to turn green, then select the **Test** job.
7. Each step row shows its duration on the right. Write down two numbers:
   - the duration of **Install dependencies**
   - the job's total time, shown on the job's box in the run summary graph

   A small table helps:

   | Run | Install dependencies | Test job total |
   |---|---|---|
   | Cold (no cache) | | |
   | Warm (cache hit) | | |

## Step 2: Compute a version and pass it to the build job

1. Edit `fast-ci.yml` again.
2. Directly under the `jobs:` line, above `test:`, insert this job. Use a 2-space indent so that `version:` lines up with `test:`:

   ```yaml
     version:
       name: Compute version
       runs-on: ubuntu-latest
       outputs:
         app-version: ${{ steps.compute.outputs.app-version }}
       steps:
         - uses: actions/checkout@v5

         - name: Compute app version
           id: compute
           run: |
             base=$(node -p "require('./package.json').version || '0.0.0'")
             version="${base}+${GITHUB_RUN_NUMBER}.${GITHUB_SHA::7}"
             echo "app-version=${version}" >> "$GITHUB_OUTPUT"
             echo "Computed version: ${version}"
   ```

3. At the end of the file, after the last step of `test`, add the build job. Again use a 2-space indent for `build:`:

   ```yaml
     build:
       name: Build
       needs: [version, test]
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v5

         - name: Stamp the version into package.json
           env:
             APP_VERSION: ${{ needs.version.outputs.app-version }}
           run: |
             echo "Building version ${APP_VERSION}"
             npm pkg set version="${APP_VERSION}"
             npm pkg get version
   ```

   Here is the path the value takes:
   - The step writes `app-version=...` to the `GITHUB_OUTPUT` file.
   - The job exposes that value under `outputs:`.
   - The build job reads it as `needs.version.outputs.app-version`, because it lists `version` in `needs`.

4. Commit with the message `Pass version to build job`, directly to `main`.
5. Open the run. The graph shows **Compute version** and **Test** side by side, with **Build** after both.
6. Open **Build** and expand **Stamp the version into package.json**. Expect two lines:
   - `Building version 1.0.0+N.abc1234`, where your app's version, the run number and the short commit SHA replace the example values
   - the same version printed in quotes by `npm pkg get version`

**Check your work**

- The **Fast CI** run graph shows **Compute version** and **Test** side by side, with **Build** after both.
- The **Build** log shows `Building version ...` with the version that **Compute version** produced.
- Your timing table has the cold **Install dependencies** time and job total filled in.

**Clean up**

Nothing to clean up. Keep `fast-ci.yml` and your timing table: the next lab adds caching and compares against your cold time.
