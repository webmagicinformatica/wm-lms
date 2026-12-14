# Scanning gates with Trivy: severity thresholds, ignore files, VEX and SARIF

You add an image scan to your pipeline. It reports sixty vulnerabilities, and every build turns red. Nobody can fix sixty things in one afternoon, so someone comments the scan out. A week later, nothing is being scanned at all.

The scanner is not the problem. The problem is that a report was used as a gate. These notes show you how to make Trivy fail a build only on the findings that matter. They also show how to record why you ignore the others, and how to keep every finding visible in one place.

## Report or gate

Trivy is an open source scanner from Aqua Security. For an image, it lists the operating system packages and language packages inside. It then matches their versions against vulnerability databases.

- A **report** lists everything Trivy finds. You use it to track risk.
- A **gate** is a rule that decides which findings stop the build. You use it to enforce a standard.
- An **exception** is a finding you choose not to block on. It needs a written reason.

New CVEs (Common Vulnerabilities and Exposures entries) are published all the time. So an image that passed last week can fail today, even when your code has not changed.

## Three flags that make a gate

| Flag | What it does |
|---|---|
| `--severity CRITICAL` or `--severity HIGH,CRITICAL` | Reports and counts only findings at these levels |
| `--exit-code 1` | Exits with code 1 when any finding remains. Without this flag, Trivy exits with 0 and the step passes |
| `--ignore-unfixed` | Skips vulnerabilities that have no fixed version yet |

Here are the three flags together:

```bash
trivy image --severity CRITICAL --exit-code 1 --ignore-unfixed ghcr.io/my-org/sample-app:ci
```

This command means "fail when there is a critical problem that has a fix". You cannot upgrade to a patch that does not exist, so a gate on unfixed findings only blocks the team.

An unfixed critical is still a risk, though. Keep it visible in the full report and in the scheduled scan described below. Many teams start by gating on critical findings only, and add high once the backlog is under control.

## Recording an exception: `.trivyignore`

Trivy reads a file called `.trivyignore` from the current directory. To use a file somewhere else, pass `--ignorefile`. The rules for the file are:

- Each line holds one finding id.
- Lines that start with `#` are comments.
- An `exp:` date makes the entry stop working after that day.

```text
# Reason: the vulnerable XML parser is only called by a test helper, never at runtime.
# Owner: platform team. Review before the expiry date.
CVE-0000-0001 exp:2027-03-31
```

`CVE-0000-0001` is a placeholder. Use the id from your own report.

When the date passes, the finding counts again and fails the gate, so every exception gets a second look. Protect the file with a CODEOWNERS rule, so that nobody can add to it without a review.

## Stating "not affected": VEX

A **VEX** document (Vulnerability Exploitability eXchange) is a machine-readable statement about whether a product is affected by a vulnerability. Trivy reads OpenVEX, CycloneDX VEX and CSAF documents through the `--vex` flag.

```json
{
  "@context": "https://openvex.dev/ns/v0.2.0",
  "@id": "https://example.com/vex/sample-app-0001",
  "author": "Example platform team",
  "timestamp": "2026-11-02T09:00:00Z",
  "version": 1,
  "statements": [
    {
      "vulnerability": { "name": "CVE-0000-0001" },
      "products": [
        {
          "@id": "pkg:oci/sample-app?repository_url=ghcr.io/my-org/sample-app",
          "subcomponents": [ { "@id": "pkg:npm/example-lib@1.2.3" } ]
        }
      ],
      "status": "not_affected",
      "justification": "vulnerable_code_not_in_execute_path"
    }
  ]
}
```

```bash
trivy image --vex sample-app.openvex.json ghcr.io/my-org/sample-app:ci
```

Each statement has a **status**: `not_affected`, `affected`, `fixed` or `under_investigation`. A `not_affected` statement also needs a **justification**, such as `vulnerable_code_not_in_execute_path`.

The rules for how Trivy matches products and subcomponents to your image are in the Trivy VEX documentation. Check them there, because they change between versions.

| | `.trivyignore` | VEX document |
|---|---|---|
| Where it lives | Your repository | A file, or attached to the image |
| Who reads it | Trivy | Any tool that supports the format, and your customers |
| What it says | Skip this finding for now | We checked, and this product is not affected |
| Time limit | `exp:` date | None built in; you update the status when things change |

Use VEX when you have analysed the finding. Use `.trivyignore` with an expiry date for a short, temporary exception.

## SARIF: every finding in the Security tab

