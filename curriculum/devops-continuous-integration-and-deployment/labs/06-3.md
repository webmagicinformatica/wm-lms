# Lab: Pin every action in the central workflow to a commit SHA

**Goal**

A tag such as `@v5` can move; a full commit SHA can't. You will pin every action in the central CI workflow to a full SHA with a version comment, prove with one manual run per repository that the change reached every caller, and optionally let Dependabot keep the pins up to date.

**Where and cost**

- **Environment:** the GitHub web UI, with an optional `gh` CLI fallback in a Codespace.
- **Time:** about 12 minutes.
- **Cost:** free. You use a free organization and public repositories. GitHub-hosted runner minutes are free for public repositories.

**Before you start**

Continue in your organization from **Lab: Call the central workflow and publish an org template**. `app-one` and `app-two` must have green **CI** runs that call `ci-workflows`.

## Step 1: Pin every action to a full commit SHA

A tag such as `@v5` can be moved to a different commit. A full 40-character commit SHA can't, so pinning to a SHA guarantees you run exactly the code you reviewed.

Strictly, third-party actions matter most. A simple rule is to pin every action you didn't write, including those from `actions/`. Pinning happens only in `ci-workflows`, because that is the only file that uses actions directly. The caller files only call your own workflow.

1. Open `https://github.com/actions/checkout/tags` in a new browser tab. Each tag row shows a short commit SHA.
2. Find the newest tag in the major version you use (for example the highest `v5.x.y`) and click its short SHA. The commit page opens. Copy the full 40-character SHA with the copy button next to it, or from the end of the page URL.
3. Repeat steps 1 and 2 for `https://github.com/actions/setup-node/tags` and `https://github.com/actions/upload-artifact/tags`.
4. In `ci-workflows`, open `.github/workflows/node-ci.yml` and click the pencil icon (**Edit this file**). Change each `uses:` line to this format, with the SHA you copied and the exact tag as a comment:

   `uses: actions/checkout@<full 40-character SHA> # <exact tag, for example the v5.x.y you picked>`

   Do the same for `actions/setup-node` and `actions/upload-artifact`. Use the whole SHA. A short SHA won't do.
5. Commit the change directly to `main`.
6. Prove that one change reached every caller. In `app-one`, go to **Actions > CI > Run workflow**, keep **Branch: main**, and click **Run workflow**. Do the same in `app-two`.
7. Open the new `app-one` run, click the **ci / Test and build (Node 22)** job and expand **Set up job**. The `Download action repository` lines now show `actions/checkout@<your SHA>` and the other two actions with SHAs, instead of `@v5`.

**CLI fallback for finding SHAs (optional).** In a Codespace or any terminal where `gh` is signed in:

```bash
gh api repos/actions/checkout/commits/v5 --jq .sha
gh api repos/actions/setup-node/commits/v5 --jq .sha
gh api repos/actions/upload-artifact/commits/v5 --jq .sha
```

Each command prints one 40-character hexadecimal SHA: the commit that the `v5` tag points to right now. Change `v5` if you use another major version.

**Optional: keep the pins up to date.** Pinned SHAs don't update by themselves. In `ci-workflows`, create `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

Dependabot will then open pull requests that move each pinned SHA, and its version comment, to newer releases.

**Check your work**

You're done when all of these are true:

- **Two callers use the central workflow.** `app-one` and `app-two` each show runs whose job is named **ci / Test and build (Node ...)**: Node 22 in `app-one` and Node 24 in `app-two`. Each run summary shows the artifact name that came back as a workflow output.
- **The template is listed.** It appears under your organization's section on the **New workflow** page, in `app-three` and in any other repository in `my-org`. You can check by going to `app-one` and clicking **Actions > New workflow**.
- **The third repository uses it.** `app-three` has a workflow created from the template, with a green run.
- **The actions are pinned.** Every `uses:` line in `ci-workflows/.github/workflows/node-ci.yml` points to a full commit SHA with a version comment, and the newest runs show those SHAs in **Set up job**.

**Clean up**

No clean-up is required. The free organization and public repositories cost nothing, and their runs use free minutes.

- **Codespace:** if you opened one for the CLI fallback, stop it from `https://github.com/codespaces` (**...** menu > **Stop codespace**) so it doesn't use your free monthly hours.
- **Removing the lab (optional):**
  - Delete each repository from **Settings > General > Danger Zone > Delete this repository**.
  - Delete the organization from its **Settings > General** page, using the delete option in the danger zone section at the bottom.
  - You may want to keep the organization for the lab on governing a small organization, which needs a free organization.
