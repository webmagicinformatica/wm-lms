# Lab: Add a custom Semgrep rule that reports to code scanning

**Goal**

You write a custom Semgrep rule that flags SQL built by joining strings, and a workflow that uploads its results as SARIF so they appear in the same Security tab as CodeQL. You also add a small helper that the rule flags even though it is safe, which you triage in the next lab.

**Where and cost**

- Environment: the GitHub web UI. One optional step uses a Codespace.
- Time: about 12 minutes, plus a few minutes of waiting for analyses to finish.
- Cost: free. Code scanning is free on public repositories, and GitHub-hosted runner minutes are free for public repositories. The optional Codespace step uses your free monthly Codespaces hours.

**Before you start**

Continue in your fork `<you>/<repo>` from **Lab: Switch CodeQL to advanced setup with security-extended**. Your fork may already contain some of the files below. If it does, compare them with the versions on this page and use these versions.

## Add the Semgrep rule, the workflow and the sample code

You'll add three files to `main`. For each one, open the **Code** tab, select **Add file > Create new file**, type the path into the name field (typing `/` creates folders), paste the content, then select **Commit changes...** > **Commit directly to the `main` branch** > **Commit changes**.

**File 1: the custom rule.** Name: `.semgrep/no-string-built-sql.yml`

```yaml
rules:
  - id: no-string-built-sql
    languages: [javascript, typescript]
    severity: ERROR
    message: >-
      This SQL query is built by joining strings. If any part comes from a
      user, it can be injected. Use a numbered placeholder in the query text
      and pass the value in the parameters array.
    metadata:
      category: security
      cwe: "CWE-89"
    patterns:
      - pattern-either:
          - pattern: '$DB.query($A + $B, ...)'
          - pattern: '$DB.query(`...${...}...`, ...)'
      - pattern-not: '$DB.query("..." + "...", ...)'
```

How the rule works:

- `$DB`, `$A` and `$B` are metavariables. Each one matches any expression.
- The `pattern-either` block catches a `.query(...)` call whose first argument is built with `+` or with a template literal.
- The `pattern-not` line skips concatenation of two fixed strings, which cannot carry user input.

**File 2: the workflow.** Name: `.github/workflows/semgrep.yml`

```yaml
name: Semgrep

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  workflow_dispatch:

permissions: {}

jobs:
  semgrep:
    name: Semgrep custom rules
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - name: Check out code
        uses: actions/checkout@v5
        with:
          fetch-depth: 0
          persist-credentials: false

      - name: Install Semgrep
        run: pipx install semgrep

      - name: Scan with the custom rules
        run: |
          semgrep scan --config .semgrep/ --metrics=off \
            --sarif --output "$RUNNER_TEMP/semgrep.sarif"

      - name: Upload results to code scanning
        uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: ${{ runner.temp }}/semgrep.sarif
          category: semgrep-custom-rules

      - name: Fail on findings that are new in this pull request
        if: github.event_name == 'pull_request'
        env:
          BASE_SHA: ${{ github.event.pull_request.base.sha }}
        run: |
          semgrep scan --config .semgrep/ --metrics=off \
            --baseline-commit "$BASE_SHA" --error
```

What each part does:

- The full scan always uploads every finding as SARIF, so the Security tab shows the complete picture. Writing the file to `$RUNNER_TEMP` keeps the Git working tree clean, which the baseline scan needs.
- `security-events: write` is the permission that lets the job upload SARIF.
- `category: semgrep-custom-rules` keeps these results separate from CodeQL's, so one tool's upload never replaces the other's alerts.
- The last step runs only on pull requests. `--baseline-commit` reports only findings that are new compared with the base commit, and `--error` makes Semgrep exit with an error when it finds any. Existing findings on `main` therefore don't block every pull request, but new ones do.
- The base SHA reaches the script through `env:` and is quoted. It is never written directly into the `run:` line, which is the same defence against script injection you used when hardening workflows.
- To make builds reproducible, pin Semgrep to a version, for example `pipx install "semgrep==<version>"`, using the current release from Semgrep's release notes. Also pin the actions by SHA.

**File 3: the sample code.** Name: `src/order-sort.js`

```javascript
const SORT_COLUMNS = {
  newest: "created_at",
  total: "total_amount",
};

async function listOrders(db, sortKey) {
  const column = SORT_COLUMNS[sortKey] || SORT_COLUMNS.newest;
  const result = await db.query("SELECT id, total_amount FROM orders ORDER BY " + column);
  return result.rows;
}

module.exports = { listOrders };
```

This helper is safe. The column name can only be one of two fixed values from the allow list. Semgrep's rule matches the code's shape, not where the data comes from, so it flags this line anyway. You'll triage that alert in the next lab.

After the third commit:

1. Open **Actions** and wait for the **Semgrep** run on `main` to go green.
2. Go to **Security > Code scanning**. Open the **Tool** filter menu and select the Semgrep entry. You'll see an alert for `no-string-built-sql` in `src/order-sort.js`. You may also see one on the existing SQL injection that CodeQL found, if that code joins strings into its query. Leave that one open, because it is real.

**Optional: test the rule in a Codespace**

On the fork's main page, select **Code > Codespaces > Create codespace on main**, then run:

```bash
pipx install semgrep || python3 -m pip install semgrep
semgrep scan --config .semgrep/ --metrics=off src/
```

The output lists the finding in `src/order-sort.js` with the rule message. Stop the Codespace afterwards from **Code > Codespaces > … > Stop codespace**.

**Check your work**

You are done when all of these are true:

- `.semgrep/no-string-built-sql.yml`, `.github/workflows/semgrep.yml` and `src/order-sort.js` are on `main`.
- The **Semgrep** run on `main` is green.
- **Security > Code scanning**, filtered to the Semgrep tool, shows a `no-string-built-sql` alert in `src/order-sort.js`.

**Clean up**

Nothing to clean up. Keep everything you added: the next lab builds on it. If you started the optional Codespace, make sure it is stopped.
