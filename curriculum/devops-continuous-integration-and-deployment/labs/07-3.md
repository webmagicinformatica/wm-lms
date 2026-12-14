# Lab: Tag, release and use your action as v1

**Goal**

You tag your action `v1.0.0` and `v1`, create a release (with an optional Marketplace listing), and switch the sample app so it uses `<you>/setup-and-test@v1`. You are done when a workflow run shows the action's output in its job summary.

**Where and cost**

- **Where:** GitHub Codespaces for Git commands, and the GitHub web UI for the release and reading runs.
- **Time:** about 15 minutes.
- **Cost:** a free GitHub account is enough. The repositories are public, so workflow runs on GitHub-hosted runners are free. The Codespaces use your free monthly allowance; stop them when you take a break.
- Publishing to the GitHub Marketplace is optional and free.

**Before you start**

Continue in the `setup-and-test` Codespace from **Lab: Run the composite action locally, then give it its own repository**. `action.yml` must be pushed to `main` there.

## Step 1: Tag `v1.0.0` and `v1`

You make two tags on the same commit. `v1.0.0` is the exact, fixed release. `v1` is the major-version tag that users reference, and you move it forward when you ship compatible fixes.

1. In the same Codespace terminal, run:

   ```bash
   git tag -a v1.0.0 -m "v1.0.0"
   git tag -a v1 -m "v1"
   git push origin v1.0.0 v1
   ```

   Expected: two lines, `* [new tag] v1.0.0 -> v1.0.0` and `* [new tag] v1 -> v1`.

2. Check that both tags are on GitHub:

   ```bash
   git ls-remote --tags origin
   ```

   Expected: lines ending in `refs/tags/v1` and `refs/tags/v1.0.0`. For annotated tags you also see lines ending in `^{}`. Those lines show the commit each tag points to, and it is the same commit for both tags.

## Step 2: Create the release

1. On github.com, open the `setup-and-test` repository.
2. In the right sidebar under **Releases**, select **Create a new release**. If you see a **Releases** page instead, select **Draft a new release**.
3. Fill in the form:
   - **Choose a tag:** select the existing tag `v1.0.0`
   - **Release title:** `v1.0.0`
   - Select **Generate release notes** to fill in the description.
4. Because `action.yml` is in the repository root, the form shows the option **Publish this Action to the GitHub Marketplace**. Tick it to see the Marketplace draft:
   - GitHub checks your metadata: name, description and branding.
   - It asks for a primary category.
   - It may ask you to accept the GitHub Marketplace Developer Agreement.

   Read what it reports. For the full list of requirements, see the GitHub documentation on publishing actions in GitHub Marketplace.
5. Choose one:
   - **Keep it as a draft listing (default for this lab):** untick **Publish this Action to the GitHub Marketplace** again.
   - **Publish (optional):** leave it ticked and choose a **Primary Category**, for example **Testing**.
6. Select **Publish release**. The release page shows `v1.0.0` marked **Latest**, with your generated notes.

CLI fallback for steps 2 to 6, run in the `setup-and-test` Codespace. It creates the release but does not list the action on the Marketplace:

```bash
gh release create v1.0.0 --title "v1.0.0" --generate-notes
```

Expected: the command prints the URL of the new release.

## Step 3: Switch the sample app to the published action

1. Go back to the sample app's Codespace. On github.com, select the green **Code** button, then the **Codespaces** tab, and select it from the list.
2. Open `.github/workflows/composite-test.yml`.
3. Change the **Set up and test** step to use the public repository, and update the summary row. The full file becomes:

   ```yaml
   name: Composite action test

   on:
     push:
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - name: Check out the code
           uses: actions/checkout@v4

         - name: Set up and test
           id: tests
           uses: <you>/setup-and-test@v1
           with:
             node-version: '22'

         - name: Write the job summary
           env:
             TEST_COUNT: ${{ steps.tests.outputs.test-count }}
           run: |
             {
               echo "## Test results"
               echo ""
               echo "| Item | Value |"
               echo "| --- | --- |"
               echo "| Action | <you>/setup-and-test@v1 |"
               echo "| Tests run | $TEST_COUNT |"
             } >> "$GITHUB_STEP_SUMMARY"
   ```

   Replace both `<you>` with your username. The checkout step is still needed, because the action runs `npm test` on your app's code.

4. Remove the local copy, so the run can only use the published action:

   ```bash
   git rm -r .github/actions/setup-and-test
   git add .github/workflows/composite-test.yml
   git commit -m "Use published setup-and-test@v1 action"
   git push
   ```

   Expected: the commit lists one file deleted and one changed, and the push ends with `main -> main`.

5. On github.com, open **Actions > Composite action test** and select the newest run.
6. Open the **test** job and expand **Set up job**. Look for a line like `Download action repository '<you>/setup-and-test@v1'` followed by a commit SHA. This proves the runner fetched your published action.
7. Go back to the run's **Summary** page. The **Test results** table shows `<you>/setup-and-test@v1` and the number of tests.

## Optional: ship a fix and move `v1`

If you change `action.yml` later, release it as `v1.0.1` and move `v1` to the new commit. Run these commands in the `setup-and-test` Codespace after you commit and push your change:

```bash
git tag -a v1.0.1 -m "v1.0.1"
git tag -fa v1 -m "v1"
git push origin v1.0.1
git push origin v1 --force
```

Expected: `[new tag]` for `v1.0.1`, and a `+ ... v1 -> v1 (forced update)` line for `v1`. Workflows that use `@v1` pick up the fix on their next run without any edit.

## Troubleshooting

- **`Can't find 'action.yml'` with the local path:** the checkout step is missing or comes after the action step.
- **The push is refused with a message about the `workflows` permission:** create or edit the workflow file in the web editor on github.com instead. Open the file, select the pencil icon, then select **Commit changes**.
- **`Unable to resolve action '<you>/setup-and-test@v1'`:** check three things. The repository is public. The `v1` tag exists (run `git ls-remote --tags origin`). The username in `uses:` is spelled exactly right.
- **A step fails with a message about a missing shell:** every `run:` step in a composite action needs `shell:`.

**Check your work**

- The newest **Composite action test** run of the sample app is green.
- Its **Summary** page shows the **Test results** table. The Action row reads `<you>/setup-and-test@v1`, and **Tests run** shows the test count. This is the action's output in the summary.
- The **Set up job** log shows the download of `<you>/setup-and-test@v1`.
- The `setup-and-test` repository shows the tags `v1.0.0` and `v1`, and a release named `v1.0.0`.

**Clean up**

No clean-up is required. Keep the `setup-and-test` repository and its release, because the sample app now depends on `@v1`.

Do stop both Codespaces so they do not use your free hours:

1. Go to github.com/codespaces.
2. For each Codespace, select the **...** menu, then **Stop codespace**.

Idle Codespaces also stop on their own after a timeout, but stopping them yourself is safer.
