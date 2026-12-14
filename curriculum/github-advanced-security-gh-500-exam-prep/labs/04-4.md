# Lab: Block a vulnerable dependency with dependency review

**Goal**

You add a dependency review workflow that fails when a pull request brings in a new high-severity vulnerability or a denied license. Then you open a pull request that adds an old, vulnerable package, read the failing check, and add a ruleset so the check really blocks the merge.

**Where and cost**

- **Environment:** the GitHub web UI, in your own fork of the course sample repository.
- **Time:** about 15 minutes, including a short wait for GitHub Actions.
- **Cost:** nothing. Dependency review and standard GitHub-hosted runners are free on public repositories. Keep the repository **public**. On a private repository, dependency review needs a paid licence. Check the current pricing page if you plan to repeat this lab on private code.

**Before you start**

Continue in your fork from **Lab: Set up grouped Dependabot version updates**. GitHub Actions must be enabled in the fork. You need the folder that holds the Python service's `requirements.txt`; these steps assume `service/`.

## Add the dependency review workflow

1. Select **Code > Add file > Create new file**.
2. Name: `.github/workflows/dependency-review.yml`
3. Paste:

```yaml
name: Dependency review

on:
  pull_request:
    branches: [ main ]

permissions:
  contents: read
  pull-requests: write

jobs:
  dependency-review:
    runs-on: ubuntu-latest
    steps:
      - name: Check out the repository
        uses: actions/checkout@v5

      - name: Review dependency changes
        uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high
          deny-licenses: GPL-3.0-only
          comment-summary-in-pr: always
```

4. Select **Commit changes...**, choose **Commit directly to the main branch**, then select **Commit changes**.

What each setting does:

- `fail-on-severity: high` fails the check when the pull request adds a vulnerability of high or critical severity.
- `deny-licenses: GPL-3.0-only` fails the check when the pull request adds a package with that license.
- `comment-summary-in-pr: always` posts the results as a pull request comment. This is why the workflow needs `pull-requests: write`.

Action options change over time. If the run log warns that an option is deprecated (some versions recommend `allow-licenses` instead of `deny-licenses`), check the action's README on the GitHub Marketplace and use the option it recommends. Check there for the latest major version of each action, too.

**Alternative:** you can also add this workflow from **Actions > New workflow**. Search for "Dependency review" and edit the starter file to match the block above.

## Open a pull request that adds a vulnerable package

5. In the **Code** tab, open `service/requirements.txt` and select the pencil icon (**Edit this file**).
6. Add this line at the end. If `PyYAML` is already listed, change its version on the existing line instead.

```text
PyYAML==5.3
```

   This old version has a published critical-severity advisory.
7. Select **Commit changes...**
   - Commit message: `Add PyYAML for config parsing`
   - Choose **Create a new branch for this commit and start a pull request**
   - Branch name: `test-vulnerable-dep`
8. Select **Propose changes**, then **Create pull request**.
9. Wait for the **Dependency review** check to finish. It should show a red cross.
10. Read the results in three places:
    - **The comment** from `github-actions[bot]`. It lists `PyYAML 5.3` with its severity and advisory links.
    - **The job summary.** Select **Details** next to the failing check, then the run's **Summary**. It shows the same table, plus a license section.
    - **The rich diff.** Select **Files changed**, then the rich diff button on `requirements.txt`. GitHub's built-in dependency review view marks the added package as vulnerable.

## Make the check block the merge

A failing check is only a warning until a rule requires it. Add a rule so the check really blocks the merge.

11. Select **Settings > Rules > Rulesets > New ruleset > New branch ruleset**.
12. Fill in the ruleset:
    - Ruleset name: `require-dependency-review`
    - Enforcement status: **Active**
    - Bypass list: leave it empty
13. Under **Target branches**, select **Add target > Include default branch**.
14. Under **Branch rules**, tick **Require status checks to pass**.
15. Select **Add checks**, type `dependency-review` and select it from the list.
16. Select **Create**.
17. Return to the test pull request. The merge box now says that merging is blocked because a required check has failed.

**Check your work**

You are done when the `test-vulnerable-dep` pull request has a failing **Dependency review** check that names `PyYAML 5.3`, and its merge box shows that merging is blocked.

Across this section's labs you should also still see one Dependabot alert closed as fixed, and a grouped `npm-minor-and-patch` version update pull request.

**Clean up**

1. Open the `test-vulnerable-dep` pull request and select **Close pull request**.
2. On the same page, select **Delete branch**.
3. Select **Settings > Rules > Rulesets**, open `require-dependency-review` and delete it.
   - The code scanning lab adds its own ruleset on `main`, so this keeps that lab clean.
4. Keep `.github/dependabot.yml` and the dependency review workflow. Later labs build on them.
5. Merge or close the Dependabot version update pull requests from the previous lab, whichever you prefer.
   - If you close one, Dependabot may comment that it will not open that update again unless you reopen the pull request or a newer version is released.
