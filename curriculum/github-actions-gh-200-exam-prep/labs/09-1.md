# Lab: A read-only token with write access for one job

**Goal**

You set your practice repository's default `GITHUB_TOKEN` permission to read-only and watch a release job fail with a 403. Then you add a job-level `permissions` block that grants `contents: write` to that job only, and the release succeeds. This starts a release workflow that the next labs in this section harden further.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** nothing on a free GitHub account, as long as your practice repository is **public**.
  - Standard GitHub-hosted runners are free for public repositories.
  - Environments with required reviewers and artifact attestations are available for public repositories on the Free plan. Private repositories need a paid plan for these features. Check the current GitHub documentation if your repository is private.
- No cloud account is needed.

**Before you start**

- Use your practice repository: your **public** fork of the course sample Node.js API, with default branch `main`. The steps call it `octo-user/octo-app`. Use your own username and repository name instead.
- **Actions must be enabled on the fork.** Open the **Actions** tab. If you see a message about workflows in forked repositories, click **I understand my workflows, go ahead and enable them**.
- **Issues must be enabled.** GitHub turns issues off on new forks. Go to **Settings > General**, scroll to **Features** and tick **Issues**. The change saves straight away.
- To create or edit a file in the web UI:
  - **New file:** go to the **Code** tab and choose **Add file > Create new file**. Type the full path, including folders, in the name field.
  - **Edit a file:** open the file and click the pencil icon (**Edit this file**).
  - **Save:** click **Commit changes...**, keep **Commit directly to the `main` branch**, then click **Commit changes**.
- **Action versions:** the YAML below uses `actions/checkout@v5`, `actions/upload-artifact@v4` and `actions/attest-build-provenance@v2`. These major versions exist and run. If an action's Marketplace page lists a newer major version, you can use that version instead.

## Part 1: Make the token read-only and grant write only where needed

1. Go to **Settings > Actions > General** and scroll to **Workflow permissions**.
   - Select **Read repository contents and packages permissions**.
   - Leave **Allow GitHub Actions to create and approve pull requests** unticked.
   - Click **Save**.

   If the options are greyed out, an organization or enterprise policy controls this setting. Use a repository in your personal account instead.

2. Create a file named `.github/workflows/release.yml` with this content, then commit it:

   ```yaml
   name: Release

   on:
     workflow_dispatch:

   jobs:
     release:
       runs-on: ubuntu-latest
       steps:
         - name: Create a draft release
           env:
             GH_TOKEN: ${{ github.token }}
           run: |
             gh release create "lab-v$GITHUB_RUN_NUMBER" \
               --repo "$GITHUB_REPOSITORY" \
               --target "$GITHUB_SHA" \
               --draft \
               --title "Lab release $GITHUB_RUN_NUMBER" \
               --notes "Draft release created by the Lock down a workflow lab."
   ```

   This job has no `permissions` block, so it gets the repository default you just set.

3. Run the workflow and watch it fail:
   1. Open the **Actions** tab and click **Release** in the left sidebar.
   2. Click **Run workflow**. Keep **Use workflow from: Branch: main** and click the green **Run workflow** button.
   3. When the run finishes, the `release` job has a red X. Open the **Create a draft release** step. It shows an `HTTP 403` error such as `Resource not accessible by integration`.
   4. Now expand **Set up job** and find the **GITHUB_TOKEN Permissions** group. It lists **Contents: read**.

   The token was allowed to read the repository but not to create a release.

4. Edit `.github/workflows/release.yml`. Replace the whole file with this version, then commit it:

   ```yaml
   name: Release

   on:
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     release:
       runs-on: ubuntu-latest
       permissions:
         contents: write
       steps:
         - name: Create a draft release
           env:
             GH_TOKEN: ${{ github.token }}
           run: |
             gh release create "lab-v$GITHUB_RUN_NUMBER" \
               --repo "$GITHUB_REPOSITORY" \
               --target "$GITHUB_SHA" \
               --draft \
               --title "Lab release $GITHUB_RUN_NUMBER" \
               --notes "Draft release created by the Lock down a workflow lab."
   ```

   The top-level `permissions` block sets read-only access for every job. The job-level block raises `contents` to `write` for the `release` job only.

   Note that a job-level block **replaces** the defaults rather than adding to them. Any permission you leave out becomes `none`, except metadata, which stays readable.

5. Run **Release** again.
   - This time the job succeeds, and **Set up job > GITHUB_TOKEN Permissions** shows **Contents: write**.
   - Open the **Code** tab and click **Releases** in the right sidebar. A **Draft** release named "Lab release" followed by the run number is listed there.
   - A draft release does not create its git tag until it is published, so no tag has been added.

**Check your work**

- **Settings > Actions > General** is set to read-only.
- The first **Release** run failed with `HTTP 403` and **Contents: read**; the latest one succeeded and shows **Contents: write** in **Set up job**.
- A **Draft** release named "Lab release" followed by the run number is listed under **Releases**.

**Clean up**

Keep `release.yml` and the read-only setting: the next labs build on them. You can leave the draft release for now; the last lab of this section deletes all draft releases.
