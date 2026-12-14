# Security gates developers accept: thresholds, new-code-only and warn vs block

A team adds a security scanner to every pull request. On the first day it fails every build, because it finds hundreds of problems that were already in the code. Within a week, people are clicking past it, adding `continue-on-error`, or asking for it to be removed. The scanner did its job. The gate design is what failed.

A **security gate** is a check that can stop a merge. This lesson shows how to design gates that block real risk and still let the team ship.

## Why gates get bypassed

Developers accept a gate when it is fair. A gate feels unfair when it:

- fails for problems the author did not create
- blocks on low-risk findings that nobody plans to fix
- takes so long that people stop waiting for feedback
- fails with a message that does not say what to do next

Each of these has a design fix. The rest of this lesson covers them one at a time.

## Block or warn

Not every finding deserves to stop a merge. A simple rule works well: **block on new high and critical findings, and warn on the rest**. A warning is still reported in the pull request, but it does not stop the merge.

| Block when the finding is | Warn when the finding is |
|---|---|
| New in this pull request | Already in the existing backlog |
| High or critical severity | Medium or low severity |
| Fixable, with a known patch or change | Not fixable yet, or from a noisy, low-confidence rule |

Most scanners let you express this with a severity threshold and an exit code. For example, Trivy fails only on high and critical findings with:

```bash
trivy image --severity HIGH,CRITICAL --exit-code 1 ghcr.io/my-org/octo-app:1.0
```

The same scan with `--exit-code 0` reports findings without failing the step, which gives you a warning instead of a block.

## New code only vs the backlog

**New-code-only** means the gate judges the pull request on what it changes, not on the whole repository. The scanner compares results on the pull request branch with results on the base branch:

- Findings that appear only on the pull request branch are **new**. They belong to the author, who can fix them while the code is fresh in their mind.
- Findings that exist on both branches are the **backlog**. Blocking on them punishes someone for code they never touched.

The backlog still needs a process: a list of findings, an owner for each and a target date. It is fixed over time, not at the merge.

Several tools work this way already. GitHub code scanning shows the alerts that a pull request introduces, and dependency review only looks at the dependencies a pull request adds or changes. For other tools, check their documentation for a baseline or diff-aware mode.

## Fast checks on every pull request, slow scans nightly

A pull request check that takes an hour teaches people to batch their changes. Split the work by speed:

- **Every pull request:** checks that finish in minutes, such as secret scanning, dependency review, linting and scanning the code that changed.
- **Nightly:** slow or deep work, such as a full active scan of a test environment or a rescan of every image already in the registry.

In GitHub Actions, a `schedule` trigger uses cron syntax, runs in UTC and runs on the default branch:

```yaml
on:
  schedule:
    - cron: "0 2 * * *"
```

This runs at 02:00 UTC every day. Nightly results should open issues or alerts for the owning team. They should not fail someone's unrelated pull request.

## Messages that say how to fix

A red check that says only "failed" costs the developer time. Every blocking message should say what is wrong, where it is, and how to fix it, with a link or pointer to the next step. In GitHub Actions you can print an annotation with a workflow command such as `::error::` or `::warning::`, and point to a fix guide kept in the repository, for example `docs/security-gates.md`.

## Enforcing the gate: code scanning merge protection in rulesets

A failing check matters only if it can stop the merge. In GitHub you enforce that with a **ruleset** on the default branch (Settings > Rules > Rulesets):

- **Require code scanning results** blocks a merge when code scanning reports problems on the pull request. You choose the tool, for example CodeQL, and set thresholds such as security alerts of high or higher.
- **Require status checks to pass** covers gates that are not code scanning, such as a dependency review job.
- Keep the bypass list short, so the gate means the same thing for everyone.

Rule availability depends on your plan and on whether the repository is public or private. Check the current GitHub documentation before you rely on a rule.

## Worked example

This workflow blocks on new high and critical dependency advisories, warns on everything else and explains the fix when it fails:

```yaml
name: dependency-gate
on: pull_request
permissions:
  contents: read
jobs:
  deps:
    runs-on: ubuntu-latest
    steps:
      - name: Block new high and critical advisories
        uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high

      - name: Warn on every severity
        if: always()
        uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: low
          warn-only: true

      - name: Explain the fix
        if: failure()
        run: echo "::error title=Dependency gate::A new dependency has a high or critical advisory. Upgrade to the patched version shown above. See docs/security-gates.md"
```

- The first step fails the job only for new high or critical advisories.
- The second step runs even after a failure. With `warn-only: true` it reports findings but never fails the job.
- The last step runs only on failure and prints a clear annotation.

In your own repositories, pin each action to a full commit SHA, as covered when we look at SHA pinning.

## Try it

1. In a public fork of the sample app, confirm the dependency graph is on under **Settings > Code security**.
2. Create `.github/workflows/dependency-gate.yml` with the worked example and commit it to `main`.
3. On a new branch, add an old version of a package with a known high advisory (the lab notes give one) and open a pull request.
4. Read the checks: the gate fails, the warning step reports findings and the error annotation explains the fix.
5. Open **Settings > Rules > Rulesets > New ruleset > New branch ruleset**. Name: `security-gates`. Enforcement status: **Active**. Target branches: **Include default branch**. Enable **Require status checks to pass** and add the `deps` check. Save.
6. Refresh the pull request and see that merging is blocked.
7. Clean up: close the pull request, delete the branch, and delete the ruleset if you do not want to keep it.

## Common mistakes

- Turning on a new scanner in blocking mode against the whole repository, so the backlog blocks every pull request.
- Using `continue-on-error: true` as a warning. The check turns green, so the finding is easy to miss.
- Running slow, deep scans on every pull request instead of on a schedule.
- Failing with a bare "scan failed" message and no fix pointer.
- Leaving the backlog with no owner or date, so warnings pile up forever.

## Key terms

- **Security gate:** a check that can stop a merge or a deploy.
- **Threshold:** the lowest severity that makes a check fail.
- **New-code-only:** judging a pull request only on the findings it introduces.
- **Backlog:** existing findings, tracked and fixed outside the merge.
- **Ruleset:** a set of GitHub rules that protect branches, including required checks and code scanning results.
