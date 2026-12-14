# Code scanning in pull requests: checks, severity, merge protection and Copilot Autofix

## What it is and why it matters

A teammate opens a pull request, and a warning appears next to one changed line. It says a database query is built from user input. Is it serious? Should the pull request merge? Who decides, and how is that decision recorded?

Code scanning finds problems in your code. The pull request is where those findings are cheapest to fix, because the code has not reached your default branch yet. To use them well, you need to read the results, judge how serious they are, block merges when it matters, and handle suggested fixes and dismissals with care.

## How results appear on a pull request

When code scanning runs on a pull request, results come back in two places:

- **Annotations.** An annotation is a note attached to the exact line in the **Files changed** tab. Annotations appear on lines that the pull request changed, so the reviewer sees the problem where it was written.
- **The check.** A check called **Code scanning results** is listed with the other checks. It summarises the new alerts that the pull request would add.

From either place you can open the alert itself. The alert page shows the rule that fired, an explanation and, for many queries, the path that the data took through the code.

One detail surprises many teams: a failing check is information only. On its own, it stops nothing. A merge is blocked only when a rule requires code scanning results.

## Severity and security severity

Every code scanning alert has a **severity**. Alerts from security queries also have a **security severity**.

| | Severity | Security severity |
|---|---|---|
| Which alerts | Every alert | Security alerts only |
| Levels | Error, warning, note | Critical, high, medium, low |
| Where it comes from | The query's rule | A score in the query, on the same scale as CVSS |
| Merge protection | The **Alerts** threshold | The **Security alerts** threshold |

When an alert has a security severity, GitHub shows that label in preference to the plain severity.

## Alerts on a branch and "fixed in branch"

Code scanning tracks alerts per branch. The Security tab shows alerts for the default branch unless you filter for another branch.

- An alert that a pull request introduces belongs to that pull request. If you fix it before merging, it never reaches the default branch.
- If an alert is already open on the default branch and you fix it in a feature branch, the alert page shows it as fixed in that branch. It stays open on the default branch until the fix is merged and the next scan there confirms the problem is gone.

## Blocking merges with a ruleset

To turn results into a gate, you use a branch ruleset:

1. In the repository, open **Settings > Rules > Rulesets** and create a new branch ruleset that targets your default branch.
2. Turn on the rule **Require code scanning results**.
3. Choose the tool it applies to, such as CodeQL.
4. Set the two thresholds. **Security alerts** uses the security severity scale (for example, High or higher). **Alerts** uses the plain severity scale (for example, Errors).

A pull request then cannot merge until the tool has reported results for it, and every alert at or above a threshold is fixed or dismissed. Check the current documentation for the full list of threshold options and default values.

## Copilot Autofix

Copilot Autofix uses a large language model to suggest a fix for a CodeQL alert and explain the change. You can commit the suggestion, edit it first, or ignore it. Which languages and queries it supports, and which plans include it, change over time, so check the current documentation.

Treat a suggestion like one from a colleague. It can miss a case, change behaviour, or patch one place and leave the cause elsewhere. Read it, and run your tests before you merge.

## Dismissing an alert from the pull request

Sometimes the right answer is not a code change. From the annotation, someone with write access can dismiss the alert and choose a reason:

- **False positive**: the code is not actually vulnerable.
- **Used in tests**: the code only runs in tests.
- **Won't fix**: the risk is understood and accepted.

Add a comment that says why. The reason and comment stay on the alert's timeline, where reviewers and auditors can read them later. A dismissed alert no longer blocks the merge.

## Worked example

A pull request adds an endpoint that builds a SQL statement by joining text with a value from the request:

```javascript
app.get("/users", (req, res) => {
  const sql = "SELECT * FROM users WHERE id = " + req.query.id;
  db.query(sql, (err, rows) => res.json(rows));
});
```

CodeQL flags the line as SQL injection with a high security severity. The annotation appears on the line, the check fails, and the ruleset blocks the merge. Copilot Autofix can propose a parameterized query, where the value travels separately from the SQL text:

```javascript
app.get("/users", (req, res) => {
  db.query("SELECT * FROM users WHERE id = ?", [req.query.id],
    (err, rows) => res.json(rows));
});
```

After you review and commit the fix, the next scan finds no alert, the check passes and the merge is allowed.

## Try it

You need a public repository you own, with some JavaScript code and CodeQL default setup turned on (**Settings > Code security**, then **Set up > Default** under CodeQL analysis).

1. Open **Settings > Rules > Rulesets > New ruleset > New branch ruleset**. Ruleset name: `code-scanning-gate`. Enforcement status: **Active**. Under **Target branches**, choose **Add target > Include default branch**.
2. Tick **Require code scanning results**, add the tool **CodeQL**, set **Security alerts** to **High or higher** and **Alerts** to **Errors**, then select **Create**.
3. Create a branch `try-sqli` and add a file `src/users.js` with this content:

```javascript
const express = require("express");
const mysql = require("mysql");

const app = express();
const db = mysql.createConnection({ host: "localhost", user: "app", database: "shop" });

app.get("/users", (req, res) => {
  const sql = "SELECT * FROM users WHERE id = " + req.query.id;
  db.query(sql, (err, rows) => res.json(rows));
});

app.listen(3000);
```

4. Open a pull request into the default branch and wait for the CodeQL analysis. Find the annotation in **Files changed**, then the **Code scanning results** check, then the blocked merge box.
5. If an Autofix suggestion appears, read it before you commit it. Otherwise fix the query by hand as in the worked example and watch the check pass.
6. Clean up: close the pull request, delete the `try-sqli` branch, and delete the `code-scanning-gate` ruleset from **Settings > Rules > Rulesets**.

## Exam tips

- A failing **Code scanning results** check does not block a merge by itself. The **Require code scanning results** rule in a ruleset does.
- Know both scales: severity (error, warning, note) for every alert, security severity (critical, high, medium, low) for security alerts. Each has its own threshold.
- Alerts are tracked per branch. An alert on the default branch closes only after the fix is merged and the default branch is scanned again.
- Dismissal reasons are false positive, used in tests and won't fix. Add a comment so the decision can be audited.
- Copilot Autofix proposes a change; a person still reviews and tests it.

## Key terms

- **Annotation**: a note on a changed line in the pull request's Files changed tab.
- **Code scanning results check**: the check that summarises new alerts from a pull request.
- **Severity**: error, warning or note, on every alert.
- **Security severity**: critical, high, medium or low, on security alerts.
- **Ruleset**: a set of rules that protects branches, such as Require code scanning results.
- **Copilot Autofix**: an AI-generated fix suggestion for a code scanning alert.
- **Dismissal reason**: false positive, used in tests or won't fix, recorded on the alert.
