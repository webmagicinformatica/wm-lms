# Lab: Block a vulnerable dependency with dependency review

**Goal**

You add a dependency review workflow that fails a pull request bringing in a high-severity vulnerability or a denied license. Then you open a pull request that adds an old, vulnerable lodash release, watch the check fail, and add a ruleset so the failure actually blocks the merge.

**Where and cost**

- **Environment:** GitHub web UI, plus one short Codespace step (or your own terminal).
- **Time:** about 14 minutes, plus some waiting while Actions runs.
- **Cost:** Free. Dependabot, the dependency graph and dependency review are free on public repositories. The Codespace step uses a few minutes of your free monthly Codespaces quota.

**Before you start**

Continue in your public fork of the sample app from **Lab: Turn on Dependabot and merge a security update**. Use the folder that holds the app's `package.json` wherever this lab says `/`.

## Add the dependency review workflow

1. Click the **Code** tab, then **Add file > Create new file**.
2. In the name field, type `.github/workflows/dependency-review.yml`.
3. Paste this workflow:

```yaml
name: Dependency review

on:
  pull_request:
    branches: [main]

permissions: {}

jobs:
  dependency-review:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pull-requests: write
    steps:
      - name: Check out the code
        uses: actions/checkout@v5
        with:
          persist-credentials: false

      - name: Review dependency changes
        uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high
          deny-licenses: AGPL-3.0-only, AGPL-3.0-or-later, GPL-3.0-only, GPL-3.0-or-later
          comment-summary-in-pr: always
```

4. Click **Commit changes...**, keep **Commit directly to the `main` branch**, and click **Commit changes**.

Here is what each setting does:

- `fail-on-severity: high` makes the check fail when a pull request adds a dependency with a high or critical vulnerability. Moderate and low findings are reported but do not fail the check.
- `deny-licenses` makes the check fail when a new dependency uses one of the listed copyleft licenses. Recent releases of the action mark `deny-licenses` as deprecated in favour of `allow-licenses`. Check the action's README and use `allow-licenses` if `deny-licenses` has been removed.
- `comment-summary-in-pr: always` posts the result as a comment on the pull request. This is why the job needs `pull-requests: write`. Everything else stays read-only.

In the workflow hardening lab you pin every action to a full commit SHA. Do the same here: copy the commit SHA for each version tag from the action's releases page and keep the tag as a comment. Check those pages for the current major versions too.

**Expected result:** the commit lands on `main`. The workflow does not run yet, because it only runs on pull requests.

## Open a risky pull request and see it blocked

This step changes both `package.json` and `package-lock.json`, so you need a terminal.

1. On the **Code** tab, click **Code > Codespaces > Create codespace on main**. Wait for the terminal to open.
2. If `package.json` is not at the root, `cd` into its folder first. Then run:

```bash
git switch -c add-old-lodash
npm install lodash@4.17.15 --save-exact
git add package.json package-lock.json
git commit -m "Add lodash 4.17.15 to test dependency review"
git push -u origin add-old-lodash
```

`npm install` reports that it added a package and then prints a vulnerability summary that includes high-severity findings. `git push` ends by printing a link to create a pull request. lodash 4.17.15 is an old release with published high-severity advisories, so it makes a safe test.

3. Go back to your fork in the browser. Click **Compare & pull request** on the banner, or go to **Pull requests > New pull request**.
4. **Important:** set **base repository** to *your fork* and **base** to `main`. On a fork, GitHub defaults to the original repository. Set **compare** to `add-old-lodash`.
5. Title: `Add lodash 4.17.15`. Click **Create pull request**.
6. Wait for the **Dependency review / dependency-review** check to finish.

**Expected result:** the check fails with a red cross. The job summary, and a comment from `github-actions`, list `lodash` 4.17.15 with its advisories and their severities.

At this point the check fails, but GitHub would still let you merge. To make the failure actually block the merge, add a ruleset:

7. Go to **Settings > Rules > Rulesets > New ruleset > New branch ruleset**.
8. Fill in:
   - **Ruleset Name:** `main-gates`
   - **Enforcement status:** `Active`
   - **Target branches:** **Add target > Include default branch**
9. Under **Rules**, tick **Require status checks to pass**. Click **Add checks**, type `dependency-review`, and select it.
10. Click **Create**.
11. Open the `Add lodash 4.17.15` pull request again. The merge box now says that merging is blocked because a required check failed.

Do not merge this pull request.

**Check your work**

You are done when both of these are true:

- `.github/workflows/dependency-review.yml` is on `main`.
- `Add lodash 4.17.15` shows a failed `dependency-review` check that names lodash, and, with the `main-gates` ruleset on, the merge box says merging is blocked.

**Clean up**

1. Close the blocked pull request. Open `Add lodash 4.17.15` and click **Close pull request**. Then click **Delete branch** to remove `add-old-lodash`.
2. Stop the Codespace. Go to **github.com/codespaces**, open the **...** menu next to the Codespace and choose **Stop codespace**. You can also choose **Delete** if you will not use it again.
3. Keep the dependency review workflow and the `main-gates` ruleset: the next lab works with them in place.
