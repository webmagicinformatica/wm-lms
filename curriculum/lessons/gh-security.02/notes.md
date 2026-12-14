# Dependabot alerts, security updates and version updates

Your project depends on packages that other people wrote. One day a security problem is published for the exact version you use. If nothing is watching, you may not hear about it for months. Dependabot is the GitHub feature that watches for you. It tells you when a dependency is risky, and it opens pull requests to fix it.

## What it is and why it matters

A **dependency** is any package your code relies on, such as a library you install with npm or pip. Most projects have far more dependencies than files of their own code, so much of the code you ship was written by someone else. Dependabot gives you three related features:

| Feature | What it does | Where you turn it on |
|---|---|---|
| Dependabot alerts | Warns you when a dependency has a known vulnerability | Repository settings |
| Dependabot security updates | Opens a pull request that upgrades the vulnerable package | Repository settings |
| Dependabot version updates | Opens pull requests to keep packages current on a schedule | `.github/dependabot.yml` |

All three build on the dependency graph.

## The dependency graph

GitHub reads the manifest and lock files in your repository and builds a list of every package your code relies on. Examples are `package.json` and `package-lock.json` for npm, or `requirements.txt` for pip. The list includes:

- **direct dependencies**, the ones you chose;
- **transitive dependencies**, the packages those packages pull in.

You find it under **Insights > Dependency graph**. It is on by default for public repositories, and you can turn it on for private ones in settings. Check the current documentation for the list of supported ecosystems.

## Alerts and severity

GitHub compares your dependency graph with the **GitHub Advisory Database**, a public collection of known security problems in open source packages. You can browse it at github.com/advisories. When one of your versions is affected, you get a **Dependabot alert** on the **Security** tab.

Each alert shows:

- the **severity**: low, moderate, high or critical;
- which versions are affected;
- the **patched version**, the first version that fixes the problem.

You either fix the alert by upgrading, or **dismiss** it and record a reason, for example when the risky code is never used in your project. The reason tells your team it was a decision, not an oversight.

## Security updates

Alerts tell you about a problem. **Security updates** fix it. When an alert appears, Dependabot opens a pull request that raises the package to the minimum version that fixes the vulnerability, and it updates the lock file too.

That pull request goes through the same checks and reviews as any other change, so your tests show whether the new version breaks anything. Dependabot picks the smallest safe jump because a smaller change carries less risk.

Turn on alerts and security updates in **Settings > Advanced Security**. The menu name has changed over time (some accounts show **Code security**), so check the documentation if yours looks different.

## Worked example: version updates with dependabot.yml

Security updates only react to known problems. **Version updates** keep packages current even when nothing is wrong, so you never face one huge, painful upgrade. You configure them in a file at `.github/dependabot.yml`:

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
    open-pull-requests-limit: 5
    groups:
      dev-dependencies:
        dependency-type: "development"
        update-types: ["minor", "patch"]

  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

What each key does:

- `version: 2` is the configuration file format version.
- `package-ecosystem` names the package manager, such as `npm`, `pip`, `docker` or `github-actions`. The actions your workflows use are dependencies too.
- `directory` is where the manifest lives, relative to the repository root.
- `schedule.interval` sets how often Dependabot checks. `daily`, `weekly` and `monthly` are the common choices.
- `open-pull-requests-limit` caps how many version update pull requests can be open at once. It defaults to 5.
- `groups` bundles several updates into one pull request. Here, every minor and patch update to development dependencies arrives in a single pull request.

Grouping is the main tool against pull request overload. Weekly updates, a small limit and groups for low-risk changes usually give a team a steady, reviewable flow instead of a flood. By default, groups apply to version updates; add `applies-to: security-updates` to a group if you want security updates grouped too. You can also use `ignore` to skip specific dependencies or update types.

## Security updates vs version updates

| | Security updates | Version updates |
|---|---|---|
| Triggered by | An alert | Your schedule |
| Moves to | The minimum fixed version | The latest version |
| Turned on in | Repository settings | `.github/dependabot.yml` |

## SECURITY.md and private vulnerability reporting

Dependabot protects you from bugs in other people's code. For bugs in your own project:

- Add a **security policy**: a `SECURITY.md` file in the repository root, the `docs` folder or the `.github` folder. It tells people how to report a problem and which versions you support. GitHub links it from the Security tab.
- Turn on **private vulnerability reporting** in the same security settings. A researcher can then report a problem through your Security tab instead of opening a public issue. The report arrives as a draft security advisory that only maintainers and the reporter can see, so you can fix the problem before the details are public.

## Try it

This uses a free GitHub account and a public test repository. Nothing here costs money.

1. Create a new public repository: **Repositories > New**, Name: `dependabot-test`, tick **Add a README file**, then **Create repository**.
2. Choose **Add file > Create new file**, name it `package.json`, paste the content below and commit. It pins an old library release with published advisories, so never use this file in a real project.

```json
{
  "name": "dependabot-test",
  "version": "1.0.0",
  "private": true,
  "dependencies": {
    "lodash": "4.17.15"
  },
  "devDependencies": {
    "eslint": "8.0.0"
  }
}
```

3. Open **Insights > Dependency graph** and find both packages in the list.
4. Open **Settings > Advanced Security** and enable **Dependabot alerts** and **Dependabot security updates**.
5. After a few minutes, open **Security > Dependabot**. Open an alert and read its severity and patched version.
6. Create `.github/dependabot.yml` with the example above, without the `github-actions` entry (this repository has no workflows), and commit it.
7. Open **Pull requests** and read what Dependabot opened: a security update, a version update, or both.
8. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Merging Dependabot pull requests before the checks have run. A patch can still break your code.
- Turning on daily version updates with no groups, then ignoring the flood of pull requests.
- Dismissing alerts without a reason, so nobody knows later whether it was a decision.
- Forgetting the `github-actions` ecosystem, so the actions in your workflows never get updated.
- Expecting workflows triggered by Dependabot to read your Actions secrets. They get a read-only token and no Actions secrets; Dependabot has its own separate secrets.

## Key terms

- **Dependency graph**: the list of direct and transitive packages GitHub builds from your manifest and lock files.
- **GitHub Advisory Database**: a public collection of known vulnerabilities in open source packages.
- **Dependabot alert**: a warning that one of your dependency versions has a known vulnerability.
- **Security update**: a Dependabot pull request that upgrades a vulnerable package to the minimum fixed version.
- **Version update**: a scheduled Dependabot pull request that keeps a package current.
- **Group**: a rule in `dependabot.yml` that bundles several updates into one pull request.
- **Private vulnerability reporting**: a way for researchers to report a problem privately through the Security tab.
