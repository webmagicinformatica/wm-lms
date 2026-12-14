# Dependency review: block vulnerable and disallowed-license dependencies in pull requests

A pull request changes one line in a lock file, the file that records the exact version of every package your project installs. The reviewer sees a version number go up and approves. Nobody notices that the new version has a known vulnerability, or that it uses a license your organization does not accept. By the time anyone looks, the package is on the default branch and in your next release.

Dependency review is the GitHub feature that catches this inside the pull request, before the merge.

## What dependency review does

Dependency review compares the **dependency graph** of the pull request's base branch with the dependency graph of its head branch. The dependency graph is the list of packages GitHub builds from your manifest files (such as `package.json`) and lock files (such as `package-lock.json`).

For every package the pull request adds or updates, it reports:

- known vulnerabilities from the **GitHub Advisory Database**, with their severity
- the package's **license**
- **OpenSSF Scorecard** data for the package's source repository, when that option is on

Dependency review needs the dependency graph to be enabled. It is available on public repositories. For private repositories it is part of GitHub Code Security. Plans change, so check the current documentation.

## How it works

1. A pull request changes a manifest or lock file.
2. GitHub works out the **dependency diff**: which packages were added, removed or changed.
3. You can see this diff yourself. On the **Files changed** tab, open the manifest or lock file and display the rich diff.
4. The `actions/dependency-review-action` step in a workflow reads the same diff. It checks the new versions against the Advisory Database, and their licenses against the policy you set.
5. If anything breaks the policy, the job fails. The action writes a job summary, and it can also post a summary comment on the pull request that explains why.

One limit matters: dependency review only looks at **changes**. An advisory published later for a package you already merged does not appear here. Dependabot alerts watch what is already merged and cover that case.

## Key options

| Input | What it does |
|---|---|
| `fail-on-severity` | Lowest severity that fails the check: `low`, `moderate`, `high` or `critical`. The default is `low`, so any vulnerability fails. Findings below the level you set do not fail the check. |
| `allow-licenses` | Only these licenses pass. |
| `deny-licenses` | These licenses fail. |
| `fail-on-scopes` | Which dependency scopes count, such as `runtime` or `development`. |
| `comment-summary-in-pr` | `always`, `on-failure` or `never`. Posting a comment needs `pull-requests: write`. |
| `show-openssf-scorecard`, `warn-on-openssf-scorecard-level` | Show Scorecard data, and warn below a level you choose. |
| `warn-only` | Report findings but never fail the check. |
| `allow-ghsas` | Advisory ids you have assessed and accept. |

Licenses are written as **SPDX identifiers**, the standard short names such as `MIT`, `Apache-2.0` and `BSD-3-Clause`. The action takes `allow-licenses` or `deny-licenses`, not both. An allow list is usually safer, because a license nobody thought about fails instead of passing quietly. Inputs change between releases, so check the action's README for the current list and defaults.

## OpenSSF Scorecard in the review

OpenSSF Scorecard runs automated checks on an open-source project's repository, such as whether changes are code reviewed and whether the project pins its own dependencies, and gives it a score. The review summary can show this data for each new dependency. If you set a Scorecard level, a package that scores below it gets a **warning** in the summary. The warning does not fail the check, but it tells the reviewer to look harder at that package.

## Making it a required check

A check that can fail is not yet a gate. Someone can still merge while it is red, unless you make it required.

1. Open **Settings > Rules > Rulesets > New ruleset > New branch ruleset**.
2. Give it a name, set **Enforcement status** to **Active**, and under **Target branches** include the default branch.
3. Turn on **Require status checks to pass** and add the check by its job name, for example `dependency-review`.
4. Save. A failing review now blocks the merge button.

Ruleset availability for private repositories depends on your plan. Check the current documentation.

## Worked example

This workflow runs on every pull request. It needs read access to contents, plus write access to pull requests so it can comment.

```yaml
name: Dependency review
on: pull_request

permissions:
  contents: read
  pull-requests: write

jobs:
  dependency-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high
          allow-licenses: MIT, Apache-2.0, BSD-3-Clause, ISC
          comment-summary-in-pr: on-failure
```

- `fail-on-severity: high` fails the check on a high or critical vulnerability. Lower ones do not fail it.
- `allow-licenses` accepts only the listed licenses. A new package with any other license fails the check.
- `comment-summary-in-pr: on-failure` posts the summary only when there is something to fix.

When a pull request adds a package version with a high-severity advisory, the job fails. The comment lists the package, the version, the advisory and its severity. The author changes to a patched version and pushes. The check runs again and passes. For production use, pin each action to a full commit SHA, as covered when we look at pinning actions safely.

## Try it

Use a public test repository you own. It costs nothing.

1. Create a new public repository named `dep-review-test` with a README.
2. In **Settings**, open the code security settings page under **Security** in the sidebar and make sure **Dependency graph** is enabled.
3. On the **Code** tab choose **Add file > Create new file**. Name it `.github/workflows/dependency-review.yml`, paste the workflow above and commit it to `main`.
4. Choose **Add file > Create new file** again. Name it `package.json` and paste the content below. In the commit dialog choose **Create a new branch for this commit and start a pull request**, name the branch `add-old-lodash`, then open the pull request.

```json
{
  "name": "dep-review-test",
  "version": "1.0.0",
  "dependencies": {
    "lodash": "4.17.20"
  }
}
```

5. Wait for the **dependency-review** check. Expect it to fail with at least one high-severity advisory for `lodash` 4.17.20. If the advisory data has changed, use any version that the Advisory Database lists as affected by a high or critical advisory.
6. Read the summary comment. Then open **Files changed** and display the rich diff of `package.json`.
7. Create the ruleset described above and see the merge button blocked.
8. Clean up: close the pull request, then delete the repository in **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Adding the workflow but no ruleset. The check turns red, and the pull request can still be merged.
- Setting both `allow-licenses` and `deny-licenses`. Choose one.
- Writing license names instead of SPDX identifiers, for example `Apache 2` instead of `Apache-2.0`.
- Leaving out `pull-requests: write`, so the summary comment cannot be posted.
- Expecting dependency review to report new advisories for packages already merged. Use Dependabot alerts for that.

## Key terms

- **Dependency graph**: the list of packages GitHub builds from manifest and lock files.
- **Dependency diff**: the packages a pull request adds, removes or changes.
- **GitHub Advisory Database**: the vulnerability data dependency review checks against.
- **SPDX identifier**: a standard short name for a license, such as `MIT`.
- **OpenSSF Scorecard**: automated checks that score an open-source project's repository.
- **Ruleset**: a set of rules on branches, such as required status checks before merge.
