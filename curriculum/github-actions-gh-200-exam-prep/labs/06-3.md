# Lab: Publish the action with v1.0.0 and v1 tags

**Goal**

You move the `setup-and-test` action into its own public repository, tag it `v1.0.0` and `v1`, and create a release. Then you switch your practice repo to `uses: YOUR-USERNAME/setup-and-test@v1` and confirm that a run uses the published tag.

**Where and cost**

- **Environment:** a new GitHub Codespace and the GitHub web UI. About 15 minutes.
- **Cost:** nothing on a free GitHub account if you stay inside the free allowances.
  - Actions minutes on standard GitHub-hosted runners are free for public repositories. If your fork is private, runs use your free monthly minutes.
  - Codespaces use your free monthly core hours. Choose a 2-core machine, and stop each Codespace as soon as you finish with it.
  - Check that your Codespaces spending limit is still $0 in your account's billing settings. If you are not sure how the free quota works, check the current Codespaces billing documentation.

**Before you start**

Continue from **Lab: Break and annotate the composite action**. You need the final `action.yml` from its Part 2 (open it in your fork on github.com to copy it), and `action-lab.yml` in your fork.

## Part 1: Publish the action in its own repository

1. On github.com, select **+** (top right) > **New repository** and fill in the form:
   - **Owner:** your personal account
   - **Repository name:** `setup-and-test`
   - **Description:** `Composite action: set up Node.js and run tests`
   - **Visibility:** **Public**
   - **Add README:** on (this creates the `main` branch)

   Select **Create repository**.

2. In the new repository, select **Code** > **Codespaces** > **Create codespace on main**, then open a terminal.
3. Create `action.yml` at the root of the repository. Run the same `cat > ... <<'EOF'` command from Part 2, step 1 of the previous lab, but change the target path to `action.yml`. Start it with `cat > action.yml <<'EOF'`, paste the same YAML and end with `EOF`. Then check the file:

   ```bash
   head -n 3 action.yml
   ```

   You should see the `name:` and `description:` lines.

4. Commit, push and create both tags:

   ```bash
   git add action.yml
   git commit -m "Add setup-and-test composite action"
   git push
   git tag -a v1.0.0 -m "setup-and-test v1.0.0"
   git tag -a v1 -m "Major version 1, currently v1.0.0"
   git push origin v1.0.0 v1
   ```

   The last command reports two new tags. `v1.0.0` never changes. `v1` is the major tag that users reference, and you move it each time you release a compatible fix.

5. Create the release in the UI:
   1. On the repository home page, select **Releases** (right sidebar) > **Draft a new release** (or **Create a new release**).
   2. In the tag selector (**Choose a tag** or **Select tag**), pick the existing tag `v1.0.0`.
   3. **Release title:** `v1.0.0`
   4. Select **Generate release notes**.
   5. Leave **Publish this Action to the GitHub Marketplace** unticked. A Marketplace listing is optional and has its own requirements, which are covered in the lesson on versioning and publishing.
   6. Keep **Set as the latest release** ticked, then select **Publish release**.

   CLI fallback, run in the same Codespace:

   ```bash
   gh release create v1.0.0 --title "v1.0.0" --generate-notes
   ```

   It prints the URL of the new release.

6. Check the tags: on the **Code** tab, open the branch selector, then the **Tags** tab. You should see `v1` and `v1.0.0`.
7. Delete this Codespace: github.com/codespaces > **...** > **Delete**. All your work is pushed, so nothing is lost.

When you release a fix later (for example `v1.0.1`), move the major tag like this:

```bash
git tag -fa v1 -m "Major version 1, currently v1.0.1"
git push origin v1 --force
```

## Part 2: Use the published v1 tag

1. In your sample app fork, open the **Code** tab > `.github/workflows/action-lab.yml` and select the pencil icon (**Edit this file**).
2. Change this line:

   ```yaml
           uses: ./.github/actions/setup-and-test
   ```

   to:

   ```yaml
           uses: YOUR-USERNAME/setup-and-test@v1
   ```

3. Select **Commit changes...**. Enter the commit message `Use published setup-and-test v1`, choose **Commit directly to the main branch** and select **Commit changes**.
4. Open **Actions** > **Action lab** > the newest run > **test** job.
5. Expand **Set up job**. Look for a line that downloads the action repository `YOUR-USERNAME/setup-and-test@v1`, followed by the commit SHA it resolved to.

## If something goes wrong

| What you see | Likely cause | Fix |
|---|---|---|
| Error that `action.yml` cannot be found for `./.github/actions/setup-and-test` | The checkout step is missing or runs after the action | Put `actions/checkout` first |
| Error that `YOUR-USERNAME/setup-and-test@v1` cannot be resolved | Typo in the owner or name, the tag was not pushed, or the repository is private | Check the **Tags** tab and the repository visibility |
| Run fails because the action is not allowed | Your fork's **Settings > Actions > General** allows only selected actions | Add `YOUR-USERNAME/setup-and-test@*` to the allowed list, or allow all actions for the lab |
| Summary shows `Tests run by setup-and-test: 0` | The glob in `test-files` matched no files | Check that `lab-tests/math.test.mjs` exists on `main` |

**Check your work**

You are done when both of these are true for the same run of **Action lab**:

- The **Set up job** log shows the action downloaded as `YOUR-USERNAME/setup-and-test@v1`. This proves the run used the published `v1` tag and not the local folder.
- The run summary page shows **Test results** with `Tests run by setup-and-test: 3`. This value comes from the action's `test-count` output.

**Clean up**

1. Stop any Codespace that is still running: github.com/codespaces > **...** > **Stop codespace**. From inside a Codespace, you can also use the Command Palette > **Codespaces: Stop Current Codespace**.
2. Keep the `setup-and-test` repository if you want to reuse it. Otherwise archive it: **Settings** > **General** > **Danger Zone** > **Archive this repository**, then type the repository name to confirm.
3. Optional: if you don't want the lab workflow to run on every push, disable it. Go to **Actions** > **Action lab** > **...** > **Disable workflow**.
