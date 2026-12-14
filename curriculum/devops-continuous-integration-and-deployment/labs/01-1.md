# Lab: Fork the sample app and add the Node.js starter workflow

**Goal**

You will fork a small Node.js API, turn on GitHub Actions for it and add the Node.js starter workflow without leaving the browser. Then you'll map each line of the YAML to what actually ran: the events, the job, the runner and the steps.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** free. Your fork of the sample app is a public repository, and standard GitHub-hosted runners are free for public repositories. Private repositories get a monthly allowance of included minutes. For the current allowance, check the GitHub Actions billing page in the GitHub documentation.

**Before you start**

- Sign in to a free GitHub account.
- Open the sample app repository. The link is on the course page. In this lab the sample app is called `octo-app`, and `<your-username>` means your GitHub username.
- On the repository's **Code** tab, check that the root folder has both `package.json` and `package-lock.json`. The starter workflow runs `npm ci`, and `npm ci` needs the lock file.

## Step 1: Fork the sample app

1. On the sample app's repository page, select **Fork** (top right).
2. On the **Create a new fork** page, set these fields:
   - **Owner:** your personal account.
   - **Repository name:** `octo-app`.
   - **Copy the `main` branch only:** leave it ticked.
3. Select **Create fork**.

You now have `<your-username>/octo-app`. Do the rest of the lab in this fork, not in the original repository.

## Step 2: Enable Actions on your fork

1. In your fork, open the **Actions** tab.
2. What you see depends on the fork:
   - **A yellow notice says workflows aren't being run on this forked repository.** GitHub turns workflows off in new forks until you confirm them. Select **I understand my workflows, go ahead and enable them**.
   - **A "Get started with GitHub Actions" or "Choose a workflow" page appears.** The fork has no workflows yet, so there is nothing to enable. Go to Step 3.
3. Check that the repository allows actions. Go to **Settings > Actions > General**. Under **Actions permissions**, **Allow all actions and reusable workflows** should be selected. This is the default for a personal repository. If it is set differently, select it and choose **Save**.

## Step 3: Add the Node.js starter workflow

1. Open the **Actions** tab. If you already see a list of workflows, select **New workflow**.
2. In the **Search workflows** box, type `Node.js`.
3. Find the card named **Node.js** from GitHub Actions. Its description says it builds and tests a Node.js project with npm. Select **Configure**.
4. GitHub opens the web editor with a new file at `.github/workflows/node.js.yml`. Leave the file name as it is. Every workflow file must live in the `.github/workflows/` folder.
5. Read each line before you commit. When you hover over a key, the editor shows schema hints. Your template should look much like this, though the version numbers in it may be newer:

   ```yaml
   name: Node.js CI

   on:
     push:
       branches: [ "main" ]
     pull_request:
       branches: [ "main" ]

   jobs:
     build:
       runs-on: ubuntu-latest

       strategy:
         matrix:
           node-version: [20.x, 22.x, 24.x]

       steps:
       - uses: actions/checkout@v5
       - name: Use Node.js ${{ matrix.node-version }}
         uses: actions/setup-node@v5
         with:
           node-version: ${{ matrix.node-version }}
           cache: 'npm'
       - run: npm ci
       - run: npm run build --if-present
       - run: npm test
   ```

   What each part does:

   | Line or block | What it does |
   |---|---|
   | `name: Node.js CI` | The workflow's name in the Actions tab. |
   | `on: push` / `pull_request` with `branches: [ "main" ]` | The **events** that start the workflow: a push to `main`, or a pull request that targets `main`. |
   | `jobs:` then `build:` | One **job**, with the id `build`. |
   | `runs-on: ubuntu-latest` | The **runner**: a fresh GitHub-hosted Ubuntu virtual machine for each job. |
   | `strategy.matrix.node-version` | Runs the same job once for each Node.js version in the list. You'll learn about this when we look at matrix strategy. |
   | `uses: actions/checkout@...` | An **action**, a reusable unit someone else wrote. This one copies your repository onto the runner. |
   | `uses: actions/setup-node@...` | An action that installs the Node.js version you ask for. `cache: 'npm'` reuses downloaded packages between runs. |
   | `run: npm ci` | A **`run:` step**, a shell command. This one does a clean install from `package-lock.json`. |
   | `run: npm run build --if-present` | Runs a `build` script only if `package.json` defines one. |
   | `run: npm test` | Runs the tests. If the tests fail, the step fails and so does the job. |

6. Select **Commit changes...** (top right).
7. In the dialog, set **Commit message:** `Add Node.js CI workflow` and select **Commit directly to the `main` branch**.
8. Select **Commit changes**.

**Fallback.** If your template looks very different, or you can't find the card, create the file yourself. On the **Code** tab, select **Add file > Create new file**. Name it `.github/workflows/node.js.yml`, paste the YAML above, and commit it to `main` as in steps 6 to 8.

## Step 4: Read your first run

Your commit is a `push` to `main`, so it starts the workflow straight away.

1. Open the **Actions** tab. In the left sidebar, select **Node.js CI**.
2. Find the run named **Add Node.js CI workflow**. It shows a yellow dot while it runs and a green check when it passes. Select it.
3. The run's **Summary** page shows the job graph. You should see one job for each Node.js version, for example **build (20.x)**, **build (22.x)** and **build (24.x)**. Matrix jobs run in parallel.
4. Select **build (20.x)** in the left sidebar. The log lists each step with its duration, such as **Set up job**, **Run actions/checkout@...**, **Use Node.js 20.x**, **Run npm ci**, **Run npm run build --if-present**, **Run npm test**, a few **Post** steps and **Complete job**.
5. Select **Run npm test** to expand it. Find the test runner's output: the test names and a summary of how many tests passed.
6. Expand **Set up job**. It shows the runner image and the permissions of the job's token. You don't need to change anything here. It is simply useful to know where this information is.

Expected result: every job has a green check, and the run has a green check in the run list.

**Check your work**

You are done when all of these are true:

- `<your-username>/octo-app` has the file `.github/workflows/node.js.yml` on `main`.
- **Actions > Node.js CI** shows the run **Add Node.js CI workflow** with a green check.
- You can point to the line in the YAML that created each job and each step you saw in the log.

**Clean up**

Nothing to clean up. Keep your fork and its workflow: the next lab breaks a test in it, and later labs build on this workflow.
