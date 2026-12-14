# Exceptions without blind spots: suppressions, waivers and expiry dates

Your Checkov scan flags a storage bucket that has no access logging. The bucket only serves a public documentation site, and the team agrees that logs are not needed there for now. Someone adds a skip comment, the check turns green, and the pull request merges. A year later, nobody remembers why the skip exists or whether the reason is still true.

This note shows how to allow a justified exception without hiding the risk forever.

## Why exceptions need a process

Every scanner works from general rules. It cannot know that a bucket holds only published pages, or that a test fixture is meant to look insecure. So you need a way to say "this finding is known, and we accept it". That decision is an **exception**. In tool terms you add a **suppression**: an instruction that tells the scanner to skip one finding.

The danger comes afterwards. A suppressed finding disappears from reports. If nobody looks at it again, the risk is still there, but nobody sees it. That is a blind spot. The goal is not to avoid exceptions. The goal is to make every exception visible, owned and temporary.

## Inline suppressions and central waiver files

There are two places to record an exception.

| | Inline suppression | Central waiver file |
|---|---|---|
| Where it lives | A comment next to the code it covers | One file holding many exceptions |
| Strength | Visible to anyone reading that code | Easy to list, count and review |
| Weakness | Spread across many files, hard to list | Sits apart from the code it covers |
| Examples | A `checkov:skip` comment in a Terraform resource | A Trivy ignore file, a Checkov config file, exception rules in a Conftest policy |

Many teams use both. That is fine, as long as every exception follows the same rules. Tool syntax changes between versions, so check the current Checkov, Trivy and Conftest documentation for the exact format each one accepts. Trivy's ignore file, for example, can carry an expiry date on an entry; Checkov's inline skip comment carries only a check id and a free-text reason.

## What every exception must record

- **A reason.** Not just "false positive", but why the risk is acceptable: "the bucket only holds published documents".
- **An owner.** A person or team who answers for the decision and will be asked again later.
- **An expiry date.** On that date the exception stops being valid. Someone must fix the finding or renew the exception with a fresh reason.
- **A ticket or issue link** (recommended), so the history of the decision is easy to find.

When a tool cannot store an owner or a date itself, write them into the reason text and copy the exception into a small central register that your pipeline can check.

## Reviewing exceptions with CODEOWNERS

An exception is a security decision, so the right people should see it before it merges.

- Keep waiver files in one folder, such as `security/`, and assign that folder to the security team in `CODEOWNERS`.
- `CODEOWNERS` on its own only requests a review. To make it required, turn on **Require review from Code Owners** in the branch ruleset that protects `main`.
- Inline suppressions live inside ordinary Terraform files, so a path rule cannot catch them. A CI step that lists new skip comments in the pull request makes them visible to reviewers.

```
/security/      @my-org/security-team
/.checkov.yaml  @my-org/security-team
/.trivyignore   @my-org/security-team
```

## Expiry: make exceptions end

An expiry date only matters if something acts on it. A short script in a workflow can fail when any waiver in the register is past its date. Run it on every pull request and on a weekly schedule, so an expired waiver is noticed even when nobody touches the repository. If you prefer not to block unrelated pull requests, run it on the schedule only and open an issue for the owner instead.

## Reporting on open exceptions

A list of every open exception, sorted by expiry date with its owner, turns a hidden backlog into a short agenda for a regular review. Checkov also lists suppressed findings under its skipped checks, together with the reason text, so the scan output itself is a source for the report.

## Worked example

The documentation bucket gets an inline Checkov skip. `CKV_AWS_18` is the check that asks for S3 access logging.

```hcl
resource "aws_s3_bucket" "docs" {
  #checkov:skip=CKV_AWS_18:Public docs site only. Owner web-team. Expires 2027-06-30. SEC-142
  bucket = "octo-app-docs-site"
}
```

The same exception goes into the register at `security/waivers.json`:

```json
{
  "waivers": [
    {
      "id": "CKV_AWS_18",
      "resource": "aws_s3_bucket.docs",
      "reason": "Public docs site only; access logs not needed while it holds published pages",
      "owner": "@my-org/web-team",
      "expires": "2027-06-30",
      "ticket": "SEC-142"
    }
  ]
}
```

This workflow fails when any waiver has expired. Dates in `YYYY-MM-DD` form sort correctly as text, so a plain string comparison in `jq` works.

```yaml
name: waiver-expiry
on:
  pull_request:
  schedule:
    - cron: "0 6 * * 1"
permissions:
  contents: read
jobs:
  check-expiry:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5  # pin to a full commit SHA in real use
        with:
          persist-credentials: false
      - name: Fail on expired waivers
        run: |
          today=$(date -u +%F)
          expired=$(jq -r --arg today "$today" \
            '.waivers[] | select(.expires < $today) | "\(.id) \(.owner) \(.expires)"' \
            security/waivers.json)

          if [ -n "$expired" ]; then
            echo "Expired waivers:"; echo "$expired"; exit 1
          fi
          echo "All waivers are current"
```

To report on open waivers, sorted by expiry date:

```bash
jq -r '.waivers[] | [.expires, .id, .resource, .owner] | @tsv' security/waivers.json | sort
```

To list inline skips added on your branch (run locally, or in CI with `fetch-depth: 0` on checkout):

```bash
git diff --unified=0 origin/main...HEAD -- '*.tf' | grep '^+.*checkov:skip' || echo "No new inline suppressions"
```

## Try it

1. Open a terminal with `jq` installed (a Codespace has it; otherwise install it with your package manager) in any repository folder.
2. Create `security/waivers.json` from the worked example, but set `"expires": "2020-01-31"`.
3. Run the script lines from the workflow's `run:` block. You should see `Expired waivers:` followed by the id, owner and date, and `echo $?` should print `1`.
4. Change the date to one in the future and run the script again. You should see `All waivers are current`.
5. Run the report command and check that it prints one tab-separated row, starting with the expiry date.
6. Clean up: delete `security/waivers.json` (and the `security` folder if you created it) unless you want to keep it.

## Common mistakes

- Writing "false positive" or nothing at all as the reason.
- Suppressing a check for the whole repository when only one resource needs it.
- Adding `CODEOWNERS` but never requiring code owner review in the ruleset.
- Setting expiry dates that nothing checks, so they pass silently.
- Renewing an expired waiver without a fresh reason or a review.

## Key terms

- **Exception**: a decision to accept a known finding for a stated reason.
- **Suppression**: an instruction that tells a scanner to skip a finding.
- **Waiver file**: a central file that lists exceptions in one place.
- **Expiry date**: the date after which an exception is no longer valid.
- **Code owner review**: a required approval from the owners listed in `CODEOWNERS` for the changed files.
