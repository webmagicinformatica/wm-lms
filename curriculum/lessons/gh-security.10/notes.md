# Where GHAS fits in the development lifecycle: shift left feature by feature

A developer pastes a real access token into a config file, commits it and pushes. Three weeks later, a security review finds the token in the repository's history. By then, anyone with read access could have copied it. Now imagine the same push being blocked in a second, before the token ever reached GitHub. The mistake is the same, but the cost is very different.

GitHub Advanced Security (GHAS) is a set of features: push protection, secret scanning, dependency review, Dependabot and code scanning. Each one acts at a different point on the path your code takes. If you know where each feature acts, you can pick the right one for a problem and explain what it will and will not catch.

## What "shift left" means

Picture the life of a change as a line from left to right:

1. You write code and commit it.
2. You push it to GitHub.
3. You open a pull request and it is reviewed.
4. It is merged into the default branch.
5. It is deployed and runs in production.

**Shift left** means moving security checks toward the start of that line, closer to the moment the mistake is made. Think of spell-check while you type, compared with a proofreader who reads the book after it has been printed. Both find errors, but only one lets you fix them cheaply.

## The lifecycle, stage by stage

| Stage | Feature | What it does | Type |
|---|---|---|---|
| Push | Push protection | Blocks a push that contains a supported secret, from the command line or the web editor | Prevention |
| Pull request | Dependency review | Shows dependencies the change adds, removes or updates, with known vulnerabilities; the dependency review action can fail the check | Prevention |
| Pull request | Code scanning | Analyses the change and adds annotations and a check; a ruleset with merge protection can block the merge | Prevention |
| Full history | Secret scanning | Scans the full Git history on all branches, plus issues, pull request descriptions and comments, discussions and wikis | Detection |
| Default branch | Dependabot alerts | Compares the dependency graph of the default branch with published advisories | Detection |
| Over time | Scheduled code scanning | Runs queries again on a schedule, so it can find problems in code that has not changed | Detection |
| After detection | Dependabot security updates, Copilot Autofix | Propose a fix as a pull request or a suggested code change | Remediation |

### At push time

Push protection checks what you push for supported secrets. If it finds one, the push is blocked and the secret never lands in the repository. You can bypass a block by choosing a reason, but the bypass is recorded, so the decision stays visible to the people responsible for security. Who may bypass, and how, is covered when we look at custom patterns and bypass control.

### On the pull request

Dependency review compares the dependencies in the base branch with those in your pull request. It shows what is new or changed and flags known vulnerabilities. With the dependency review action, the check can fail and stop the pull request.

Code scanning also runs on pull requests. Results appear as annotations on the changed lines and as a check. A ruleset with the code scanning merge protection rule can stop the merge when an alert meets a severity you choose.

### On the default branch, the history and over time

Secret scanning looks at more than new pushes. When you turn it on, it scans the full Git history on every branch, so an old commit can still raise an alert. It also scans issues, pull request text, discussions and wikis, because secrets get pasted into conversations too.

Dependabot alerts work from the dependency graph of your default branch. When a new advisory is published for a package you already use, you get an alert, even though nobody changed your code.

Code scanning can also run on a schedule. The CodeQL queries keep improving, so a scheduled scan can find a problem in code that has not changed for months. A typical code scanning workflow lists all three triggers:

```yaml
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
  schedule:
    - cron: '30 1 * * 1'
```

This is only the trigger part of a workflow. The full workflow is covered when we look at the CodeQL advanced setup workflow.

## Prevention, detection and remediation

- **Prevention** stops a problem from entering the default branch: push protection, dependency review, and code scanning with merge protection.
- **Detection** finds problems that are already there: secret scanning alerts, Dependabot alerts and code scanning alerts on the default branch.
- **Remediation** helps you fix them: Dependabot security updates open a pull request that upgrades a vulnerable package, and Copilot Autofix can suggest a code change for a code scanning alert. You still review every suggestion. Availability of Copilot Autofix depends on your plan; check the current GitHub documentation.

A strong setup uses all three. Prevention is never perfect, and detection without fixes only produces a growing list.

## Why a fix in the pull request costs less

| Fix in the pull request | Fix in production |
|---|---|
| The author still has the context | The code may have changed hands |
| A change to one branch nobody depends on | Patch, test and redeploy |
| Nothing has been exposed | The problem may already be exposed |
| A small, local change | For secrets: rotation, log review and follow-up |

## Worked example

Follow one change through the checkpoints:

1. A developer adds a new package and, by mistake, a hard-coded token. On push, **push protection** blocks the token. They move it to a secrets manager and push again.
2. They open a pull request. **Dependency review** flags the new package because it has a known high severity vulnerability. They choose a patched version before merging.
3. Months later, a new advisory is published for another package the project already uses. **Dependabot** raises an alert on the default branch and opens a security update pull request.

Each problem was caught at the earliest point where a feature could see it.

## Try it

1. In GitHub, select **+ > New repository**. Name: `ghas-lifecycle-test`, Visibility: **Public**, tick **Add a README file**, then **Create repository**.
2. Open **Settings**, then the **Code security** page (in newer versions of the UI it may be labelled **Advanced Security**; check the GitHub documentation if you cannot find it).
3. For each feature listed there, write down the stage where it acts (push, pull request, default branch and history, over time) and whether it prevents, detects or remediates.
4. Open the **Security** tab and **Insights > Dependency graph** to see where results will appear.
5. Clean up: **Settings > General**, scroll to **Danger Zone**, select **Delete this repository** and confirm.

## Exam tips

- Watch the timing words. "Before the secret reaches GitHub" or "at push time" points to push protection. "Before the code is merged" points to dependency review or code scanning with merge protection.
- Dependency review acts on pull requests. Dependabot alerts report on the default branch. Questions often swap the two.
- A Dependabot alert can appear with no code change at all, when a new advisory is published.
- Secret scanning covers the full Git history on all branches, plus issues, pull request text, discussions and wikis. Deleting a file does not remove the secret from history.
- Be ready to sort features into prevention, detection and remediation.

## Key terms

- **Shift left**: moving checks earlier in the development lifecycle.
- **Push protection**: blocks pushes that contain supported secrets.
- **Dependency review**: shows and can block dependency changes in a pull request.
- **Merge protection**: a ruleset rule that blocks merging when code scanning finds serious alerts.
- **Dependabot alert**: a notice that a dependency on the default branch has a known vulnerability.
- **Dependabot security update**: a pull request that upgrades a vulnerable dependency.
- **Remediation**: fixing a problem that has been detected.
