# Testing in the pipeline: unit, integration and quality gates

A pull request shows a green tick. You merge it, and an hour later the main branch is broken. The tests did run. They were not the right ones, or nothing in the repository stopped the merge when they failed. This page explains the main kinds of automated tests, what a quality gate is, and how to decide which checks should block a merge.

## Three layers of tests

Most teams think about tests in three layers. Each layer trades speed for realism.

| Layer | What it checks | Speed | How many |
|---|---|---|---|
| Unit | One small piece of code on its own, such as a single function | Seconds, no database or network | Many, often thousands |
| Integration | Pieces working together, such as your code and a real database or another service | Slower, needs more setup | Fewer |
| End-to-end | The whole system, driven the way a user would, through the user interface or the public API | Slowest and most fragile | A small number |

This shape is often drawn as a **test pyramid**: many fast unit tests at the bottom, fewer integration tests in the middle, and a few end-to-end tests at the top. End-to-end tests catch the most realistic problems, but they also break for reasons unrelated to your change, such as a slow network.

## What a quality gate is

A **quality gate** is a check that must pass before code can move forward, usually before a merge or before a deploy.

- **How it fails.** A test runner or scanner exits with a non-zero exit code when it finds a problem. That fails the step, and the failed step fails the job.
- **How it blocks.** A failed job on its own does not stop anyone from merging. The gate only becomes real when the repository marks that check as **required**. On GitHub this is a ruleset or a branch protection rule with "Require status checks to pass". Other platforms have the same idea under different names, so check your platform's documentation.
- **What can be a gate.** Not only tests. A lint check, a successful build, a coverage rule (for example, coverage must not drop below a level your team agrees on) or a security scan with no new high-severity findings can all be gates.

## Where each check runs

Put the layers on a timeline so cheap checks run first:

1. **On every pull request:** lint and unit tests.
2. **If those pass:** integration tests, with a real database started inside the job. Failing fast on cheap checks saves waiting time and runner minutes.
3. **After a merge to main:** end-to-end tests against a staging environment (a copy of production used for testing). Deploy only when they pass.
4. **On a nightly schedule:** anything slower, such as a full regression suite or a deep scan, which reports back to the team.

## Deciding which checks block a merge

Ask four questions about each check:

- **Is it fast enough** to run on every pull request? Developers wait for blocking checks, so slow ones get skipped or resented.
- **Is it deterministic?** The same code should always give the same result. A flaky test that fails at random teaches people to rerun until green, and then they ignore real failures.
- **Is it relevant** to the change being reviewed?
- **Does its failure message say what to fix?**

If a check fails these questions, do not delete it. Fix it, **quarantine** it in a non-blocking job, or move it to a later stage.

Keep two kinds of check apart:

| Blocking check | Advisory check |
|---|---|
| Must pass to merge | Reports a result, never stops a merge |
| Fast and reliable | Slow, flaky or still being tuned |
| Unit tests, lint, build, key integration tests | Full end-to-end suites, nightly scans |

A common path is to add a new check as advisory, watch its results for a while, and make it blocking once the team trusts it.

## Worked example

This GitHub Actions workflow has two gates. It assumes your `package.json` defines `lint`, `test` and `test:integration` scripts and that a `package-lock.json` is committed. The password is a throwaway value for a test database that exists only while the job runs.

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npm run lint
      - run: npm test

  integration:
    needs: unit
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: postgres
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npm run test:integration
        env:
          DATABASE_URL: postgres://postgres:postgres@localhost:5432/postgres
```

- `npm ci` installs the exact versions in the lockfile.
- `needs: unit` makes the integration job wait for the unit job, and skips it if the unit job fails.
- `services` starts a Postgres database as a service container that disappears when the job ends.
- Each job reports a check on the pull request, named after the job. Mark `unit` and `integration` as required, and a red result blocks the merge.

## Try it

Use a free GitHub account and a public repository.

1. Create a public repository named `gate-demo`.
2. Add these files, run `npm install` once to create `package-lock.json`, then commit and push all four files to `main`.

```json
{ "name": "gate-demo", "version": "1.0.0", "scripts": { "test": "node --test" } }
```

```javascript
// sum.js
function sum(a, b) { return a + b; }
module.exports = { sum };
```

```javascript
// sum.test.js
const test = require('node:test');
const assert = require('node:assert');
const { sum } = require('./sum');
test('adds two numbers', () => { assert.strictEqual(sum(2, 3), 5); });
```

3. Add `.github/workflows/ci.yml`:

```yaml
name: ci
on:
  pull_request:
permissions:
  contents: read
jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 22
      - run: npm ci
      - run: npm test
```

4. Go to **Settings > Rules > Rulesets > New ruleset > New branch ruleset**. Name: `require-tests`. Enforcement status: **Active**. Under Target branches, choose **Add target > Include default branch**. Tick **Require status checks to pass**, add the check `unit`, and create the ruleset.
5. Create a branch, change `sum.js` to return `a - b`, and open a pull request. The `unit` check fails and GitHub shows that merging is blocked.
6. Change it back and push. The check turns green and the merge is allowed.
7. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Running tests in the pipeline but never marking them as required, so a red check can still be merged.
- Making a slow or flaky suite blocking, which trains people to rerun until green.
- Running expensive integration or end-to-end tests before cheap lint and unit checks.
- Deleting a flaky test instead of quarantining it and fixing it.
- Failure messages that say "failed" without saying what to fix.

## Key terms

- **Unit test:** checks one small piece of code in isolation.
- **Integration test:** checks that components work together, such as code and a database.
- **End-to-end test:** drives the whole system as a user would.
- **Quality gate:** a check that must pass before code moves forward.
- **Required check:** a check the repository will not merge without.
- **Flaky test:** a test that passes and fails on the same code.
- **Quarantine:** moving a flaky test to a non-blocking job until it is fixed.
