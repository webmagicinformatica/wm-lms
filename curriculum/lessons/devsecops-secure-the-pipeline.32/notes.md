# DAST in the pipeline: OWASP ZAP baseline scans

Your code scanners pass, the pull request merges and the app goes live. Then someone opens the browser's developer tools and sees that every response carries an `X-Powered-By: Express` header. That header tells anyone which framework you run. No code scanner flagged it, because it only appears when the app is running. Dynamic testing fills that gap.

## What DAST is and why it matters

DAST (dynamic application security testing) tests a running application from the outside. It sends HTTP requests, the way a browser or an attacker would, and studies the responses. It does not read your source code.

This lets it find problems that only exist at runtime:

- missing security headers, such as `X-Content-Type-Options` or `Content-Security-Policy`
- cookies set without the `HttpOnly`, `Secure` or `SameSite` flags
- responses that leak information, such as framework names in `X-Powered-By` or `Server` headers

The tool used here is ZAP, the Zed Attack Proxy. It started as an OWASP project, and it is free and open source. It ships as a container image with ready-made scan scripts, so it is easy to run in a pipeline. Check zaproxy.org for current project details.

## Baseline and full scans

| | Baseline scan | Full scan |
|---|---|---|
| Script | `zap-baseline.py` | `zap-full-scan.py` |
| What it does | Crawls the app for a short time (one minute by default), then only reads the responses | Crawls, then runs an active scan that sends payloads into every input it finds |
| Traffic | No attack traffic | Real attack payloads, such as injection strings |
| Speed | Fast enough for every pull request | Can run for a long time; suits a scheduled run |
| Risk to the target | Low | Can change or delete data and trip intrusion alerts |

**Passive** means ZAP only looks at what the app sends back. **Active** means it tries to break things.

## Never actively scan systems you do not own

An active scan is an attack. Run it only against systems you own or have written permission to test, and prefer a test instance with throwaway data. In a pipeline, do the same for baseline scans: point them at a test copy you start yourself, not at production and never at someone else's site.

## How the job works

1. Check out the code and build the app's container image on the runner.
2. Start the image in the background with `docker run -d`, publishing the app's port so it answers on `localhost`.
3. Wait until the app answers. A container that has just started may not be listening yet, so a `curl` with retries holds the job until it is.
4. Run the ZAP baseline action. It runs ZAP in its own container and scans the target URL.
5. Read the report. The action uploads it as a workflow artifact with HTML, Markdown and JSON versions.

GitHub-hosted Ubuntu runners include Docker, so no extra setup is needed.

## Worked example

This workflow assumes the sample app listens on port 3000 and answers on `/`. Adjust both for your app.

```yaml
name: dast
on:
  pull_request:
  workflow_dispatch:
permissions:
  contents: read
jobs:
  zap-baseline:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Build and start the app
        run: |
          docker build -t sample-app:ci .
          docker run -d --name app -p 3000:3000 sample-app:ci
      - name: Wait until the app answers
        run: curl --fail --silent --retry 10 --retry-connrefused --retry-delay 2 http://localhost:3000/
      - name: ZAP baseline scan
        # Check the releases page for the current version, then pin its full commit SHA
        uses: zaproxy/action-baseline@v0.14.0
        with:
          target: http://localhost:3000
          rules_file_name: .zap/rules.tsv
          allow_issue_writing: false
          fail_action: true
```

Key inputs of `zaproxy/action-baseline`:

- `target`: the URL to scan (required).
- `rules_file_name`: the path to your rules file in the repository.
- `allow_issue_writing`: by default the action opens a GitHub issue with the results. `false` turns this off, so the job does not need `issues: write`.
- `fail_action`: when `true`, the step fails when the scan raises alerts. Check the action's README for exactly which alert levels count.
- `cmd_options`: extra flags passed to the ZAP scan script.

As with any third-party action, pin it to a full commit SHA with a version comment.

### The rules file

By default, every baseline rule reports as a warning. The rules file lets you decide, rule by rule, what should fail the build. Each line holds a rule ID, an action and a comment in parentheses, separated by tabs. Actions are `IGNORE`, `INFO`, `WARN` and `FAIL`.

```text
10037	FAIL	(Server leaks X-Powered-By header)
10021	FAIL	(X-Content-Type-Options header missing)
10049	IGNORE	(Cache info: reviewed, responses hold no private data)
```

To see every rule ID, run the baseline script once with `-g gen.conf`. It writes a starter rules file you can edit. Give every `IGNORE` a reason in its comment.

## Reading the report

Open the run summary page and download the report artifact (named `zap_scan` by default). Each alert shows a risk level (High, Medium, Low or Informational), a confidence level, the affected URLs, a description and a suggested solution.

Common findings on a Node.js API:

- **Missing security headers**, such as `X-Content-Type-Options` or a content security policy.
- **Cookies** without `HttpOnly`, `Secure` or `SameSite`, which make session theft easier.
- **Information leaks**: Express sends `X-Powered-By: Express` by default.

Fix them in the app, for example with `app.disable('x-powered-by')` or a security headers middleware such as `helmet`, then rerun the job.

## Limits

- A baseline scan finds configuration problems, not logic flaws or injection bugs. Those need an active scan, SAST or code review.
- The crawler follows links. A JSON API with no links gives it little to find; ZAP also has an API scan that reads an OpenAPI definition (see the ZAP documentation).
- Pages behind a login are not reached unless you configure authentication.

## Try it

1. Open your fork of the sample app in a Codespace.
2. Build and start the app:

```bash
docker build -t sample-app:ci .
docker run -d --name app -p 3000:3000 sample-app:ci
```

3. Run a baseline scan that also writes a starter rules file:

```bash
docker run --rm --network host -v "$(pwd)":/zap/wrk/:rw -t ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t http://localhost:3000 -g gen.conf -r report.html
```

You should see a list of rules marked `PASS` or `WARN-NEW`, then a summary line with counts.

4. In the Explorer, right-click `report.html`, choose **Download**, and open it in your browser. Find the `X-Powered-By` alert.
5. Open `gen.conf` and find rule `10037`.
6. Clean up: run `docker rm -f app`, delete the files with `rm report.html gen.conf`, and stop the Codespace.

## Common mistakes

- Scanning before the app is ready, which gives an empty report that looks like a pass.
- Pointing a full scan at production or at a site you do not own.
- Setting rules to `IGNORE` with no reason, so nobody knows why later.
- Leaving issue writing on without granting `issues: write`, or filling the repository with scan issues.
- Treating a clean baseline scan as proof the app is secure.

## Key terms

- **DAST**: testing a running app from the outside by sending requests.
- **ZAP**: the Zed Attack Proxy, a free, open source web app scanner.
- **Baseline scan**: a short crawl followed by passive checks only.
- **Active scan**: sends attack payloads into the app's inputs.
- **Rules file**: a tab-separated list that sets each rule to IGNORE, INFO, WARN or FAIL.
