# Security advisories, private vulnerability reporting and the GitHub Advisory Database

Imagine someone finds a security hole in an open source library you maintain. If they open a public issue, anyone can read the details before you have a fix. Attackers get a head start, and everyone who uses your library is exposed.

GitHub gives you three connected tools for this situation:

- **Private vulnerability reporting**: a private channel for the first report.
- **Repository security advisories**: a private place to discuss and fix the problem, then announce it.
- **The GitHub Advisory Database**: the public list of known vulnerabilities that Dependabot uses to warn other projects.

Together they take a vulnerability from a quiet report to a published warning that reaches every project that depends on your code.

## The GitHub Advisory Database

The GitHub Advisory Database, at `github.com/advisories`, is a public list of known vulnerabilities and malware in open source packages. Its data comes from public sources such as the National Vulnerability Database (NVD), from ecosystem security feeds, and from repository security advisories published on GitHub.

It holds three types of advisory:

| Type | What it is | Drives Dependabot alerts? |
|---|---|---|
| GitHub-reviewed | Checked by GitHub and mapped to a package and its affected versions in a supported ecosystem, such as npm or Python's pip | Yes |
| Unreviewed | Imported automatically from the NVD; not checked by GitHub | No |
| Malware | Describes packages that are malicious on purpose, rather than code with an accidental bug | Check the current documentation |

The mapping to a package and its versions is what makes a GitHub-reviewed advisory useful. Without it, GitHub cannot tell which repositories are affected.

## GHSA and CVE identifiers

Every advisory in the database gets a **GHSA identifier**. It starts with `GHSA`, followed by three groups of four characters, in the form `GHSA-xxxx-xxxx-xxxx`.

Many advisories also have a **CVE identifier**. CVE is short for Common Vulnerabilities and Exposures. A CVE has the form `CVE-<year>-<number>`. CVEs are shared across the whole industry, so scanners, vendors and security teams can talk about the same flaw. One advisory can carry both identifiers.

GitHub is a **CVE Numbering Authority (CNA)**. That means it can assign a CVE to an advisory you publish on GitHub, so you don't need to go to another organization for one.

## Repository security advisories

A repository security advisory lets you discuss, fix and publish a vulnerability in your own project. People with admin permissions on the repository and security managers can create one, from **Security > Advisories > New draft security advisory**.

The usual life of an advisory:

1. **Draft.** You describe the problem: the ecosystem, the package name, the affected versions, the patched versions, the severity and a description. Only admins, security managers, the collaborators you add, and the reporter if there is one, can see it.
2. **Collaborate in a temporary private fork.** From the draft you can create a temporary private fork. You and your collaborators push the fix there, out of public view.
3. **Request a CVE (optional).** From the advisory you can request a CVE. GitHub reviews the request before it assigns one.
4. **Merge and publish.** You merge the fix, then publish the advisory. It appears on your repository's Security tab for everyone, and you can credit the people who helped.

## Private vulnerability reporting vs a public issue

Without a private channel, a researcher may open a public issue, and the details are visible to anyone before a fix exists.

**Private vulnerability reporting** fixes that. When you turn it on for a public repository, a **Report a vulnerability** button appears on the repository's Security tab. The report becomes a draft advisory that only the reporter and the maintainers can see. You then work on it like any other draft and can credit the reporter when you publish.

You can turn it on for one repository in **Settings > Code security**, or for all public repositories in an organization from the organization's settings.

| Public issue | Private vulnerability report |
|---|---|
| Visible to everyone | Visible to maintainers and the reporter |
| Details are out before a fix | The fix is built in private |
| Separate from advisories | Becomes a draft advisory |

A `SECURITY.md` file tells people how you want vulnerabilities reported. Private vulnerability reporting is the channel itself.

## From published advisory to Dependabot alert

Publishing is where the advisory starts to protect other people:

1. If the affected package is in a supported ecosystem, GitHub reviews your published advisory and adds it to the Advisory Database as a GitHub-reviewed advisory.
2. GitHub compares the advisory with the dependency graph of every repository that has Dependabot alerts turned on.
3. Repositories that use an affected version get a **Dependabot alert** with your description, the severity and the patched version.

Nothing goes out while the advisory is still a draft.

## Worked example

You maintain an npm package called `octo-parser`. A researcher uses **Report a vulnerability** to tell you that versions older than 2.4 can be crashed by a crafted input.

- The report arrives as a draft advisory. You add a colleague as a collaborator.
- You create a temporary private fork, fix the bug there, and prepare release 2.4.
- You request a CVE from the advisory.
- You merge the fix, release 2.4, and publish the advisory with affected versions `< 2.4.0` and patched version `2.4.0`.
- GitHub reviews it and adds it to the Advisory Database with a GHSA identifier.
- A project that depends on `octo-parser` version 2.1 gets a Dependabot alert that points to 2.4.

You can also query the reviewed part of the database from the command line with the GitHub CLI:

```bash
gh api "/advisories?type=reviewed&ecosystem=npm&per_page=3" --jq '.[] | [.ghsa_id, .cve_id, .severity] | @tsv'
```

It prints three lines, each with a GHSA identifier, a CVE identifier (or empty) and a severity.

## Try it

1. Create a public repository you own, for example `advisory-practice`, with a README.
2. Go to **Settings > Code security**, find **Private vulnerability reporting** and select **Enable**.
3. Open the **Security** tab. You now see **Report a vulnerability**, the button a researcher would use.
4. Go to **Security > Advisories > New draft security advisory**. Enter Title: `Practice advisory, not a real vulnerability`, Ecosystem: `npm`, Package name: `octo-parser-example`, Affected versions: `< 2.4.0`, Patched versions: `2.4.0`, a low severity and a short description. Create the draft. Do not publish it or request a CVE.
5. On the draft, find the collaborators section and the option to start a temporary private fork. You don't need to create the fork.
6. Open `github.com/advisories` and filter by type to compare reviewed, unreviewed and malware advisories.
7. Clean up: close the draft advisory from its page, and either turn private vulnerability reporting off or delete the practice repository.

## Exam tips

- Only GitHub-reviewed advisories drive Dependabot alerts. Unreviewed advisories, imported from the NVD, do not.
- When a question asks how a researcher can report a flaw without disclosing it publicly, the answer is private vulnerability reporting, not a public issue.
- The temporary private fork is where you fix a vulnerability in private before you publish the advisory.
- GitHub is a CVE Numbering Authority: you request a CVE from the repository security advisory.
- Dependabot alerts in dependent repositories follow publication and review, never a draft.

## Key terms

- **GitHub Advisory Database**: the public list of known vulnerabilities and malware in open source packages.
- **GHSA identifier**: GitHub's own advisory ID, `GHSA-xxxx-xxxx-xxxx`.
- **CVE**: Common Vulnerabilities and Exposures, the industry-wide vulnerability ID.
- **CNA**: CVE Numbering Authority, an organization allowed to assign CVEs.
- **Repository security advisory**: a draft-then-publish record of a vulnerability in your own repository.
- **Temporary private fork**: a private copy of the repository, created from an advisory, for building the fix.
- **Private vulnerability reporting**: a private channel for researchers to report a vulnerability to maintainers.
