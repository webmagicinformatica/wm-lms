# Lab: Create a free organization and a reusable CI workflow

**Goal**

You will set up a free organization with three small Node.js app repositories, then write one central CI workflow that other repositories can call. It takes a Node.js version as an input and returns the build artifact's name as an output.

**Where and cost**

- **Environment:** the GitHub web UI (about 70%) and YAML you paste into the web editor (about 30%).
- **Time:** about 15 minutes.
- **Cost:** free. You use a free organization and public repositories. GitHub-hosted runner minutes are free for public repositories.
- When GitHub asks you to choose a plan for the organization, choose **Free**. No step in this lab needs a paid plan.

**Before you start**

- Sign in to your GitHub account in a browser.
- You should already know how to create a file and commit it in the web editor, and how to open a run from the **Actions** tab. Both are covered in the lesson on your first workflow from a starter template.
- Choose a name for your organization. It must be unique on GitHub, for example `<your-username>-ci-lab`. **In this lab, `my-org` stands for that name.** Wherever you see `my-org` in a field or in YAML, type your own organization name.

## Step 1: Create a free organization

Workflow templates only work inside an organization, so you need one. Reusable workflows also work between personal repositories. If you can't create an organization, do the rest of this section's labs in your personal account and skip the organization workflow template.

1. Click your profile picture (top right), then **Settings**.
2. In the left sidebar, click **Organizations**, then **New organization**.
3. On the plan page, under **Free**, click **Create a free organization**.
4. Fill in the form:
   - **Organization name:** your chosen name (the `my-org` of this lab)
   - **Contact email:** your own email address
   - **This organization belongs to:** My personal account
5. Complete the verification check if one appears, accept the terms, and click **Next**.
6. On the page that invites members, skip adding anyone and finish the setup. The button wording varies, for example **Complete setup** or **Skip this step**.
7. Check the Actions policy. Open the organization page, then go to **Settings > Actions > General**. Under **Policies**, confirm that **Allow all actions and reusable workflows** is selected. This is the default for a new organization, so you normally don't need to change anything.

You should now see the organization's page at `https://github.com/my-org`.

## Step 2: Create the app repositories

You need a small Node.js app in three repositories. You'll build it once and copy it with a template repository. Template repositories are a different feature from workflow templates.

1. Click **+** (top right), then **New repository**.
   - **Owner:** `my-org`
   - **Repository name:** `app-one`
   - Visibility: **Public**
   - **Add README:** on (tick the box or turn the switch on)
   - Click **Create repository**.
2. In `app-one`, click **Add file > Create new file**. In the name field, type `package.json` and paste:

   ```json
   {
     "name": "app-one",
     "version": "1.0.0",
     "private": true,
     "scripts": {
       "test": "node --test",
       "build": "mkdir -p dist && cp src/*.js package.json dist/"
     }
   }
   ```

   Click **Commit changes...**, keep **Commit directly to the `main` branch**, and click **Commit changes**.
3. Create `package-lock.json` the same way. The lock file lets `npm ci` run even though the app has no dependencies:

   ```json
   {
     "name": "app-one",
     "version": "1.0.0",
     "lockfileVersion": 3,
     "requires": true,
     "packages": {
       "": {
         "name": "app-one",
         "version": "1.0.0"
       }
     }
   }
   ```

4. Create `src/math.js`. Typing `src/` in the name field creates the folder.

   ```javascript
   function add(a, b) {
     return a + b;
   }

   module.exports = { add };
   ```

5. Create `test/math.test.js`:

   ```javascript
   const test = require('node:test');
   const assert = require('node:assert');
   const { add } = require('../src/math.js');

   test('add returns the sum of two numbers', () => {
     assert.strictEqual(add(2, 3), 5);
   });
   ```

6. Turn `app-one` into a template repository. Go to **Settings > General**, and under the repository name tick **Template repository**.
7. Go back to the **Code** tab and click **Use this template > Create a new repository**.
   - **Owner:** `my-org`
   - **Repository name:** `app-two`
   - Visibility: **Public**
   - Click **Create repository**.
