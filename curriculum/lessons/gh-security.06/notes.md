# Bring any scanner to code scanning: SARIF upload and alert management

Your team runs several security scanners. One prints findings to a job log, one posts a comment and one sends an email. Nobody sees the full picture, and the same problem gets reported twice. GitHub code scanning can be that one place for all of them. It accepts results from almost any tool, as long as the tool writes a standard file format called SARIF.

## What SARIF is and why it matters

SARIF stands for Static Analysis Results Interchange Format. It is an open standard for describing the output of analysis tools, and each file is plain JSON. GitHub code scanning reads SARIF 2.1.0 (it supports a subset of the standard).

The parts that matter most:

- **runs**: a file holds one or more runs. Each run names the tool (`tool.driver.name`) and lists its rules.
- **results**: each result has a `ruleId`, a `message`, one or more `locations` (a file and a line) and a `level` such as `error` or `warning`.
- **security-severity**: an optional property on a rule. GitHub uses it to show a security severity such as critical, high, medium or low.
- **partialFingerprints**: values that help match the same finding across runs.

Many tools already write SARIF, including CodeQL, Semgrep, zizmor, Trivy and Checkov. Once their results are in code scanning, you triage everything with the same list, filters and dismiss options, and new findings show up on pull requests.

## How it works

1. A job runs the scanner and asks it for SARIF output in a file.
2. A step uses `github/codeql-action/upload-sarif` to send that file to GitHub.
3. GitHub processes the file as a code scanning **analysis**, identified by the tool name and a **category**.
4. Results become alerts in the repository's **Security** tab, under **Code scanning**. When the job runs on a pull request, new findings appear as annotations on the changed lines.

The upload action lives in the same repository as the CodeQL action, but it does not run CodeQL. It only uploads.

## Key options and limits

| Item | What it does |
|---|---|
| `sarif_file` | Path to the SARIF file, or a folder of SARIF files |
| `category` | Names this analysis, so results from different tools or configurations stay separate |
| `security-events: write` | The permission the job needs to upload results |
| `actions: read` | Also needed in private repositories |
| `contents: read` | Lets the job check out the code |

**How alerts deduplicate.** Code scanning does not create a new alert every time a scan runs. It matches results across runs using fingerprints: a hash based on the rule and the code around the result. A finding keeps the same alert even when lines above it move. The upload action adds fingerprints if your SARIF file has none. If you upload through the REST API without fingerprints, you may see duplicate alerts.

**How alerts close.** A new upload for the same tool and category replaces the earlier results for that analysis. If a finding is no longer reported, its alert is closed as fixed. Keep each category stable. If you rename it, GitHub treats it as a new analysis, and the old one stops updating and can leave stale alerts behind.

**Limits.** There are limits on uploads, such as file size and the number of results per run, and on how many results are shown. They change over time, so check the current GitHub documentation on SARIF support for code scanning before you rely on a number.

**Availability.** Code scanning is available on public repositories. For private repositories you need GitHub Code Security; check the current plans page.

## Worked example

This workflow runs Semgrep and zizmor in separate jobs, then uploads each result file with its own category. Check the current major versions of the actions, and pin them to full commit SHAs in your own repositories.

```yaml
name: Third-party scans

on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read
  security-events: write
  actions: read

jobs:
  semgrep:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Run Semgrep
        run: pipx run semgrep scan --config p/default --sarif --output semgrep.sarif
      - name: Upload Semgrep results
        if: always()
        uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: semgrep.sarif
          category: semgrep

  zizmor:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Run zizmor
        run: pipx run zizmor --format sarif . > zizmor.sarif
      - name: Upload zizmor results
        if: always()
        uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: zizmor.sarif
          category: zizmor
```

What each part does:

- The `permissions` block grants only what the upload needs.
- Each scanner writes a SARIF file. Some scanners exit with a non-zero code when they find problems, so `if: always()` makes sure the results still upload.
- Each upload has its own `category`, so Semgrep and zizmor results stay in separate analyses beside any CodeQL results.
- Running on `push` to `main` gives the default branch a baseline. Pull request results are compared with it, so only new findings are flagged on the pull request.

Pull requests from forks get a read-only token, so an upload from those runs cannot write results. Check the documentation for how to handle fork pull requests in your setup.

## Managing alerts in one place

In **Security > Code scanning** you can filter the list by tool, severity, branch and state. Open an alert to see the rule, the message, the location and, for some tools, a path through the code. If an alert is not a real problem, choose **Dismiss alert** and pick a reason such as false positive, used in tests or won't fix. The reason is recorded with the alert, so the next person can see why.

## Try it

1. On GitHub, create a new public repository named `sarif-demo` with a README.
2. Choose **Add file > Create new file**, name it `app.py`, and add code that runs a shell command, for example `import subprocess, sys` on one line and `subprocess.call("echo " + sys.argv[1], shell=True)` on the next. Commit to `main`.
3. Create `.github/workflows/scans.yml` with the workflow above and commit it to `main`.
4. Open the **Actions** tab and wait for both jobs to finish.
5. Open **Security > Code scanning**. Use the tool filter to show Semgrep results, then zizmor results. If a tool found nothing, it still appears as an analysis with no alerts.
6. Open one alert, choose **Dismiss alert**, pick a reason and add a short comment.
7. Clean up: in **Settings > General**, scroll to **Danger Zone** and choose **Delete this repository**.

## Common mistakes

- Forgetting `security-events: write`, so the upload fails with a permission error.
- Uploading two tools or two configurations with the same category, or renaming a category later and leaving stale alerts.
- Letting a failing scan step skip the upload, so results never arrive. Use `if: always()` on the upload.
- Scanning only pull requests, with no run on the default branch to compare against.
- Quoting result limits from memory instead of checking the current documentation.

## Key terms

- **SARIF**: Static Analysis Results Interchange Format, an open JSON standard for scan results.
- **Analysis**: one processed upload, identified by tool and category.
- **Category**: a label that keeps analyses from different tools or configurations separate.
- **Fingerprint**: a hash used to match the same finding across runs.
- **Dismiss reason**: the recorded explanation for closing an alert that is not a real problem.
