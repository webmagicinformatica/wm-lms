# Make CI a required check before merge

A workflow that runs on every pull request is useful, but on its own it only reports. If the check turns red, the merge button still works, and a busy teammate can merge a broken change into `main`. A **required status check** closes that gap. GitHub refuses to merge the pull request until the check passes.

## What a required status check is

Continuous integration (CI) means checking every change automatically as it arrives. When a GitHub Actions job runs for a pull request, it reports a **status check** on the latest commit of the branch. A status check is a name and a result: pending, success or failure.

A check becomes **required** when a ruleset on the target branch says so. A ruleset is a named set of rules for branches or tags. A classic branch protection rule can do the same job. Once a check is required:

- the pull request cannot merge while the check is pending or failing;
- the check must pass on the **latest** commit, so pushing a new commit starts it again;
- the rule applies to everyone, including admins, unless they are on the ruleset's **bypass list**.

## How to add a check to the main ruleset

1. In the repository, open **Settings > Rules > Rulesets**.
2. Choose **New ruleset > New branch ruleset**. If you already have a ruleset for `main`, open it and edit it instead.
3. Enter a **Ruleset name** and set **Enforcement status** to **Active**. Under **Target branches**, choose **Add target > Include default branch**.
4. Under the branch rules, tick **Require status checks to pass**.
5. Choose **Add checks** and search for the check name. The list suggests checks that have run recently in the repository, so run the workflow at least once first.
6. Optionally, tick **Require branches to be up to date before merging**. The branch must then contain the latest `main`, so the check tests the code as it will be after the merge.
7. Choose **Create**, or **Save changes** if you edited an existing ruleset.

## Choosing the right check name

The check name comes from the **job**, not from the workflow file name.

| Job definition | Check name to add |
|---|---|
| job id `html` with `name: html-and-links` | `html-and-links` |
| job id `html` with no `name` | `html` |
| matrix job `test` with `os: [ubuntu-latest, windows-latest]` | one check per combination, such as `test (ubuntu-latest)` |

On the pull request, a check is shown as the workflow name, a slash and the job name, followed by the event, for example `Site check / html-and-links (pull_request)`. Add only the job name part.

If you rename a job later, update the ruleset as well. Otherwise the ruleset keeps waiting for a check that never reports, and every pull request stays blocked.

## What a blocked merge box looks like

The merge box sits at the bottom of the pull request's **Conversation** tab.

- While the workflow runs, the required check shows as in progress and you cannot merge.
- When the check fails, it shows a red cross and the box says that merging is blocked.
- Required checks carry a **Required** label next to their name. This separates them from checks that are only informational.
- A required check that never starts shows as expected and waiting for a status. This usually means the name in the ruleset does not match any job, or the workflow did not run.
- People on the bypass list may see an option to merge anyway. Use it only when you really mean to skip the rules.

The exact wording in the box can change over time. Check the current GitHub documentation on required status checks.

## Handling a failed check

Choose **Details** next to the red check to open the run log, and find the first failing line. Then decide what kind of failure it is.

| Failure | What to do |
|---|---|
| Flaky: nothing in your change caused it, for example a network timeout | On the run page, choose **Re-run jobs > Re-run failed jobs** (or **Re-run all jobs**) |
| Real: the log points at your code, for example a broken link | Fix it and push to the same branch; the new commit starts a new run |

Re-running a real failure gives you the same red result, because it tests the same commit again. When you re-run, you can also tick **Enable debug logging** to get more detail in the log.

## Why checks and reviews together protect main

A required check answers a mechanical question: does this commit pass the tests you wrote? It runs every time and never gets tired. It cannot judge whether the change is a good idea. A required review adds a person who reads the intent and the design of the change. Put both rules in the same ruleset for `main`. Then every change arrives through a pull request that has passed its checks and has been read by someone else.

## Worked example

This workflow validates the site's HTML pages on every pull request that targets `main`:

```yaml
name: Site check
on:
  pull_request:
    branches: [main]

jobs:
  html:
    name: html-and-links
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v5
      - run: npx --yes html-validate *.html
```

- The workflow is called `Site check`.
- The job id is `html`, but the job has a `name`, so the check name to add to the ruleset is `html-and-links`.
- A pull request that adds an unclosed `<div>` fails the check, and the merge box shows that merging is blocked.
- After you fix the page and push to the same branch, a new run starts, the check turns green and you can merge.

## Try it

Use `my-site`, or any repository you own with a workflow that runs on `pull_request` to `main`.

1. Open the **Actions** tab, open the latest run of your workflow and note the job name shown on the left.
2. Open **Settings > Rules > Rulesets**. Edit your ruleset for `main`, or choose **New ruleset > New branch ruleset** with Ruleset name `main-checks`, Enforcement status **Active** and target **Include default branch**.
3. Tick **Require status checks to pass**, choose **Add checks**, type the job name and select it. Choose **Create** or **Save changes**.
4. On a new branch, add an unclosed `<div>` to `index.html` and open a pull request to `main`.
5. Wait for the check to fail. Read the merge box, then choose **Details** and find the failing line in the log.
6. Fix the page, commit to the same branch and watch the new run. When the check is green, merge the pull request.
7. Clean up: delete the branch from the pull request page. Keep the ruleset if you are building the sample site; otherwise delete it from **Settings > Rules > Rulesets**.

## Common mistakes

- Adding the workflow name, such as `Site check`, instead of the job name.
- Adding `paths` filters to a workflow whose check is required. When the workflow is skipped, the check stays pending and the pull request is blocked.
- Renaming a job without updating the ruleset.
- Re-running a real failure and hoping it passes.
- Leaving the ruleset's enforcement status as **Disabled**, or as **Evaluate** where that mode is available. Neither one blocks a merge.

## Key terms

- **Status check**: a named pass, fail or pending result reported on a commit.
- **Required status check**: a check that must pass on the latest commit before a pull request can merge.
- **Ruleset**: a named set of rules applied to branches or tags in a repository.
- **Bypass list**: the people, teams or apps allowed to skip a ruleset's rules.
- **Flaky failure**: a failure not caused by your change, such as a network timeout.
- **Re-run failed jobs**: runs only the failed jobs of a workflow run again, on the same commit.
