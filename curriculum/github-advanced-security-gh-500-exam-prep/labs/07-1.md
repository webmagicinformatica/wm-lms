# Lab: Rank open alerts and export them to a CSV

**Goal**

Your lab repository now has alerts from several features. You work through them as a security reviewer would: you pick the three alerts to fix first in the web UI, with a reason for each, then export every open code scanning and Dependabot alert to a CSV file with the GitHub REST API.

**Where and cost**

- **Environment:** the GitHub web UI plus a GitHub Codespace (a cloud development environment in your browser).
- **Time:** about 15 minutes.
- **Cost:** nothing, if you stay within free allowances.
  - Your lab repository is public, so its security features are free.
  - Codespaces on a personal account include a monthly free allowance of compute time and storage. Check the current amounts in the GitHub Codespaces billing documentation.
  - A running Codespace uses that allowance, so stop it when you finish.

**Before you start**

- You have finished the earlier labs. Your public lab repository (the vulnerable Node.js API and Python service) has these turned on:
  - the dependency graph and Dependabot alerts
  - secret scanning
  - CodeQL code scanning (default or advanced setup)
- The Security tab shows open code scanning and Dependabot alerts. If it shows none, wait for the latest CodeQL run to finish on the **Actions** tab.
- Know your GitHub username. In the commands below, replace `your-username` with it.

## Part 1: Pick the three alerts to fix first (web UI)

1. Open your lab repository on github.com and select the **Security** tab.
2. In the left sidebar, under **Vulnerability alerts**, select **Code scanning**.
3. The filter box shows `is:open branch:main` (your default branch name may differ). Add a severity filter so it reads:
   ```
   is:open branch:main severity:critical
   ```
   Press Enter. Change it to `severity:high` and look again.
   - The `severity:` filter uses the **security severity** (critical, high, medium, low).
   - Security severity is not the same as the rule severity of error, warning or note.
4. Open the highest-ranked alert, for example a SQL injection in the Node.js API.
   - Read the **Security severity** label.
   - Read the file path and the data-flow steps, if the alert has a **Show paths** link.
   - Ask yourself whether the code runs in production or only in tests.
5. In the left sidebar, select **Dependabot**. Set the filter to `is:open severity:critical`, then try `severity:high`.
6. Open the top Dependabot alert and check four things:
   - **Severity** and the **CVSS** score, in the advisory panel on the right.
   - The **EPSS** score, if the alert page shows one. EPSS estimates how likely the vulnerability is to be exploited.
   - Whether the package is a **direct** or **transitive** dependency.
   - Whether a **patched version** exists.
7. In the left sidebar, select **Secret scanning**.
   - If there are open alerts, check whether a validity result is shown. An **active** secret is always urgent.
   - If the list is empty, that is expected. You closed your test secret in the secret scanning labs.
8. Write down your three picks and the reason for each. A plain note is enough. For example:

   | Rank | Feature | Alert | Why first |
   |---|---|---|---|
   | 1 | Code scanning | SQL injection in the API | Critical security severity, reachable from a request |
   | 2 | Dependabot | Critical advisory in a direct npm dependency | Patched version available, high EPSS |
   | 3 | Dependabot | High advisory in a transitive package | Fixed by updating its parent package |

   Your alert names will differ. What matters is that each pick has a reason you could defend in an audit.

## Part 2: Export open alerts to a CSV (Codespace)

1. Go to your lab repository's **Code** tab.
2. Select **Code > Codespaces > Create codespace on main**.
3. Wait for the editor to load, then open a terminal: **Terminal > New Terminal**.
4. Sign the GitHub CLI (`gh`) in as yourself. The token a Codespace creates for you is limited to the repository, and it may not be allowed to read security alerts.
   ```bash
   unset GITHUB_TOKEN
   gh auth login --hostname github.com --git-protocol https --web --scopes "security_events"
   ```
   - If `gh` asks whether to authenticate Git with your GitHub credentials, answer **Yes**.
   - Copy the one-time code it prints, open `https://github.com/login/device`, paste the code and select **Authorize**. The terminal then says you are logged in.
   - `unset GITHUB_TOKEN` only affects this terminal. If you open a new terminal later, run it again.
5. Confirm the login and set a variable for the repository:
   ```bash
   gh auth status
   REPO="$GITHUB_REPOSITORY"
   echo "$REPO"
   ```
   - `gh auth status` should show your account and a token scope list that includes `security_events`.
   - `echo` should print `your-username/<repository-name>`. If it prints nothing, set the variable by hand, for example `REPO="your-username/octo-app"`.
6. Count the open code scanning alerts by security severity:
   ```bash
   gh api --paginate "repos/$REPO/code-scanning/alerts?state=open&per_page=100" \
     --jq '.[] | .rule.security_severity_level // "none"' | sort | uniq -c
   ```
   You should see one line per severity with a count, for example a few `high` and one `critical`. `none` means a quality rule with no security severity.
7. Build the CSV from both features. `gh api --jq` applies a jq filter to each page of results:
   ```bash
   {
     echo "feature,number,severity,rule_or_package,location,url"
     gh api --paginate "repos/$REPO/code-scanning/alerts?state=open&per_page=100" \
       --jq '.[] | ["code-scanning", .number, (.rule.security_severity_level // .rule.severity), .rule.id, .most_recent_instance.location.path, .html_url] | @csv'
     gh api --paginate "repos/$REPO/dependabot/alerts?state=open&per_page=100" \
       --jq '.[] | ["dependabot", .number, .security_advisory.severity, .dependency.package.name, .dependency.manifest_path, .html_url] | @csv'
   } > ~/open-alerts.csv
   ```
   The file is saved in your home folder, outside the repository, so you cannot commit it by mistake. The command prints nothing when it succeeds.
8. Check the result:
   ```bash
   wc -l ~/open-alerts.csv
   code ~/open-alerts.csv
   ```
   - The line count should be the number of open alerts plus one for the header.
   - Each row starts with `"code-scanning"` or `"dependabot"`, followed by the alert number, severity, rule or package name, file path and alert link.
   - Find your three picks from Part 1 in the file.

**Check your work**

You are done when you have a note of three ranked alerts with a reason for each, and `~/open-alerts.csv` in your Codespace has a header row and one row per open code scanning and Dependabot alert, with numbers, severities and links.

**Clean up**

Keep the Codespace and your `gh` login in it: the next lab uses them to dismiss an alert through the API. Stop the Codespace to save your allowance: open `https://github.com/codespaces`, select **...** next to it, then **Stop codespace**. A stopped Codespace keeps `~/open-alerts.csv` and the login.
