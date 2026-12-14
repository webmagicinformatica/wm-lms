# CodeQL in depth: default vs advanced setup, query suites and triaging alerts

A code scanning run has just finished and you have twelve new alerts. One looks like a real SQL injection. One is in a test file. A teammate asks whether you are even running the right queries. To answer them well, you need to know three things: how CodeQL is set up, which queries it runs, and how to handle each alert in the same way every time.

## What CodeQL does

CodeQL builds a database from your code. It then runs queries against that database. Each match becomes an alert under **Security > Code scanning**. Two choices shape what you see:

- **How it runs:** default or advanced setup, and for compiled languages, the build mode.
- **What it looks for:** the query suite.

After that comes triage: deciding what to do with each alert.

## Default setup vs advanced setup

| | Default setup | Advanced setup |
|---|---|---|
| Where the config lives | Repository settings, no file | A workflow file in `.github/workflows/` |
| Languages | Detected for you | You list them |
| Query suite | Default or Extended | Any suite, plus extra query packs |
| Triggers | Pushes and pull requests to the default branch and protected branches, plus a weekly schedule | Any events you write |
| Build | Chosen for you | You choose the build mode and can add build steps |
| Good for | Most repositories, a quick start | Custom builds, extra queries, special triggers |

To turn on default setup, open **Settings > Code security** (on some accounts this page is labelled **Advanced Security**), find **Code scanning > CodeQL analysis**, and choose **Set up > Default**. To move to advanced setup, open the menu next to CodeQL analysis on the same page and choose **Switch to advanced**. GitHub opens a starter `codeql.yml` workflow for you to edit and commit. Only one setup can be active for a repository at a time.

A sensible rule: start with default setup. Switch to advanced when you need a custom build, extra queries or special triggers. Because advanced setup is a file, you review changes to it like any other code.

## Build modes for compiled languages

Interpreted languages such as JavaScript and Python are simple: CodeQL reads the source directly. Compiled languages need more care, so advanced setup has a `build-mode` input:

- `none`: CodeQL creates the database from source without building. It is available for some compiled languages, such as Java and C#.
- `autobuild`: CodeQL tries to detect your build system and run the build.
- `manual`: you add your own build commands between the `init` and `analyze` steps.

```yaml
      - uses: github/codeql-action/init@v4
        with:
          languages: java-kotlin
          build-mode: manual
      - run: ./mvnw -B -DskipTests package
      - uses: github/codeql-action/analyze@v4
```

If the build fails or the results look thin, move to `manual`. Which modes each language supports changes over time, so check the current CodeQL documentation.

## Query suites

CodeQL groups its queries into suites:

- `default`: high-precision security queries, so you see few false positives.
- `security-extended`: the default queries plus more security queries, some with lower precision or severity. You find more, with a little more noise.
- `security-and-quality`: everything in `security-extended` plus queries about maintainability and reliability.

In default setup you choose **Default** or **Extended** in the configuration. In a workflow you set the `queries` input on the `init` step.

## Worked example: an advanced setup workflow

```yaml
name: CodeQL

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  schedule:
    - cron: '30 2 * * 1'

permissions:
  contents: read

jobs:
  analyze:
    runs-on: ubuntu-latest
    permissions:
      actions: read
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
      - uses: github/codeql-action/init@v4
        with:
          languages: javascript-typescript
          build-mode: none
          queries: security-extended
      - uses: github/codeql-action/analyze@v4
        with:
          category: /language:javascript-typescript
```

- The workflow runs on pushes and pull requests to `main` and once a week on a schedule.
- `security-events: write` lets the job upload results to the Security tab. `actions: read` is needed on private repositories.
- `init` sets the language, the build mode and the query suite. `analyze` runs the queries and uploads the alerts.
- Check the documentation for the current major version of `github/codeql-action`. The starter workflow GitHub generates uses it.

## Reading a data-flow path

Take this Express handler:

```js
app.get('/orders', async (req, res) => {
  const sql = "SELECT * FROM orders WHERE customer = '" + req.query.customer + "'";
  const result = await pool.query(sql);
  res.json(result.rows);
});
```

CodeQL raises an alert titled **Database query built from user-controlled sources**. On the alert page, click **Show paths**:

1. **Source:** where untrusted data enters, here `req.query.customer` from the query string.
2. **Steps:** the value is joined into an SQL string with plain concatenation.
3. **Sink:** the call that sends that string to the database, `pool.query(sql)`.

Each step in the path links to a line of code, so you can check the reasoning before you decide anything. The fix is to send the value as a bound parameter, so the database treats it as data, not code:

```js
const result = await pool.query(
  'SELECT * FROM orders WHERE customer = $1',
  [req.query.customer]
);
```

## Triaging alerts

- **Fix it.** After the next analysis, the alert closes as fixed.
- **Dismiss it with a reason.** Choose **False positive**, **Used in tests** or **Won't fix**, and add a short comment. That record helps the next person who reads the alert. A dismissed alert stays closed on later runs, and you can reopen it.
- **Pull requests.** New alerts appear as annotations on the changed lines. The CodeQL check fails when an alert is above a severity threshold, and a ruleset can require code scanning results before merge.

Agree as a team when each dismissal reason is allowed, so two people triage the same alert the same way.

## Copilot Autofix

For many alerts, Copilot Autofix suggests a code change with an explanation, in the pull request or from the alert page. Treat it like any other pull request: check that it fixes the cause, not only the symptom, run the tests, and let CodeQL scan again. Availability depends on your plan and repository visibility, so check the current documentation.

## Try it

1. Create a public repository named `codeql-practice` with a README at github.com/new.
2. Choose **Add file > Create new file**, name it `app.js`, paste the code below and commit to `main`.

```js
const express = require('express');
const { Pool } = require('pg');
const app = express();
const pool = new Pool();

app.get('/orders', async (req, res) => {
  const sql = "SELECT * FROM orders WHERE customer = '" + req.query.customer + "'";
  const result = await pool.query(sql);
  res.json(result.rows);
});

app.listen(3000);
```

3. Open **Settings > Code security** (or **Advanced Security**), then **Code scanning > CodeQL analysis > Set up > Default**, and click **Enable CodeQL**.
4. Open the **Actions** tab and wait for the CodeQL run to finish.
5. Open **Security > Code scanning**, open the SQL injection alert and click **Show paths**. Name the source and the sink.
6. Edit `app.js` to use the bound parameter shown above and commit. After the next analysis, the alert shows as fixed.
7. Clean up: open **Settings > General**, scroll to **Danger Zone** and choose **Delete this repository**.

## Common mistakes

- Switching to `security-extended` and then dismissing every new alert without reading its path.
- Dismissing an alert with no comment, so nobody knows why it was closed.
- Using `autobuild` on a project it cannot build, then trusting the thin results.
- Merging a Copilot Autofix suggestion without running tests or a fresh scan.

## Key terms

- **Default setup:** CodeQL configured from repository settings, with no workflow file.
- **Advanced setup:** CodeQL run from a workflow file you own.
- **Build mode:** how CodeQL reads a compiled language: `none`, `autobuild` or `manual`.
- **Query suite:** a named set of CodeQL queries.
- **Source / sink:** where untrusted data enters, and where it is used in a dangerous way.
- **Copilot Autofix:** an AI-suggested fix for a code scanning alert.
