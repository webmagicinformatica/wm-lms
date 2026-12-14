# SAST, SCA, DAST and IaC scanning: what each finds and misses

Your pull request passes the code scan with no alerts. A week later, someone finds a vulnerable package in the same app. They also find a test server that sends responses without basic security headers. The code scanner did its job. It just never looked at those things.

Security scanners are not interchangeable. Each one reads a different input, so each one finds different problems and has different blind spots. When you know which is which, you can pick the right tool for a risk and explain what is still not covered.

## Four scanners, four inputs

- **SAST (static application security testing)** reads your own source code without running it. Examples are CodeQL and Semgrep.
- **SCA (software composition analysis)** reads your dependency list. That means the manifest (for example `package.json`) and the lockfile (`package-lock.json`). It compares each package version with published vulnerability advisories. Examples are Dependabot and dependency review.
- **DAST (dynamic application security testing)** sends real requests to the running app and studies the responses. It does not need the code at all. An example is OWASP ZAP.
- **IaC scanning** reads infrastructure as code files, such as Terraform, Kubernetes manifests and Dockerfiles. It looks for risky settings before anything is created. Examples are Checkov and Trivy config.

A building inspection is a useful picture. SAST reviews the plans. SCA checks the parts that were delivered. DAST stress tests the finished building.

## What each one finds and misses

| Scanner | Reads | Typical finding | Typical blind spot |
|---|---|---|---|
| SAST | Your source code | A database query built by joining strings with user input (SQL injection) | Flaws inside the libraries you install; business logic |
| SCA | Manifest and lockfile | A package version with a published advisory, and the version that fixes it | Vulnerabilities nobody has reported yet; code copied into the repository by hand |
| DAST | The running app, over HTTP | A response missing a security header; a cookie sent without the `Secure` flag | Routes behind a login, or routes the crawler never finds |
| IaC | Terraform, manifests, Dockerfiles | A storage bucket open to the public; a firewall rule that allows the whole internet in | Settings changed by hand in the cloud console |

Here is a business logic example. Say any signed-in user can read any other user's orders. The code may look perfectly normal to a static scanner. Nothing in it is unsafe as written. A check is simply missing.

Security headers are another example. A server or a proxy often adds them outside your code. So only the live response shows what users really get, and that is where DAST looks.

## False positives and false negatives

Every scanner makes two kinds of mistake:

- A **false positive** is an alarm with no real risk behind it. It costs time, and too many of them teach developers to ignore alerts.
- A **false negative** is a real risk with no alarm. It is worse in a quieter way, because it gives you false confidence.

Typical causes:

- **SAST.** False positive: the tool cannot see that your code already cleans (sanitises) the input. False negative: logic flaws and flaws inside libraries.
- **SCA.** False positive: your code never calls the vulnerable function, or the package is only used during development. False negative: flaws that nobody has reported yet.
- **DAST.** False positive: a response looks risky but cannot actually be exploited. False negative: pages and endpoints it never reaches.
- **IaC.** False positive: a bucket that is meant to be public, for example for a static website. False negative: changes made by hand that never appear in the files.

You cut false positives by tuning rules and dismissing alerts with a reason. You cut false negatives by combining scanners that read different things.

## Where each runs and how long it takes

The input decides the place in the pipeline.

| Scanner | Needs | Typical place |
|---|---|---|
| SAST | Source files | Every pull request |
| SCA | Manifest and lockfile | Every pull request, and again on a schedule |
| IaC | Infrastructure files | Every pull request |
| DAST | A running app | After the build, against a test environment or a container started in the job; deep scans nightly |

- **File-based scans** (SAST, SCA, IaC) can run on every pull request. Pattern-based tools usually finish quickly. Deeper code analysis takes longer on a large codebase, but teams often still run it on pull requests.
- **SCA should repeat**, because new advisories appear for code that has not changed. On GitHub, Dependabot alerts do this for you when a new advisory affects one of your dependencies.
- **DAST comes later**, because it needs a running app. A passive baseline scan only observes the responses. An active scan sends attack traffic, so it is slower and often runs on a nightly schedule. Run active scans only against systems you own.

Exact run times depend on the size of your repository and on the tool. Measure them in your own pipeline rather than guessing.

## Worked example: one route, four views

Here is a route in a small Node.js API:

```javascript
const express = require('express');
const { Pool } = require('pg');

const app = express();
const db = new Pool();

app.get('/orders', async (req, res) => {
  const sql = "SELECT * FROM orders WHERE id = '" + req.query.id + "'";
  const result = await db.query(sql);
  res.json(result.rows);
});

app.listen(3000);
```

- **SAST** follows `req.query.id` from where it enters (the **source**) to where it is used (the **sink**, `db.query`) and raises an SQL injection alert.
- **SCA** stays quiet, because no package is at fault.
- **DAST** finds it only if it reaches `/orders` and its probes trigger an error.
- **IaC scanning** never opens this file.

The fix is a parameterised query. The value is sent separately, so the database treats it as data, never as part of the command:

```javascript
const result = await db.query(
  'SELECT * FROM orders WHERE id = $1', [req.query.id]);
```

## Try it

1. Open your fork of the course sample app on GitHub.
2. Browse the files. For each file or folder (the JavaScript source, `package.json` and `package-lock.json`, the `terraform/` folder, the Kubernetes manifests and the `Dockerfile`), write down which scanner reads it.
3. Add a line for the running app, and note which scanner tests it.
4. For each scanner, write one thing it would miss in this app.
5. Open the **Security** tab and see which code scanning and Dependabot features are turned on.
6. Clean up: nothing to clean up. You only wrote notes for yourself.

## Common mistakes

- Treating a clean SAST run as "the app is secure". It says nothing about dependencies, infrastructure or the deployed app.
- Scanning dependencies only when the code changes. New advisories arrive for unchanged code.
- Running an active DAST scan against a system you do not own.
- Dismissing alerts without a reason, so nobody can tell a real false positive from an ignored risk.
- Expecting IaC scanning to catch changes made by hand in the cloud console.

## Key terms

- **SAST**: static analysis of your own source code, without running it.
- **SCA**: checking your dependencies against published vulnerability advisories.
- **DAST**: testing the running app by sending it requests.
- **IaC scanning**: checking infrastructure files for risky settings.
- **False positive**: an alarm with no real risk behind it.
- **False negative**: a real risk with no alarm.
- **Source and sink**: where untrusted data enters the code, and where it is used in a dangerous way.
