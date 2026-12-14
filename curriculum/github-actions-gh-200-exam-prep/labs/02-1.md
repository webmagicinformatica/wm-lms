# Lab: Path filters and tag-only runs

**Goal**

You add a CI workflow with a `paths-ignore` filter and prove that a README edit starts no run. Then you add a workflow that runs only for tags that match `v*` and push a test tag to start it.

**Where and cost**

- **Where:** the GitHub web UI, in your fork of the course sample Node.js API. One optional fallback uses a terminal in a Codespace.
- **Time:** about 12 minutes, plus a few minutes of waiting for runs to finish.
- **Cost:** free.
  - Standard GitHub-hosted runners cost nothing for public repositories.
  - If your fork is private, the runs use your account's included free minutes. Check the current GitHub billing documentation for the amount. The lab uses only a few minutes of runner time.
  - The optional Codespace uses your free monthly Codespaces hours. Stop it when you finish.

**Before you start**

- You are signed in to GitHub and have your fork of the course sample app, as set up when you prepared your practice environment.
- Actions is enabled on the fork. Open the **Actions** tab. If you see a banner saying workflows aren't being run on this forked repository, click **I understand my workflows, go ahead and enable them**.
- You know your default branch name. Look at the branch selector on the **Code** tab. The YAML below uses `main`. If your default branch has another name, change `main` wherever it appears.
- Your fork has a `README.md` file at the root of the repository. If it doesn't, create one now (**Add file > Create new file**, name `README.md`, any text).
- All the lab workflows have names that start with "Lab". If your fork already contains other workflows, they may run as well. Ignore them, or click a lab workflow's name in the left sidebar of the **Actions** tab to see only its runs.

**How to create a workflow file in the web UI.** You will do this in every lab of this section:

1. On the **Code** tab, click **Add file > Create new file**.
2. In the name box, type the full path, for example `.github/workflows/lab-ci.yml`. Each `/` you type creates a folder.
3. Paste the YAML into the editor.
4. Click **Commit changes...**.
5. In the dialog, enter the commit message given in the step, keep **Commit directly to the `main` branch** selected, and click **Commit changes**.

To edit an existing file, open it and click the pencil icon (**Edit this file**). Then commit in the same way.

## Part 1: Skip CI for README edits with `paths-ignore`

1. Create `.github/workflows/lab-ci.yml` with this content. Use the commit message `Lab: add Lab CI`.

   ```yaml
   name: Lab CI

   on:
     push:
       branches:
         - main
       paths-ignore:
         - 'README.md'
         - 'docs/**'

   permissions:
     contents: read

   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - name: Pretend to run the tests
           run: |
             echo "Testing commit $GITHUB_SHA"
             sleep 60
   ```

   The `sleep 60` keeps each run busy for about a minute. A later lab needs that time. The filter combines `branches` with `paths-ignore`, so CI runs only for pushes to `main` that change at least one file outside `README.md` and `docs/`.

2. Open the **Actions** tab. A **Lab CI** run for the commit "Lab: add Lab CI" is queued or running. The workflow file is outside the ignored paths, so this run is expected. Wait until it shows a green check (about a minute).
3. **Commit one: a README-only change.** Open `README.md`, click **Edit this file**, and add the line `Trigger drill: README edit` at the end. Commit with the message `Lab: README only`.
4. Open the **Actions** tab, then click **Lab CI** in the left sidebar. Wait about 30 seconds and refresh. No run appears for "Lab: README only". The push was filtered out before a run was created.
5. **Commit two: a change outside the ignored paths.** Click **Add file > Create new file**. Enter the name `lab-notes.txt` and the content `Trigger drill notes`. Commit with the message `Lab: add notes file`.
6. Refresh the **Lab CI** run list. A new run appears for "Lab: add notes file".
7. Confirm this from the commit history as well. On the **Code** tab, click the commit count (for example "42 Commits").
   - "Lab: README only" has no status icon next to it.
   - "Lab: add notes file" has a status icon from Lab CI.

What this shows: a path-filtered push produces no run at all. It is "skipped" because nothing appears in the run list or on the commit.

## Part 2: Run only on tags that match `v*`

1. Create `.github/workflows/lab-tag.yml` with the commit message `Lab: add tag workflow`.

   ```yaml
   name: Lab tag build

   on:
     push:
       tags:
         - 'v*'

   permissions:
     contents: read

   jobs:
     tag:
       runs-on: ubuntu-latest
       steps:
         - name: Show the tag
           env:
             TAG_NAME: ${{ github.ref_name }}
           run: echo "Building for tag $TAG_NAME"
   ```

   This `push` trigger defines only `tags`, so pushes to branches never start it. The commit you just made does not run it.

2. Create a test tag from the UI. GitHub creates a tag when you publish a release.
   1. On the **Code** tab, click **Releases** in the right sidebar.
   2. Click **Draft a new release**. The button may say **Create a new release** on some screens.
   3. Click **Choose a tag**, type `v0.0.1-lab`, and click **Create new tag: v0.0.1-lab on publish**.
   4. Make sure **Target** is `main`.
   5. Release title: `Lab tag test`.
   6. Tick **Set as a pre-release**.
   7. Click **Publish release**.
3. Open **Actions > Lab tag build**. A run starts. Open the run, then open the **tag** job. The log line reads `Building for tag v0.0.1-lab`.
4. Check that **Lab CI** did not run for the tag. Its `branches: [main]` filter does not match a tag push.

**Fallback (git):** if you prefer, create and push the tag from a Codespace terminal or a local clone instead of publishing a release:

```bash
git switch main
git pull
git tag v0.0.1-lab
git push origin v0.0.1-lab
```

Git reports `* [new tag] v0.0.1-lab -> v0.0.1-lab`, and the Lab tag build run starts in the same way.

**Check your work**

- **Lab CI** has no run for "Lab: README only", while "Lab: add notes file" has one. In the commit history, the README commit has no status icon.
- **Lab tag build** has a run with event `push` on `v0.0.1-lab`, and its log reads `Building for tag v0.0.1-lab`.

**Clean up**

1. **Delete the test release and tag.**
   1. Go to **Code > Releases**, open **Lab tag test**, and click the trash icon (**Delete**). Confirm.
   2. Deleting a release does not delete its tag. Click the **Tags** tab on the Releases page. If `v0.0.1-lab` is still listed, delete it with one of the commands below.

   From a terminal where `gh` is signed in, this one command removes the release and its tag. Use it instead of the UI deletion above:

   ```bash
   gh release delete v0.0.1-lab --cleanup-tag --yes
   ```

   If you created only the tag with git (no release), delete it like this:

   ```bash
   git push origin --delete v0.0.1-lab
   git tag -d v0.0.1-lab
   ```

   Git reports `- [deleted] v0.0.1-lab`, then `Deleted tag 'v0.0.1-lab'`.

2. Keep `lab-ci.yml`, `lab-tag.yml` and `lab-notes.txt`: the next labs build on them. If you opened a Codespace for the fallback, stop it from [github.com/codespaces](https://github.com/codespaces) (**...** menu, **Stop codespace**).
