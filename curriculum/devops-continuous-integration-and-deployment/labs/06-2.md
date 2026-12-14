# Lab: Call the central workflow and publish an org template

**Goal**

You will call the central reusable workflow from two app repositories, each with its own Node.js version, and read the output it returns. Then you will publish an organization workflow template and use it from the **New workflow** page in a third repository.

**Where and cost**

- **Environment:** the GitHub web UI (about 70%) and YAML you paste into the web editor (about 30%). An optional `gh` CLI fallback uses a Codespace.
- **Time:** about 15 minutes.
- **Cost:** free. You use a free organization and public repositories. GitHub-hosted runner minutes are free for public repositories.

**Before you start**

Continue in your organization from **Lab: Create a free organization and a reusable CI workflow**. `my-org` still stands for your organization's name.

## Step 1: Call the central workflow from two repos

1. In `app-one`, click **Add file > Create new file**, name it `.github/workflows/ci.yml` and paste the YAML below. Replace `my-org` in the `uses:` line with your organization name.

   ```yaml
   name: CI

   on:
     push:
       branches: [main]
     pull_request:
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     ci:
       uses: my-org/ci-workflows/.github/workflows/node-ci.yml@main
       with:
         node-version: "22"

     report:
       needs: ci
       runs-on: ubuntu-latest
       steps:
         - name: Show the artifact name
           env:
             ARTIFACT_NAME: ${{ needs.ci.outputs.artifact-name }}
           run: echo "Central CI uploaded the artifact **$ARTIFACT_NAME**" >> "$GITHUB_STEP_SUMMARY"
   ```

2. Commit it directly to `main`. The push starts a run.
3. Open the **Actions** tab and click the newest **CI** run. You should see:
   - a job named **ci / Test and build (Node 22)**. The part before the slash is the caller's job, and the part after it is the job from the central workflow.
   - a **report** job that ran after it, because of `needs: ci`.
4. Click **ci / Test and build (Node 22)** and expand the steps:
   - **Run tests** shows lines with `tests 1` and `pass 1`.
   - **Install dependencies** finishes without errors, because there is nothing to install.
5. Go back to the run summary. Two things prove the output travelled from the central workflow to the caller:
   - The **report summary** section shows `Central CI uploaded the artifact app-one-node22-build`.
   - The **Artifacts** section at the bottom of the page lists an artifact with the same name.
6. Repeat steps 1 and 2 in `app-two` with one change: set `node-version: "24"`. Keep the quotes, because the input is declared as a `string`.
7. Open the `app-two` run. The job is named **ci / Test and build (Node 24)** and the artifact is `app-two-node24-build`.

The test-and-build steps exist in one file. Both repositories run them, each with its own Node.js version.

**CLI fallback (optional).** You can list and start the runs with the `gh` CLI. Install it locally, or use a Codespace, where it comes preinstalled and signed in. To open a Codespace, go to `app-one` and click **Code > Codespaces > Create codespace on main**.

```bash
gh run list --repo my-org/app-one --workflow ci.yml --limit 5
gh workflow run ci.yml --repo my-org/app-two --ref main
```

The first command prints a table of recent runs, with their status, workflow name, branch and event. The second prints a short confirmation that a `workflow_dispatch` run was created. Run `gh run list` again to see it.

## Step 2: Publish an organization workflow template

Organization workflow templates live in a repository named `.github` that belongs to the organization, inside a `workflow-templates/` folder. Each template is a pair of files: a workflow file and a metadata file with the same name ending in `.properties.json`.

1. Create a new repository in `my-org`:
   - **Repository name:** `.github` (with the leading dot)
   - Visibility: **Public**
   - **Add README:** on
2. In `.github`, create `workflow-templates/org-node-ci.yml`. Replace `my-org` in the `uses:` line with your organization name.

   ```yaml
   name: Org Node CI

   on:
     push:
       branches: [ $default-branch ]
     pull_request:
       branches: [ $default-branch ]
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     ci:
       uses: my-org/ci-workflows/.github/workflows/node-ci.yml@main
       with:
         node-version: "22"
   ```

   `$default-branch` is a placeholder. When someone uses the template, GitHub replaces it with that repository's default branch.
3. Create `workflow-templates/org-node-ci.properties.json`:

   ```json
   {
     "name": "Org Node CI",
     "description": "Test and build a Node.js app with the organization's central CI workflow.",
     "iconName": "octicon package",
     "categories": ["JavaScript"],
     "filePatterns": ["package.json$"]
   }
   ```

   Here is what each field does:
   - `name` and `description` appear on the template card.
   - `iconName` uses a built-in Octicon.
   - `filePatterns` helps GitHub suggest the template to repositories that have a `package.json` file.
4. Go to `app-three` and open the **Actions** tab. The repository has no workflows yet, so the page that lists workflow templates opens straight away. In a repository that already has workflows, click **New workflow** instead.
5. Find the section for your organization's templates. It shows your organization's name, and the exact heading wording can vary. Refresh the page if the template isn't there yet. On the **Org Node CI** card, click **Configure**.
6. The editor opens a new file in `.github/workflows/`. Notice that the branch filters now read `main` instead of `$default-branch`. Commit the file directly to `main`.
7. Open the new run in `app-three`. It shows **ci / Test and build (Node 22)** and an artifact named `app-three-node22-build`.

The template is a starting copy. `app-three` now owns its own file, and later edits to the template won't change it. The template is still useful, because the copied file only calls the central reusable workflow. The real logic keeps coming from `ci-workflows`.

**Check your work**

- **Two callers use the central workflow.** `app-one` and `app-two` each show runs whose job is named **ci / Test and build (Node ...)**: Node 22 in `app-one` and Node 24 in `app-two`. Each run summary shows the artifact name that came back as a workflow output.
- **The template is listed** under your organization's section on the **New workflow** page, in `app-three` and in any other repository in `my-org`.
- **The third repository uses it.** `app-three` has a workflow created from the template, with a green run.

**Clean up**

Nothing to clean up. Keep the organization and its repositories: the next lab pins the actions in `ci-workflows` and re-runs the callers. If you opened a Codespace for the CLI fallback, you can keep it for the next lab's optional `gh api` commands, or stop it from `https://github.com/codespaces`.
