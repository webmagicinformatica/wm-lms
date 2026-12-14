# Final review: GHAS on one page

A week before the GH-500 exam, most learners have the same problem. You know each feature, but the details blur. Which file excludes a folder from secret scanning? Which role can dismiss an alert? Which product includes dependency review? This page puts GitHub Advanced Security (GHAS) on one sheet that you can read in a few minutes. Copy the tables into your own notes, and add anything you keep forgetting.

## How to read the sheet

Ask the same four questions about every feature:

- **What** does it find or do?
- **When** does it act: at push time, on a pull request, or on the default branch and its history?
- **Where** is it configured: in repository settings, in a file in the repository, or at organization level?
- **Who** can act on its alerts, and **which plan** includes it?

Most scenario questions test one of these four columns. If you can fill in all four for a feature, you can usually rule out the wrong options quickly.

## Each feature at a glance

| Feature | What it finds or does | When it acts | Where it is configured |
|---|---|---|---|
| Push protection | Blocks supported secrets before they land | At push time, from the command line or the web editor | Settings; bypass rules and delegated bypass |
| Secret scanning | Finds secrets that are already committed | Full Git history, plus issues, pull request text, discussions and wikis | Settings; custom patterns; `.github/secret_scanning.yml` for exclusions |
| Dependency graph | Lists direct and transitive dependencies | From manifests and lock files; the dependency submission API adds build-time dependencies | Insights > Dependency graph; SBOM export in SPDX format |
| Dependabot alerts | Known vulnerable dependencies, from the GitHub Advisory Database | When a new advisory matches, or your dependencies change | Settings; auto-triage rules |
| Dependabot security updates | Pull requests that move to a fixed version | After an alert | Settings |
| Dependabot version updates | Pull requests that keep packages current | On a schedule | `.github/dependabot.yml` |
| Dependency review | Shows dependency changes; can fail on severity or license | On pull requests | The dependency review action in a workflow |
| Code scanning with CodeQL | Flaws in your own code, such as SQL injection | On push, pull request and schedule | Default setup in settings, or an advanced setup workflow and config file |
| Third-party code scanning | Results from other tools, in SARIF format | When a workflow uploads them | `github/codeql-action/upload-sarif` with a `category` |
| Security policy and advisories | How to report a vulnerability; handling a report privately | When someone reports | `SECURITY.md`; private vulnerability reporting; repository security advisories |

Scheduled scans matter because new vulnerabilities are found in code that has not changed. Keep the three ideas apart: push protection **prevents**, scanning **detects**, and Dependabot pull requests and Copilot Autofix help you **remediate**.

## The key files

```yaml
# .github/secret_scanning.yml
paths-ignore:
  - "docs/**"
```

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    groups:
      minor-and-patch:
        update-types:
          - "minor"
          - "patch"
  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

```yaml
# .github/codeql/codeql-config.yml
name: "CodeQL config"
queries:
  - uses: security-extended
paths-ignore:
  - "tests/**"
```

- An advanced setup workflow needs `security-events: write` to upload results, usually with `contents: read` and `actions: read`.
- Default setup has no workflow file. Turn it off before an advanced setup workflow takes over.
- The three built-in query suites are `default`, `security-extended` and `security-and-quality`.
- `SECURITY.md` is your security policy. GitHub finds it in the repository root, in `docs/` or in `.github/`.

## Roles and who can dismiss what

- **Write role and above:** can view and dismiss code scanning and Dependabot alerts. The read role cannot dismiss them.
- **Secret scanning alerts** are narrower. By default, repository admins see them and can grant access to other people and teams. The commit author is notified about their own secret.
- **Security manager:** an organization-level role. It gives read access to every repository, plus the right to manage security alerts and settings.
- **Custom repository roles** can add fine-grained security permissions on GitHub Enterprise Cloud.

The exact permission matrix changes over time. Check the access requirements for security features in GitHub Docs.

| Feature | Dismissal or closing reasons |
|---|---|
| Secret scanning | Revoked, false positive, used in tests, won't fix |
| Code scanning | False positive, used in tests, won't fix |
| Dependabot | Fix already started, no bandwidth, tolerable risk, inaccurate alert, vulnerable code not used |

## Free and licensed

- **Public repositories:** secret scanning, push protection, code scanning, the dependency graph, Dependabot and dependency review are free.
- **Private and internal repositories:** GitHub sells two products. **GitHub Secret Protection** covers secret scanning, push protection, custom patterns, validity checks and delegated bypass. **GitHub Code Security** covers CodeQL code scanning, Copilot Autofix, dependency review and security campaigns. The exam may still call all of this GHAS.
- Both are licensed per **active committer** and can be bought on GitHub Team and GitHub Enterprise.
- Dependabot alerts and updates are available on every repository.

Check the current pricing page for prices and plan details.

## Enterprise and GitHub Enterprise Server

- **Security configurations** apply one baseline to all, selected or new repositories. Use the GitHub-recommended configuration or build a custom one. Turn on **enforcement** so repository admins cannot change it. Check licence impact before you apply.
- On **GitHub Enterprise Server (GHES)**, a site administrator enables GHAS in the **Management Console** with a licence.
- Code scanning on GHES needs **GitHub Actions**, self-hosted runners and the CodeQL action on the server.
- Dependabot on GHES needs **GitHub Connect** and the advisory database sync.
- Enterprise policies control who may enable GHAS, and the active committers report shows licence use.

## Worked example: one pull request through the sheet

Asha's team opens a pull request that adds an old npm package and a SQL query built from user input.

1. **When:** it is a pull request, so dependency review and code scanning act here.
2. **What:** dependency review flags the vulnerable package; CodeQL raises a SQL injection alert as an annotation.
3. **Where:** the dependency review action runs in a workflow; a ruleset with code scanning merge protection blocks the merge.
4. **Who:** a developer with the write role can review or dismiss the code scanning alert with a reason.
5. **Plan:** on a private repository, both features need GitHub Code Security.

## Try it

1. Open your lab repository and go to **Settings**, then the code security page in the **Security** part of the sidebar. Write down which features are on.
2. Open the **Security** tab and note which alert lists appear.
3. Open the `.github` folder and list the files you find.
4. On one sheet of paper, draw the four columns and fill a row for each feature without looking.
5. Compare your sheet with this page and mark every gap.
6. Clean up: nothing to clean up. You only read settings and files.

## Exam tips

- Find the deciding column first: "before the code is merged" points to a pull request feature; "before it lands" points to push protection.
- Match files to features: exclusions go in `secret_scanning.yml`, schedules and groups go in `dependabot.yml`, suites and paths go in the CodeQL config file.
- A failed upload from an advanced setup workflow often means `security-events: write` is missing.
- Read plan questions carefully: public repositories get the core features free; private ones need Secret Protection or Code Security.
- For many repositories, the answer with least effort is usually a security configuration, not per-repository settings.

## Key terms

- **Push protection:** blocks supported secrets at push time.
- **Dependency review:** shows and can block dependency changes in a pull request.
- **Security manager:** organization role that manages security alerts and settings across all repositories.
- **Active committer:** the unit GHAS products are licensed by.
- **Security configuration:** a reusable set of security settings applied across an organization or enterprise.
