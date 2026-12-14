# Configuring dependabot.yml and Dependabot rules

You turn on Dependabot version updates on a Monday. By Friday you have a long list of small pull requests, each one bumping a single package, and nobody wants to review them. Turning Dependabot off is not the answer. The answer has two parts: a well-written `dependabot.yml` file that shapes the pull requests, and Dependabot auto-triage rules that quiet the alerts you have already decided about.

## What dependabot.yml does

Version updates are controlled by one file in your repository: `.github/dependabot.yml`. Dependabot reads it from the default branch. It tells Dependabot which package managers to check, where their manifest files live, how often to check, and how to group and limit the pull requests it opens. Many of the same options also affect security update pull requests.

## The required keys

Every file has the same skeleton:

- `version: 2`: the configuration format. It is always 2.
- `updates`: a list. Each entry covers one package ecosystem in one location.
- `package-ecosystem`: the package manager, for example `npm`, `pip`, `maven` or `github-actions`.
- `directory` or `directories`: where the manifest lives, relative to the repository root. `directories` takes a list and accepts wildcards, which helps in monorepos, for example `["/", "/services/*"]`.
- `schedule`: how often to check, with `interval` set to a value such as `daily`, `weekly` or `monthly`. Optional keys such as `day`, `time` and `timezone` fine-tune it. Check the current documentation for the full list of intervals.

Each entry needs an ecosystem, a directory and a schedule.

## Options that shape the pull requests

| Option | What it does |
|---|---|
| `groups` | Combines several updates into one pull request. Match by `patterns`, `exclude-patterns`, `dependency-type` (production or development) or `update-types` (major, minor, patch). |
| `applies-to` (inside a group) | `version-updates` by default. Set `security-updates` to group security fixes instead. |
| `ignore` | Skips a dependency, specific versions, or update types such as `version-update:semver-major`. |
| `allow` | Updates only the dependencies you list, for example only direct dependencies. |
| `open-pull-requests-limit` | Caps open version update pull requests. The default is 5. Setting `0` stops version updates but does not affect security updates. |
| `target-branch` | Sends version update pull requests to a branch other than the default. Security updates still target the default branch. |
| `labels`, `assignees` | Add labels and assign users so the right people notice the pull request. |

The options for requesting reviewers have changed over time. Check the current documentation, which points to a CODEOWNERS file for review routing.

## Worked example

This file checks npm and GitHub Actions weekly, groups all minor and patch npm updates into one pull request, and skips major versions of `express` until your team plans that upgrade.

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    labels:
      - "dependencies"
    groups:
      minor-and-patch:
        update-types: ["minor", "patch"]
    ignore:
      - dependency-name: "express"
        update-types: ["version-update:semver-major"]

  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

On the next run you see one grouped pull request for the npm minor and patch updates, a separate pull request for any action updates, and no pull request for a new major version of `express`.

## Private registries and Dependabot secrets

If your packages come from a private registry, add a top-level `registries` section and reference it from the update entry:

```yaml
version: 2
registries:
  npm-private:
    type: npm-registry
    url: https://npm.example.com
    token: ${{secrets.NPM_TOKEN}}
updates:
  - package-ecosystem: "npm"
    directory: "/"
    registries:
      - npm-private
    schedule:
      interval: "weekly"
```

The secret must be a **Dependabot secret**, created under **Settings > Secrets and variables > Dependabot**. Dependabot secrets are separate from Actions secrets: a Dependabot run cannot read an Actions secret, even one with the same name. Workflows triggered by Dependabot, such as checks on its pull requests, also receive Dependabot secrets rather than Actions secrets.

## Where Dependabot runs

Each update run is a Dependabot job that runs on GitHub Actions runners. You can follow these runs and their logs in the repository's **Actions** tab, and from **Insights > Dependency graph > Dependabot**. Organizations can choose to run these jobs on their own runners; check the current documentation for the setup and for billing details.

## Auto-triage rules

The configuration file controls pull requests. Alert noise is handled somewhere else: **Dependabot auto-triage rules**, found in the repository's security settings under the Dependabot section (the settings area is labelled Code security or Advanced Security depending on the layout).

- **GitHub presets**: ready-made rules. One example dismisses low-impact alerts for development-only npm dependencies, which rarely reach production.
- **Custom rules**: match alerts by properties such as package name, severity, scope or ecosystem.
- **Actions**: a matching rule can dismiss alerts, snooze them until a patch is available, or open security update pull requests.

Auto-dismissed alerts are not deleted. You can still filter for them and reopen them. Which rule types are available depends on whether the repository is public and on your plan, so check the current documentation.

## dependabot.yml vs Dependabot rules

| dependabot.yml | Dependabot rules |
|---|---|
| Lives in the repository as code | Set in repository settings |
| Shapes update pull requests | Decides which alerts need attention |
| Use it for fewer, better pull requests | Use it for fewer alerts to review |

## Try it

1. Create a new public test repository with a README.
2. Add a `package.json` with **Add file > Create new file** and this content: `{"name": "demo", "version": "1.0.0", "dependencies": {"express": "4.17.1", "lodash": "4.17.20"}}`. Commit to `main`.
3. Create `.github/dependabot.yml` with the npm entry from the worked example and commit it to `main`.
4. Open **Insights > Dependency graph > Dependabot** and open the npm entry's update log. Also look in the **Actions** tab for the Dependabot run.
5. When the run finishes, open **Pull requests**. You should see one grouped version update pull request, and no pull request for a major `express` version. If security updates are on, security fixes may arrive as separate pull requests.
6. Open the repository's security settings and read the Dependabot rules section and its preset rule.
7. Clean up: close the pull requests, then delete the repository with **Settings > General > Delete this repository**.

## Exam tips

- Know the required keys: `version: 2`, `updates`, `package-ecosystem`, `directory` or `directories`, and `schedule.interval`.
- To combine updates into one pull request, use `groups`. To group security fixes, set `applies-to: security-updates`.
- `open-pull-requests-limit: 0` stops version updates only; security updates keep coming.
- A private registry token for Dependabot goes in a Dependabot secret, not an Actions secret.
- Fewer pull requests: change `dependabot.yml`. Fewer alerts to review: add an auto-triage rule.

## Key terms

- **dependabot.yml**: the file in `.github/` that configures Dependabot updates.
- **Package ecosystem**: the package manager Dependabot checks, such as npm or pip.
- **Group**: a set of updates Dependabot combines into one pull request.
- **Dependabot secret**: a secret available only to Dependabot runs and Dependabot-triggered workflows.
- **Auto-triage rule**: a rule that dismisses, snoozes or acts on Dependabot alerts automatically.
