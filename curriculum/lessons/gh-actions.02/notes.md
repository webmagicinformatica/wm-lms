# Your first workflow from a starter template, in the browser

Suppose you have a small Node.js project, and you want its tests to run every time someone pushes code. You don't want to install anything on your laptop or write YAML from a blank page. GitHub gives you everything you need in the browser: a starter template, an editor that checks your file, a page that shows each run, and a badge for your README.

## What a starter workflow is

A **starter workflow** is a ready-made workflow file for a common kind of project, such as Node.js, Python or Docker. When you choose one, GitHub creates a YAML file in the `.github/workflows/` folder of your repository.

The file is a **copy**, not a link. After you commit it, the file belongs to your repository. Later changes to the template do not change your file. You edit it like any other file.

## Create one from the Actions tab

1. Open your repository and select the **Actions** tab.
2. If the repository has no workflows yet, GitHub shows suggested templates straight away. If it already has workflows, select **New workflow**.
3. Search for `Node.js`. On the **Node.js** card, select **Configure**.
4. GitHub opens the web editor with a new file named `node.js.yml` in `.github/workflows/`. It fills in your default branch name for you.

In a forked repository, workflows are turned off at first. The Actions tab asks you to enable them before anything runs.

## Help from the web editor

The browser editor understands the workflow format:

- It **suggests** valid keys and values as you type.
- It **flags errors**, such as a key that doesn't belong or a value of the wrong type, before you commit.
- A side panel lets you **search the Marketplace** and copy an action's usage snippet into your file.
- When you select **Commit changes**, you can commit to your main branch or create a new branch and open a pull request.

## What the Node.js starter contains

This is the starter with its comments removed and the Node.js versions set. Your copy may show different Node.js versions or action versions, because the template changes over time. Keep the versions that match your project.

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
        node-version: [22.x, 24.x]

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

| Part | What it does |
|---|---|
| `name` | The name shown on the Actions tab and on the badge |
| `on` | Runs on a push or a pull request to `main` |
| `jobs.build` | One job, run on a GitHub-hosted Ubuntu runner |
| `strategy.matrix` | One copy of the job per Node.js version |
| `actions/checkout` | Gets your code onto the runner |
| `actions/setup-node` | Installs Node.js and caches npm downloads |
| `npm ci` | Installs exact versions from `package-lock.json` |
| `npm run build --if-present` | Builds only if a `build` script exists |
| `npm test` | Runs your test script |

`npm ci` and the npm cache both need a `package-lock.json` file in your repository. Without it, the run fails at the setup or install step.

## Commit and watch the first run

When you commit the file to `main`, that commit is itself a push to `main`. The workflow triggers on that push, so the first run starts straight away.

## Read the run page

- **Run list.** The Actions tab lists each run with its commit message, its status and the branch.
- **Summary page.** Open a run to see the **job graph**: each job is a box with its status and how long it took. Because of the matrix, you see one job per version, such as `build (22.x)` and `build (24.x)`.
- **Job log.** Select a job to open its log. Each step is a section you can expand, with its own duration. A failing step is marked in red. Inside the test step you find your test runner's own output.
- **Log tools.** You can search the log. The gear menu lets you show timestamps, view raw logs or download the log archive.

When a run fails, open the red step and look for the first error, not only the last line.

## Add a status badge

A status badge is a small image that shows whether a workflow is passing. On the Actions tab, select the workflow in the left sidebar, open the menu next to the filter box and choose **Create status badge**. GitHub gives you a Markdown line like this:

```markdown
![Node.js CI](https://github.com/my-org/octo-app/actions/workflows/node.js.yml/badge.svg)
```

By default the badge shows the status for your default branch. Add `?branch=<name>` to show another branch, or `?event=push` to show runs from one event only.

## Try it

Public repositories run on standard GitHub-hosted runners at no cost. Private repositories use the included minutes of your plan; check the current pricing page.

1. Create a public repository named `octo-app` with a README. Use **Add file > Create new file** to add these three files.

`package.json`:

```json
{
  "name": "octo-app",
  "version": "1.0.0",
  "scripts": {
    "test": "node --test"
  }
}
```

`package-lock.json`:

```json
{
  "name": "octo-app",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "octo-app",
      "version": "1.0.0"
    }
  }
}
```

`test/sum.test.js`:

```javascript
const test = require('node:test');
const assert = require('node:assert');

test('adds numbers', () => {
  assert.strictEqual(1 + 1, 2);
});
```

2. Select **Actions**, search for `Node.js` and select **Configure**.
3. Set the matrix line to `node-version: [22.x, 24.x]`, select **Commit changes** and commit to `main`.
4. Open the run, select `build (22.x)` and expand the `Run npm test` step. You should see one passing test.
5. Edit `test/sum.test.js`, change `2` to `3`, and commit. Watch the run fail and read the failing assertion in the log.
6. Change it back, commit, and watch the run turn green.
7. Choose **Create status badge**, copy the Markdown and paste it at the top of your README.
8. Clean up: delete the repository from **Settings > General > Danger Zone > Delete this repository**, or keep it for later practice.

## Exam tips

- Workflow files must be in `.github/workflows/` and end in `.yml` or `.yaml`. A file anywhere else never runs.
- A starter workflow is copied into your repository. Updates to the template do not reach your copy.
- Committing a workflow that triggers on `push` to the branch you commit to starts a run immediately.
- The run summary shows the job graph and durations; step output is in each job's log.
- The badge URL ends in `/actions/workflows/<file>/badge.svg` and shows the default branch unless you add `?branch=` or `?event=`.

## Key terms

- **Starter workflow**: a template file GitHub copies into `.github/workflows/` for a common project type.
- **Web editor**: the browser editor that suggests keys and flags errors in workflow files.
- **Run**: one execution of a workflow, triggered by an event.
- **Job graph**: the diagram on a run's summary page showing each job, its status and its duration.
- **Matrix**: a setting that creates one copy of a job per value, such as per Node.js version.
- **Status badge**: an image showing whether a workflow is passing, usually placed in a README.