SARIF (Static Analysis Results Interchange Format) is a standard JSON format for scanner results. GitHub code scanning imports it, so Trivy findings appear in the Security tab next to CodeQL alerts.

Run Trivy twice:

- one **report**, with no severity filter and SARIF output;
- one **gate**, which fails the job.

Upload the report even when the gate fails.

```yaml
name: image-scan
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  scan:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Build image
        run: docker build -t sample-app:ci .
      - name: Trivy report (all severities, SARIF)
        uses: aquasecurity/trivy-action@0.28.0  # pin to the full commit SHA of the release you choose
        with:
          image-ref: sample-app:ci
          format: sarif
          output: trivy-results.sarif
          exit-code: "0"
      - name: Upload to code scanning
        if: always()
        uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: trivy-results.sarif
          category: trivy-image
      - name: Trivy gate (fixable criticals fail the job)
        uses: aquasecurity/trivy-action@0.28.0  # same pinned SHA as above
        with:
          image-ref: sample-app:ci
          format: table
          severity: CRITICAL
          ignore-unfixed: true
          exit-code: "1"
```

- The upload needs `security-events: write`. Private repositories may need extra permissions, so check the code scanning documentation.
- `category` keeps these results separate from other tools' uploads.
- In real pipelines, pin both actions to full commit SHAs. Check the trivy-action releases page for the current version.
- Findings listed in `.trivyignore` are left out of both scans.

## Before the push, and again on a schedule

The gate runs after the build and before the push, so a failing image never reaches the registry. But the gate only knows about the CVEs that exist today.

To catch later ones, add a scheduled workflow (`on: schedule` with a cron expression). Let it rescan the images already in your registry, for example every night:

```bash
trivy image --severity HIGH,CRITICAL ghcr.io/my-org/sample-app:main
```

When this scan finds something new, rebuild on a patched base image and let the gate check the result.

## Worked example: fail, then pass

1. The sample app image builds on an older base image. The gate finds a critical CVE in an operating system package. A fixed version exists, so `--ignore-unfixed` does not hide it. Trivy exits with 1, and the job fails.
2. You update the `FROM` line to a newer base image digest that includes the patch, and you push the change.
3. The gate runs again and finds no fixable criticals, so the job passes. Nothing was ignored, and nothing was switched off.

## Try it

Use a Codespace, or any machine where Trivy is installed (follow the official Trivy installation guide).

1. Scan an old, end-of-life base image: `trivy image debian:10`. The exact counts change as the vulnerability database updates.
2. Narrow the results: `trivy image --severity CRITICAL debian:10`.
3. Turn the scan into a gate: `trivy image --severity CRITICAL --exit-code 1 debian:10; echo "exit code: $?"`. If any critical finding remains, the exit code is 1.
4. Add `--ignore-unfixed` to the same command. Compare the number of findings and the exit code.
5. Copy one CVE id from the output into a `.trivyignore` file. Add a comment above it and an `exp:` date in the future. Rerun the scan and check that the finding is gone. Then change the date to one in the past, and check that the finding comes back.
6. Write a SARIF report: `trivy image --format sarif --output trivy.sarif debian:10`. Open the file and look at its structure.
7. Clean up: delete `.trivyignore` and `trivy.sarif`. If you want to remove Trivy's cache, run `trivy clean --all`. Then stop the Codespace.

## Common mistakes

- **Leaving out `--exit-code 1`.** The scan prints findings, but the build still passes.
- **Gating on every severity from the first day.** The team cannot keep up, and someone switches the scan off.
- **Writing `.trivyignore` entries with no reason, owner or expiry date.** The entries stay forever, and nobody remembers why they were added.
- **Writing a VEX `not_affected` statement before you have checked.** A VEX statement should come from analysis, not hope.
- **Uploading SARIF without `if: always()`.** The report goes missing exactly when the gate fails.
- **Scanning only at build time.** Without a scheduled rescan, CVEs published later go unnoticed in images that are already running.

## Key terms

- **Gate**: a pipeline rule that stops a build when certain findings remain.
- **`--exit-code`**: the exit code Trivy returns when findings remain.
- **`--ignore-unfixed`**: skips vulnerabilities that have no fixed version yet.
- **`.trivyignore`**: a file of finding ids for Trivy to skip, with comments and optional `exp:` dates.
- **VEX**: a machine-readable statement of whether a product is affected by a vulnerability.
- **SARIF**: a standard JSON format for static analysis results, imported by GitHub code scanning.
