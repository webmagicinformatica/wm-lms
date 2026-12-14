# Lab: Test on three Node versions and two operating systems

**Goal**

You will turn the sample app's CI workflow into a matrix that tests Node 20, 22 and 24 on Ubuntu and Windows, with one pair left out, and read the five jobs it creates on the run page.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** nothing on a free account, as long as your fork is public. Standard GitHub-hosted runners are free for public repositories. If your fork is private, every job uses your account's included Actions minutes, and Windows jobs use them faster than Linux jobs. Check the current billing documentation before you run the matrix on a private repository.

**Before you start**

- You need your fork of the course sample app (the small Node.js API with tests) with Actions enabled. You created this in the lab on your first CI workflow.
- The fork needs a working CI workflow in `.github/workflows/`. If you kept the starter template's name, the file is `.github/workflows/node.js.yml`.
- The fork should be **public**. Check the repository header, which shows **Public** next to the name.

## Step 1: Convert CI into a matrix

1. Open your fork on GitHub and go to the **Code** tab.
2. Open `.github/workflows/node.js.yml` (or your CI workflow file), then click the pencil icon (**Edit this file**).
3. Replace the contents with the workflow below.

   If you added a `paths-ignore` filter, `concurrency` or other trigger settings in earlier labs, keep your own `on:` and `concurrency:` blocks and replace only the `permissions:` and `jobs:` parts.

   ```yaml
   name: Node.js CI

   on:
     push:
       branches: [ "main" ]
     pull_request:
       branches: [ "main" ]

   permissions:
     contents: read

   jobs:
     test:
       name: test (${{ matrix.os }}, Node ${{ matrix.node }})
       runs-on: ${{ matrix.os }}
       strategy:
         fail-fast: false
         matrix:
           os: [ubuntu-latest, windows-latest]
           node: [20, 22, 24]
           exclude:
             - os: windows-latest
               node: 20
       steps:
         - uses: actions/checkout@v5
         - name: Use Node.js ${{ matrix.node }}
           uses: actions/setup-node@v5
           with:
             node-version: ${{ matrix.node }}
             cache: npm
         - run: npm ci
         - run: npm test
   ```

   Here is what each part does:
   - **`os` and `node`** are the two matrix axes: 2 operating systems × 3 Node versions = 6 combinations.
   - **`exclude`** removes Windows with Node 20, so **5 jobs** run.
   - **`fail-fast: false`** keeps the other jobs running when one fails. The default is `true`, which cancels the rest of the matrix after the first failure.
   - **`name:`** builds each job's name from the matrix values, so you can tell the jobs apart on the run page.
   - **Action versions:** if your starter workflow already uses a newer major version of `actions/checkout` or `actions/setup-node`, keep the newer one.

4. Click **Commit changes...**. In the dialog, choose **Commit directly to the `main` branch**, set Commit message to `Run CI as a Node and OS matrix`, and click **Commit changes**.
5. Open the **Actions** tab and click the new run at the top of the list.
6. On the run page, look at the job graph. It shows one matrix group with **5 jobs**:
   - `test (ubuntu-latest, Node 20)`
   - `test (ubuntu-latest, Node 22)`
   - `test (ubuntu-latest, Node 24)`
   - `test (windows-latest, Node 22)`
   - `test (windows-latest, Node 24)`

   There is no Windows, Node 20 job.
7. Wait until all 5 jobs are green. Windows jobs usually take longer to start and to install dependencies than Ubuntu jobs.

   If a Windows job fails, click it and read the first red step. The default shell on Windows runners is PowerShell, so a test script that uses Linux-only commands can fail there.

**Check your work**

- **5 matrix jobs ran.** A run of **Node.js CI** shows the 5 jobs listed above, all green, and there is no Windows, Node 20 job.

**Clean up**

Nothing to clean up. Keep the matrix CI workflow: the next lab breaks one of its jobs, and later labs build on it.
