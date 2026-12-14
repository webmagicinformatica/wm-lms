# Scanning Terraform for misconfigurations: Checkov and Trivy config

A pull request changes three lines of Terraform. It looks harmless. But one line sets a storage bucket's access control list (ACL) to `public-read`, so anyone on the internet can read the files. Reviewers often miss lines like this. A scanner catches them, and it can do so before `terraform apply` runs.

## What it is and why it matters

Infrastructure as code (IaC) means your cloud resources are described in files, such as Terraform `.tf` files. That makes changes easy to review and repeat. It also means a mistake in a file becomes a mistake in every environment built from it.

An IaC scanner reads those files, or a Terraform plan, and compares each resource with a library of built-in checks. It runs in the pull request, during plan and review, so you find problems while they are still cheap to fix.

## Common misconfigurations

| Misconfiguration | Why it is risky |
|---|---|
| Public storage bucket (public ACL or policy) | Anyone can read the data, and sometimes write it |
| Security group open to `0.0.0.0/0` | Any address can reach the port, often an admin port such as SSH |
| Encryption turned off or not set | Data on a database or disk is not encrypted at rest |
| No logging or versioning | You cannot see what happened, or undo a change or deletion |

## Two scanners: Checkov and Trivy config

- **Checkov** is an open source scanner. It has a large library of built-in checks for Terraform and other formats. It fails the step (exits with a non-zero code) when any check fails, unless you add `--soft-fail`.
- **Trivy** is best known for scanning container images. Its `trivy config` command scans infrastructure files too. The checks from the older tool **tfsec** now live in Trivy, so if an old guide says tfsec, use `trivy config` today. Trivy reports findings but exits with code 0 unless you pass `--exit-code 1`. You usually combine it with `--severity HIGH,CRITICAL`.

Each finding names a check ID, the resource, and the file and line numbers. Trivy also gives each finding a severity such as low, medium, high or critical. Check IDs and their wording can change between versions, so check the current Checkov and Trivy documentation.

## Worked example: a public bucket

Here is part of the sample Terraform:

```hcl
resource "aws_s3_bucket" "reports" {
  bucket = "octo-app-reports-example"
}

resource "aws_s3_bucket_acl" "reports" {
  bucket = aws_s3_bucket.reports.id
  acl    = "public-read"
}
```

You run `checkov -d terraform`. Checkov parses every Terraform file in that folder. It needs no cloud credentials and no Terraform state. A summary at the top counts passed, failed and skipped checks. Then each failed check is listed, for example:

```text
Check: CKV_AWS_20: "S3 Bucket has an ACL defined which allows public READ access."
  FAILED for resource: aws_s3_bucket_acl.reports
  File: /main.tf:5-8
```

Run `trivy config terraform` on the same folder and you get a similar list, with a severity for each finding.

## Scanning files vs scanning a plan

| | Files | Plan JSON |
|---|---|---|
| Setup | Fast, no credentials | Needs `terraform init` and `plan`, often credentials and state access |
| Where it runs | Every commit or pull request | Where `terraform plan` already runs |
| What it sees | What is written, plus defaults it can resolve | Resolved values |

A file scan can't see values that only exist at plan time, such as a variable the pipeline passes in. To scan a plan:

```bash
terraform init
terraform plan -out tfplan.binary
terraform show -json tfplan.binary > tfplan.json
checkov -f tfplan.json
```

Trivy config can also read plan files. Check the Trivy documentation for the plan formats your version supports. Many teams do both: a file scan on every pull request, and a plan scan in the job that already runs `terraform plan`.

## Inline suppressions with a reason

Sometimes a finding is expected. Imagine the bucket really does serve public product images. Put a skip comment inside the resource: the check ID, a colon, then the reason in plain words.

```hcl
resource "aws_s3_bucket_acl" "reports" {
  #checkov:skip=CKV_AWS_20:Public product images, approved by the security team
  bucket = aws_s3_bucket.reports.id
  acl    = "public-read"
}
```

On the next run, the check shows as `SKIPPED`. The reason is printed with it as the suppress comment, so a reviewer can see what was decided and why. Trivy uses its own ignore comment, `#trivy:ignore:<check-id>`, on the line above the resource. Add a normal comment next to it with the reason. Never suppress without a reason. When we look at exceptions and waivers, you'll add an owner and an expiry date as well.

## Sending results to code scanning with SARIF

Findings that sit in a log are easy to miss. SARIF (Static Analysis Results Interchange Format) is a standard JSON format for scanner results. GitHub code scanning reads it and shows the findings in the Security tab and as annotations on the pull request. Code scanning is free on public repositories. Private repositories need GitHub Code Security, so check the current plans.

```yaml
name: iac-scan

on:
  pull_request:
  push:
    branches: [main]

permissions: {}

jobs:
  checkov:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false

      - name: Install Checkov
        run: pipx install checkov

      - name: Scan Terraform files
        run: checkov -d terraform -o cli -o sarif --output-file-path console,results.sarif

      - name: Upload results to code scanning
        if: success() || failure()
        uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: results.sarif
          category: checkov
```

- `security-events: write` lets the job upload results. `contents: read` lets it check out the code.
- `-o cli -o sarif --output-file-path console,results.sarif` prints normal text to the console and writes SARIF to `results.sarif`.
- `if: success() || failure()` uploads the results even when Checkov fails the step.
- `category` keeps Checkov results apart from another tool's results, such as Trivy's.
- The actions are shown by tag so they are easy to read. In your own workflows, pin them to a full commit SHA.

## Try it

Nothing here touches a cloud account. You only scan files.

1. Open a Codespace on your fork (or any repository you own) and open a terminal.
2. Run `mkdir tf-scan-demo && cd tf-scan-demo`.
3. Create `main.tf` with the bucket and ACL from the worked example. Below them, add this security group:

```hcl
resource "aws_security_group" "web" {
  name        = "web"
  description = "Web server access"

  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
```

4. Run Checkov from its container image:

```bash
docker run --rm -v "$PWD":/tf bridgecrew/checkov -d /tf
```

You should see failed checks for the public-read ACL and for SSH open to any address. You will also see other failures, such as logging and versioning on the bucket.

5. Run Trivy on the same folder:

```bash
docker run --rm -v "$PWD":/src aquasec/trivy config /src
```

You should see a table of misconfigurations, each with a severity.

6. Change `cidr_blocks` to `["203.0.113.0/24"]` and run Checkov again. The SSH check now passes.
7. Add the `#checkov:skip` comment from the suppression example inside the ACL resource and run Checkov again. The check shows as `SKIPPED`, with your reason printed under it.
8. Clean up: run `cd .. && rm -rf tf-scan-demo`, then stop the Codespace.

## Common mistakes

- Running `trivy config` in CI without `--exit-code 1` and thinking it blocks merges. It only reports.
- Leaving `--soft-fail` on Checkov for good, so failed checks never stop anything.
- Suppressing a check with no reason, so nobody can review the decision later.
- Scanning only files when important values come from pipeline variables at plan time.
- Uploading SARIF from two tools without a separate `category` for each, or forgetting `security-events: write`.

## Key terms

- **Infrastructure as code (IaC)**: cloud resources described in files that a tool applies.
- **Misconfiguration**: a resource setting that weakens security, such as public access.
- **Checkov**: an open source IaC scanner with built-in checks.
- **Trivy config**: Trivy's IaC scanning command, now home to the former tfsec checks.
- **Plan JSON**: a Terraform plan converted with `terraform show -json`, with resolved values.
- **Suppression**: an inline comment that skips one check for one resource, with a reason.
- **SARIF**: a standard JSON format for scanner results that code scanning can read.
