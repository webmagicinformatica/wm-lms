# GH-500 question patterns and the traps to avoid

You read a question about a developer who pushes a cloud access key. Two options look right: secret scanning and push protection. Both deal with secrets, but only one matches what the question asks. Many GH-500 questions work this way. They describe a situation, then offer features that sound alike. If you know the common question patterns and the pairs of features they mix up, you can find the deciding word quickly.

## Four question patterns

Most questions fall into one of four patterns.

| Pattern | What it asks | What usually decides it |
|---|---|---|
| Which feature | A scenario, then "what should you use?" | When the feature acts and what it looks at |
| Which role | Who can view, dismiss or configure something | Scope: one repository or a whole organization |
| Which file | Where a setting lives | The file name and its path |
| Which setting | Where to turn something on, and at what level | Repository settings or organization security configurations |

For **which role** questions, watch the scope. Repository roles act on one repository. The **security manager** role is granted at organization level and lets a team view and manage security alerts and settings across the organization's repositories.

For **which file** questions, know these:

- `SECURITY.md`: the security policy, telling people how to report a vulnerability.
- `.github/secret_scanning.yml`: excludes paths from secret scanning.
- `.github/dependabot.yml`: configures Dependabot version updates.
- `.github/workflows/codeql.yml` (or a similar name): the CodeQL advanced setup workflow.
- A CodeQL config file, referenced with the `config-file` input: query suites, extra queries and paths.
- `CODEOWNERS`: who must review changes, for example to `.github/workflows/`.

Default setup has no workflow file in the repository. If a question shows a workflow file, it is advanced setup.

For **which setting** questions, decide the level first: a repository's security settings page (Settings, then Code security; the page name has changed over time, so check the current docs), or an organization's code security configurations.

## The confusing pairs

### Dependabot alerts, security updates and version updates

- **Dependabot alerts** tell you that a dependency you already use matches a known vulnerability in the GitHub Advisory Database.
- **Dependabot security updates** go one step further: Dependabot opens a pull request that upgrades the vulnerable package to a version with the fix.
- **Dependabot version updates** keep dependencies current even when nothing is vulnerable. They are the only one of the three you configure in `dependabot.yml`.

### Push protection and secret scanning

| Push protection | Secret scanning |
|---|---|
| Acts at push time | Scans what is already stored |
| Blocks the push | Raises an alert |
| Prevents a leak | Detects a leak |

Secret scanning looks at the full Git history, plus places such as issues and pull request text. Ask yourself: does the question want to prevent a leak, or detect one that already happened?

### Default setup and advanced setup

- **Default setup**: GitHub chooses the languages, the query suite and the schedule. There is no workflow file in your repository.
- **Advanced setup**: a workflow file you commit and edit yourself. Choose it when the question mentions custom queries, a config file, a manual build or special triggers.
- Default setup has to be turned off before an advanced setup workflow takes over.
- For the least effort across many repositories, default setup is usually the answer, often applied through a security configuration.

### Dependency review and Dependabot alerts

**Dependency review** looks at the dependencies a pull request adds or changes, so a problem can be stopped before the code is merged. The dependency review action can fail the check on a severity level or a disallowed license. **Dependabot alerts** look at what is already on the default branch.

## Words that decide the answer

One phrase in the question usually decides.

| Phrase in the question | Points to |
|---|---|
| "least effort", "across every repository" | Default setup, security configurations |
| "before the code is merged", "in the pull request" | Dependency review, or code scanning with a merge protection rule in a ruleset |
| "before it reaches the repository", "at push time" | Push protection |
| "already committed", "in the history" | Secret scanning alerts |
| "custom queries", "manual build" | Advanced setup |
| "keep up to date" with no vulnerability mentioned | Dependabot version updates |

## Plan and licence questions

- On public repositories, secret scanning, push protection, code scanning, the dependency graph, Dependabot and dependency review are free.
- For private and internal repositories, GitHub now sells two products: **GitHub Secret Protection** (secret scanning and push protection) and **GitHub Code Security** (code scanning and dependency review). The exam may still call them GitHub Advanced Security.
- Dependabot alerts and updates work on all repositories without a licence.
- Licences are counted by **active committers**.
- Plan details change, so check the current documentation and pricing page before your exam.

## Worked example

> Your team wants to stop pull requests that add a package with a known high severity vulnerability, **before the code is merged**. What should you use?

1. Find the deciding words: "pull requests" and "before the code is merged".
2. Dependabot alerts sound close, but they report on what is already on the default branch, after the fact.
3. Dependabot security updates fix vulnerable packages; they do not block a pull request.
4. The answer is dependency review, with the action set to fail on high severity:

```yaml
- uses: actions/dependency-review-action@v4
  with:
    fail-on-severity: high
```

A second example: your organization needs CodeQL code scanning on 200 repositories with the least administrative effort. "Least effort" and the scale point to default setup applied through a security configuration. Advanced setup would mean a workflow to maintain in every repository.

## Try it

1. Open your lab repository and go to its security settings page (Settings, then Code security). Read the name of each feature toggle.
2. For each of the four pairs above, write two lines from memory: when each feature acts, and where you configure it.
3. Open the **Security** tab and match each alert list to the feature that produced it.
4. Write three practice questions of your own. In each, mark the deciding phrase in bold.
5. Check your answers against these notes. Nothing was created in GitHub, so there is nothing to clean up; keep your sheet for the final review.

## Exam tips

- Before reading the options, decide when the scenario happens: at push, in a pull request, or on the default branch. That alone removes most wrong options.
- "Least effort" or "at scale" almost always points to default setup or a security configuration, not a hand-written workflow.
- If an option needs a file, check it is the right one: version updates live in `dependabot.yml`, path exclusions for secrets in `secret_scanning.yml`.
- For plan questions, separate public repositories (free) from private ones (Secret Protection or Code Security), and remember Dependabot needs no licence.
- For role questions, ask whether the scope is one repository or the whole organization.

## Key terms

- **Deciding word**: the phrase in a question that picks one feature over a similar one.
- **Push protection**: blocks a push that contains a supported secret.
- **Dependency review**: checks dependency changes in a pull request.
- **Default setup**: CodeQL configured by GitHub, with no workflow file in the repository.
- **Advanced setup**: a CodeQL workflow file you commit and customise.
- **Security manager**: an organization-level role for managing security alerts and settings.
- **Active committer**: the unit by which GHAS licences are counted.
