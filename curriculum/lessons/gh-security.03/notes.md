# Code scanning with CodeQL, security policies and the Security tab

Imagine someone finds a way to read other users' data through your project. If the only place they can report it is a public issue, everyone sees the problem before you can fix it, including people who want to abuse it. Ideally, you would also have caught the bug before it was merged.

GitHub gives every repository a **Security** tab that covers both sides:

- tools that find problems in your code
- a private channel for people to tell you about problems

## The Security tab at a glance

The Security tab sits in the row of tabs near the top of a repository. It brings several features together:

| Area | What you find there |
|---|---|
| Overview | Which security features are on, with links to set up the rest |
| Security policy | The repository's `SECURITY.md` file |
| Advisories | Draft and published repository security advisories |
| Dependabot alerts | Vulnerable dependencies |
| Code scanning | Problems found in your own code |
| Secret scanning | Credentials that were committed to the repository |

On a public repository, the security policy and published advisories are visible to everyone. The alert lists are shown only to people with suitable permissions on the repository. Check the documentation for exactly who can see each alert type.

## Code scanning with CodeQL

**Code scanning** analyses your source code to find security vulnerabilities and coding errors. On GitHub, the engine behind it is **CodeQL**. CodeQL builds a database from your code, then runs queries against that database. The queries look for patterns such as untrusted input from a web request reaching a database query.

You can set it up in two ways:

- **Default setup**: you write no configuration. GitHub detects the languages in the repository, chooses a query suite and runs the analysis for you with GitHub Actions. GitHub Actions must be enabled for the repository.
- **Advanced setup**: GitHub adds a CodeQL workflow file to your repository. You edit and maintain it yourself when you need more control.

With default setup, scans run:

- on pushes to the default branch and to protected branches
- on pull requests to those branches
- on a weekly schedule

### Alerts

Each finding becomes an **alert**. An alert shows the rule that matched, a severity, the file and line, and often the path the data took through your code. You have two ways to deal with it:

- **Fix the code.** When the next scan no longer finds the problem, the alert closes.
- **Dismiss it with a reason**: false positive, used in tests, or won't fix.

### Alerts on pull requests

CodeQL runs as a check on pull requests. New problems appear as annotations on the changed lines in the **Files changed** view, before anything is merged. Branch rulesets can also require code scanning results before a pull request can merge.

## SECURITY.md and private vulnerability reporting

A `SECURITY.md` file is your repository's **security policy**. It tells people which versions still get security fixes and how to report a vulnerability. You can place it in one of three places:

- the root of the repository
- the `docs` folder
- the `.github` folder

An organization can also provide a default `SECURITY.md` through its `.github` repository, like other community health files.

**Private vulnerability reporting** gives reporters a safe channel. A repository admin enables it in the repository settings. The Security tab then offers visitors a **Report a vulnerability** option. A report creates a draft advisory that only the reporter and the maintainers can see. Nothing becomes public until you decide.

## Repository security advisories

A **repository security advisory** is how maintainers handle and announce a vulnerability in their own project. Admins can create one themselves, or it can start from a private report. The process has four steps:

1. **Draft** the advisory privately.
2. **Fix** the problem together in a temporary private fork, so the patch is not visible before it is ready.
3. **Request a CVE identifier**. A CVE ID is a standard public ID for a vulnerability.
4. **Publish**. The advisory appears on your Security tab and in the GitHub Advisory Database. This can lead to Dependabot alerts for projects that depend on yours.

## What is free and what needs a paid product

| Feature | Public repositories | Private repositories |
|---|---|---|
| Dependabot alerts and security updates | Free | Free |
| Code scanning with CodeQL | Free | Needs GitHub Code Security |
| Secret scanning and push protection | Free | Needs GitHub Secret Protection |

GitHub Code Security and GitHub Secret Protection are paid products for organizations. They replaced the single GitHub Advanced Security bundle. Plans and prices change, so check the current pricing page and the GitHub documentation.

For organizations, the **security overview** gives one view of alerts and feature coverage across all of the organization's repositories.

## Worked example

A teammate opens a pull request with this Python route:

```python
import sqlite3
from flask import Flask, request

app = Flask(__name__)

@app.route("/user")
def user():
    name = request.args.get("name")
    conn = sqlite3.connect("app.db")
    rows = conn.execute("SELECT * FROM users WHERE name = '" + name + "'").fetchall()
    return str(rows)
```

The route joins text from the web request straight into an SQL query. Here is what happens next:

1. The CodeQL check runs on the pull request.
2. The problem appears as an annotation on that line in **Files changed**.
3. The author switches to a parameterised query: `conn.execute("SELECT * FROM users WHERE name = ?", (name,))`.
4. The next scan no longer finds the problem, so the alert closes, and the pull request merges.

The repository also has a short policy:

```markdown
# Security policy

## Supported versions
Only the latest release receives security fixes.

## Reporting a vulnerability
Please do not open a public issue.
Use "Report a vulnerability" on the Security tab.
```

## Try it

Everything here uses a public repository, so it is free.

1. On github.com, select **+ > New repository**. Enter Name: `codeql-demo`, Visibility: **Public**, and tick **Add a README**. Select **Create repository**.
2. Select **Add file > Create new file**. Name the file `app.py`, paste the Python route above, and select **Commit changes** to `main`.
3. Open **Settings**. In the **Security** section of the sidebar, open the code security page. Its label has changed over time, so check the docs if you cannot find it. Under **Code scanning**, find **CodeQL analysis** and select **Set up > Default**. Review the detected languages, then select **Enable CodeQL**.
4. Open the **Actions** tab and wait for the CodeQL run to finish. Then open **Security > Code scanning**. You will usually see an SQL injection alert for `app.py`. Open it and read the rule, the severity and the data path. If no alert appears, the finished run still shows that setup works.
5. Create `SECURITY.md` in the root with the policy above and commit it.
6. In the same settings page, enable **Private vulnerability reporting**.
7. Open the **Security** tab and confirm that the security policy is listed.
8. Clean up: **Settings > General > Danger Zone > Delete this repository**, then type the repository name to confirm.

## Exam tips

- Default setup needs no workflow file. Advanced setup adds a CodeQL workflow that you maintain.
- `SECURITY.md` is the security policy. Private vulnerability reporting is the private channel, and an admin must enable it.
- A repository security advisory is drafted privately, can get a CVE ID, and is published to the GitHub Advisory Database.
- Code scanning and secret scanning are free on public repositories. Private repositories need GitHub Code Security or GitHub Secret Protection. Dependabot alerts are free everywhere.
- The security overview is the organization-level view across repositories.

## Key terms

- **Code scanning**: automated analysis of source code for vulnerabilities and errors.
- **CodeQL**: GitHub's analysis engine. It builds a database from your code and runs queries against it.
- **Default setup / advanced setup**: automatic CodeQL configuration versus an editable workflow file.
- **SECURITY.md**: the repository's security policy file.
- **Private vulnerability reporting**: lets people report a vulnerability privately to maintainers.
- **Repository security advisory**: a private draft, later published, describing a vulnerability in your project.
- **CVE ID**: a standard public identifier for a vulnerability.
- **GitHub Code Security / GitHub Secret Protection**: paid security products for private repositories.
- **Security overview**: an organization-wide view of alerts and feature coverage.