8. Repeat step 7 with the name `app-three`.

All three repositories now hold the same app and have no workflows yet. The `"name"` inside `package.json` still says `app-one` in the copies. That's fine, because this lab doesn't use it.

## Step 3: Write the reusable workflow

The central repository holds the test-and-build logic once. The trigger `on: workflow_call` is what makes a workflow reusable.

1. Create a new repository in `my-org`:
   - **Repository name:** `ci-workflows`
   - Visibility: **Public**
   - **Add README:** on
2. In `ci-workflows`, click **Add file > Create new file**, name it `.github/workflows/node-ci.yml` and paste:

   ```yaml
   name: Reusable Node CI

   on:
     workflow_call:
       inputs:
         node-version:
           description: "Node.js version to test and build with"
           type: string
           required: false
           default: "22"
       outputs:
         artifact-name:
           description: "Name of the build artifact this workflow uploaded"
           value: ${{ jobs.test-and-build.outputs.artifact-name }}

   permissions:
     contents: read

   jobs:
     test-and-build:
       name: Test and build (Node ${{ inputs.node-version }})
       runs-on: ubuntu-latest
       outputs:
         artifact-name: ${{ steps.artifact.outputs.name }}
       steps:
         - name: Check out the calling repository
           uses: actions/checkout@v5

         - name: Set up Node.js
           uses: actions/setup-node@v5
           with:
             node-version: ${{ inputs.node-version }}

         - name: Install dependencies
           run: npm ci

         - name: Run tests
           run: npm test

         - name: Build
           run: npm run build

         - name: Choose the artifact name
           id: artifact
           env:
             REPO_NAME: ${{ github.event.repository.name }}
             NODE_VERSION: ${{ inputs.node-version }}
           run: echo "name=${REPO_NAME}-node${NODE_VERSION}-build" >> "$GITHUB_OUTPUT"

         - name: Upload the build
           uses: actions/upload-artifact@v5
           with:
             name: ${{ steps.artifact.outputs.name }}
             path: dist/
             retention-days: 7
             overwrite: true
             if-no-files-found: error
   ```

3. Commit it directly to `main`.

Some details to notice before you go on:

- **The input.** `node-version` is a typed `string` input with a default, so callers can leave it out.
- **The output, in two steps.** A step writes `name=...` to `GITHUB_OUTPUT`. The job exposes it as a job output. Then `on.workflow_call.outputs` maps the job output to a workflow output with `value: ${{ jobs.test-and-build.outputs.artifact-name }}`.
- **Caller context.** Inside a reusable workflow, the `github` context belongs to the caller. So `actions/checkout` checks out the calling repository, and `github.event.repository.name` is the caller's name. Each repository therefore gets its own artifact name.
- **Safe values in shell.** The repository name and the input reach the shell through `env:`, not `${{ }}` inside `run:`. This is the same pattern you use against script injection.
- **Visibility.** The repository is public, so any repository can call this workflow. A private central repository needs an access setting first (**Settings > Actions > General > Access**). Check the current documentation for what your plan allows.
- **Action versions.** The `@v5` tags are real major-version tags. If an action's README shows a newer major version, you can use that instead, and the steps stay the same. You'll replace these tags with SHAs in a later lab.

This repository shows no runs of its own. A workflow with only `workflow_call` runs when another workflow calls it.

**Check your work**

- `https://github.com/my-org` shows the repositories `app-one`, `app-two`, `app-three` and `ci-workflows`.
- `app-one` is marked as a template repository, and all three app repositories have `package.json`, `package-lock.json`, `src/math.js` and `test/math.test.js`.
- `ci-workflows` has `.github/workflows/node-ci.yml` on `main`, with `on: workflow_call`, one input and one output.

**Clean up**

Nothing to clean up. Keep the organization and all four repositories: the next lab calls the central workflow from them.
