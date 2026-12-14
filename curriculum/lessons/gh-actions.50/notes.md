# Governing workflows at scale: rulesets and required workflows

Your security team asks for one promise: no pull request merges anywhere until a dependency scan has passed. Your organization has fifty repositories. You could copy a scan workflow into each one, but copies drift. Someone edits one copy, someone disables another, and a new repository starts without it. Rulesets let you enforce the scan from one place instead.

## What it is and why it matters

A **ruleset** is a named set of rules that applies to branches or tags. Common rules are "Require a pull request before merging", "Require status checks to pass" and "Block force pushes". You can create a ruleset in a single repository or at the organization level.

An organization ruleset targets many repositories at once. Organization owners manage it, and an admin of a single repository cannot edit or remove it. That makes it the right tool for controls every team must follow, such as a security scan.

At the organization level there is one more rule: **Require workflows to pass before merging**. It points at a workflow file in a central repository and runs that workflow on pull requests in every targeted repository, even though those repositories have no copy of the file. Organization rulesets and this rule are not available on every GitHub plan, so check the current documentation for yours.

## How a required workflow works

1. The security team keeps the scan workflow in a central repository, for example `my-org/ci-policies`.
2. An organization ruleset adds the rule "Require workflows to pass before merging" and points at that file and a ref: a branch, a tag or a commit SHA.
3. The ruleset targets repositories (by name pattern or by custom property) and branches (often the default branch).
4. When someone opens a pull request against a targeted branch, the central workflow runs, and its result appears as a check on the pull request.
5. Merging stays blocked until the run passes. Only roles, teams or apps on the ruleset's **bypass list** can skip it.

## Key options and limits

| Setting | What it controls | Good practice |
|---|---|---|
| Target repositories | Which repositories the ruleset applies to | Start with a small name pattern, then widen |
| Target branches | Which branches need the check | Usually the default branch |
| Workflow and ref | Which file runs, and which version of it | Pin to a tag or a commit SHA |
| Bypass list | Who can merge without passing | Keep it short |
| Enforcement status | Whether the rules are applied | Use Disabled while you prepare; some plans also offer an Evaluate mode |

Things to keep in mind:

- The central workflow should run on the `pull_request` event. If your repositories use a merge queue, it also needs the `merge_group` event. Check the current documentation for the supported events.
- If the central repository is private or internal, its Actions access setting must allow the other repositories to use its workflows (see the section on sharing below).
- Older material describes a separate "required workflows" feature. Today you set this up with the ruleset rule.

## Required status checks vs required workflows

| Require status checks to pass | Require workflows to pass before merging |
|---|---|
| Names a check, such as `dependency-review` | Names a workflow file and a ref |
| The repository must produce the check with its own workflow | The central workflow runs in every targeted repository |
| Repository or organization ruleset | Organization ruleset |
| Fits when each team owns its own pipeline | Fits when one team owns a control for everyone |

## Org-wide templates and shared actions

Rulesets enforce. Two other tools help teams follow the same path without forcing them.

- **Organization workflow templates** live in the `workflow-templates/` folder of the organization's `.github` repository, each with a `.properties.json` metadata file. They appear under **Actions > New workflow**. Each repository gets a copy, so later changes to the template do not reach repositories that already used it.
- **Shared actions and reusable workflows** can come from a private or internal repository. An **internal repository** is visible to all members of the enterprise. In the sharing repository, open **Settings > Actions > General**, and under **Access** allow repositories in the organization (or, for an internal repository, the enterprise) to use it.

## Worked example

The central file `.github/workflows/security-scan.yml` in `my-org/ci-policies`:

```yaml
name: Security scan
on:
  pull_request:

permissions:
  contents: read

jobs:
  dependency-review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/dependency-review-action@v4
        with:
          fail-on-severity: high
```

- It listens for pull requests.
- The `permissions` block keeps the `GITHUB_TOKEN` read only, because the scan writes nothing.
- The dependency review action fails the check when a pull request adds a dependency with a known vulnerability of high or critical severity.

On public repositories, dependency review works on the free plan. On private repositories it needs a paid security feature, so check the current documentation before you roll it out.

The organization ruleset then uses: name `require-security-scan`, target repositories matching `api-*`, target branch the default branch, and the rule "Require workflows to pass before merging" pointing at repository `my-org/ci-policies`, file `.github/workflows/security-scan.yml`, ref `v1` (a tag).

## Try it

Organization rulesets are not on every plan, so this version uses a repository ruleset and a required status check in a free account. The idea is the same.

1. Create a public repository named `ruleset-lab` with a README.
2. Add `.github/workflows/security-scan.yml` with the YAML above and commit it to `main`.
3. Open **Settings > Rules > Rulesets > New ruleset > New branch ruleset**. Ruleset name: `require-security-scan`. Enforcement status: **Active**. Under **Target branches**, choose **Add target > Include default branch**.
4. Under **Rules**, tick **Require a pull request before merging** and **Require status checks to pass**. Select **Add checks**, type `dependency-review` and add it. Select **Create**.
5. Edit the README in the browser, choose **Create a new branch for this commit and start a pull request**, and open the pull request. The merge button waits until the `dependency-review` check passes.
6. If your organization's plan includes it, repeat the idea at **Organization settings > Repository > Rulesets** with the rule "Require workflows to pass before merging".
7. Clean up: delete the ruleset from **Settings > Rules > Rulesets**, then delete the repository under **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- "Run one workflow on pull requests in many repositories without adding a file to each" points to an organization ruleset with **Require workflows to pass before merging**.
- A workflow template is a copy to start from. It enforces nothing, and later template changes do not reach existing copies.
- A required status check only names a check; the repository must still produce it. A required workflow runs a central file itself.
- To share actions or reusable workflows from a private or internal repository, use **Settings > Actions > General > Access** in that repository.
- Anyone on a ruleset's bypass list can merge without the required checks, so keep that list short.

## Key terms

- **Ruleset**: a named set of rules for branches or tags, at repository or organization level.
- **Required workflow**: a central workflow that an organization ruleset runs on pull requests in targeted repositories.
- **Bypass list**: the roles, teams or apps allowed to skip a ruleset's rules.
- **Workflow template**: a starter file in the organization's `.github` repository that teams copy.
- **Internal repository**: a repository visible to all members of an enterprise.
