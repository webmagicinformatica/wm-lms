# Custom rules with Semgrep

Your team has a database helper called `db.rawQuery()`. Someone wrote it years ago to run SQL text exactly as it is given. With a fixed string it is fine. When a developer builds that SQL from request values, it becomes an SQL injection waiting to happen. A general scanner such as CodeQL does not know this helper is special, so it may never flag it. You know it is risky. A custom Semgrep rule lets you write that knowledge down once and check every pull request for it.

## What Semgrep is

Semgrep is a static analysis tool: it reads source code without running it. Semgrep parses the code instead of searching plain text, so its rules look like the code they match. A call split over two lines with extra spaces is still the same call.

**Semgrep Community Edition (CE)** is the free, open source engine. It runs on your machine and in CI, using rules you keep in your own repository. Semgrep also offers commercial products with deeper analysis, such as cross-file data flow, and a hosted platform. Check the current Semgrep documentation for what each edition includes.

Semgrep and CodeQL work well side by side. CodeQL covers well-known vulnerability classes in depth. Semgrep makes it quick to ban a pattern that only exists in your codebase.

## How a rule is built

A rule lives in a YAML file under a top-level `rules:` list. Each rule has these fields:

| Field | What it holds |
|---|---|
| `id` | A short, unique name, used in output and in tests |
| `languages` | The languages the rule applies to, for example `[javascript, typescript]` |
| `severity` | How serious a match is, for example `ERROR` or `WARNING` |
| `message` | What the developer sees: what is wrong and what to do instead |
| `pattern` or `patterns` | The code to match, alone or as a set of conditions |

## Pattern syntax: metavariables and the ellipsis

Patterns use two building blocks.

- **Metavariable**: a name in capitals that starts with `$`, such as `$DB` or `$SQL`. It matches any expression and remembers it. If the same metavariable appears twice in a pattern, both places must match the same code.
- **Ellipsis** `...`: inside a call it matches any number of arguments, including none. Inside braces, `{ ... }`, it matches any statements.
- **String ellipsis** `"..."`: matches any string literal.

So `$DB.rawQuery($SQL, ...)` matches a call to `rawQuery` on any object, with a first argument and any number of further arguments.

## Cutting false positives with pattern-not and pattern-inside

A **false positive** is a finding on code that is actually safe. When a rule produces too many, developers stop reading the results. Under `patterns:` you combine conditions, and every condition must hold.

- `pattern-not` removes matches you know are safe.
- `pattern-inside` keeps a match only when it sits inside some surrounding code.
- `pattern-not-inside` skips matches inside a given block.
- `pattern-either` matches when any one of several patterns matches.

For example, this keeps only calls made inside an Express-style route handler:

```yaml
    patterns:
      - pattern-inside: |
          $APP.$VERB($PATH, ($REQ, $RES) => { ... })
      - pattern: $DB.rawQuery(...)
```

## Worked example: banning a homegrown unsafe helper

Save this as `.semgrep/no-dynamic-rawquery.yaml`:

```yaml
rules:
  - id: no-dynamic-rawquery
    languages: [javascript, typescript]
    severity: ERROR
    message: >-
      rawQuery() runs SQL text exactly as given. Do not build that text
      from values. Use db.query(sql, params) with placeholders instead.
    patterns:
      - pattern: $DB.rawQuery($SQL, ...)
      - pattern-not: $DB.rawQuery("...", ...)
```

The first pattern matches every call to `rawQuery`. The `pattern-not` line removes calls whose first argument is a plain string literal: a fixed string cannot carry user input. What is left are calls that build SQL from values, such as `db.rawQuery("SELECT * FROM users WHERE id = " + req.params.id)` or `db.rawQuery(req.body.sql)`. The message tells the developer what to use instead, not only what is wrong.

## Testing a rule against sample code

Before you trust a rule, test it. Put a file with the same name as the rule, but a code extension, next to it: `.semgrep/no-dynamic-rawquery.js`. Mark lines with comments:

- `// ruleid: <id>` means the next line must be flagged.
- `// ok: <id>` means the next line must not be flagged.

```javascript
const db = require("./db");

function findUser(req) {
  // ruleid: no-dynamic-rawquery
  return db.rawQuery("SELECT * FROM users WHERE id = " + req.params.id);
}

function runReport(req) {
  // ruleid: no-dynamic-rawquery
  return db.rawQuery(req.body.sql);
}

function healthCheck() {
  // ok: no-dynamic-rawquery
  return db.rawQuery("SELECT 1");
}

function findUserSafely(req) {
  // ok: no-dynamic-rawquery
  return db.query("SELECT * FROM users WHERE id = $1", [req.params.id]);
}
```

Run the tests:

```bash
semgrep --test .semgrep/
```

Semgrep compares the expected matches with the real ones. If a `ruleid` line is missed or an `ok` line is flagged, the test fails and shows you the line numbers.

## Running Semgrep Community Edition in CI

This workflow runs your own rules on every pull request and on pushes to `main`:

```yaml
name: semgrep
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  semgrep:
    runs-on: ubuntu-latest
    container:
      image: semgrep/semgrep
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - run: semgrep scan --config .semgrep/ --error --metrics=off src/
```

- The official `semgrep/semgrep` container image means there is nothing to install.
- `--error` makes the job fail when there are findings.
- The scan targets `src/`, not the whole repository. Otherwise the test file, with its deliberate mistakes, would fail the build.
- Keep the usual hardening: read-only permissions, no persisted credentials, and pinned versions of the action and the image. Check the current Semgrep releases before you pin.

For now the findings appear in the job log. Semgrep can also write SARIF, which is how its results reach the Security tab when we look at SARIF upload.

## Try it

1. Open any repository in a Codespace, or a terminal with Python 3.
2. Install Semgrep with `python3 -m pip install semgrep` (or `pipx install semgrep`), then run `semgrep --version` to confirm it works.
3. Create `.semgrep/no-dynamic-rawquery.yaml` and `.semgrep/no-dynamic-rawquery.js` with the contents above.
4. Run `semgrep --test .semgrep/`. You should see the test pass.
5. Delete the `pattern-not` line and run the test again. It fails, because the `SELECT 1` line marked `ok` is now flagged. Put the line back.
6. Create `demo/report.js` containing `module.exports = (db, req) => db.rawQuery("SELECT * FROM sales WHERE region = '" + req.query.region + "'");` and run `semgrep scan --config .semgrep/ demo/`. You should see one finding with your message.
7. Clean up: run `rm -rf .semgrep demo` if you do not want to keep the files, and stop the Codespace.

## Common mistakes

- Writing a rule so broad that it flags safe code, so developers learn to ignore it.
- Testing only the `ruleid` cases and never the `ok` cases.
- Scanning the whole repository in CI, so the rule's own test file fails the build.
- A message that says what is wrong but not what to do instead.
- Setting `languages` to one language when the code base also uses another, such as TypeScript next to JavaScript.

## Key terms

- **Semgrep Community Edition**: the free, open source Semgrep engine that runs locally and in CI.
- **Metavariable**: a `$NAME` placeholder that matches any expression and remembers it.
- **Ellipsis**: `...`, which matches any arguments or statements; `"..."` matches any string literal.
- **`pattern-not`**: removes matches you know are safe.
- **`pattern-inside`**: keeps matches only inside a given surrounding code.
- **False positive**: a finding on code that is actually safe.
- **Rule test**: a sample file with `ruleid` and `ok` comments, checked with `semgrep --test`.
