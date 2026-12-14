# Triage and remediation across GHAS: severity, dismissals, APIs and metrics

On a Monday morning, your repository shows forty open security alerts: leaked secrets, vulnerable packages and code scanning findings. You cannot fix them all today. Triage is how you decide which alert comes first and what happens to each one. It also covers how you record each decision so that it still makes sense to an auditor, or to a new teammate, a year from now.

## Why triage matters

Each GitHub Advanced Security (GHAS) feature finds a different kind of problem and describes it in a different way. If you treat every alert as equally urgent, people stop reading them. This is called alert fatigue. Good triage gives you three things:

- the riskiest problems are fixed first
- every closed alert has a clear, honest reason
- you can measure whether your team is getting faster

## Read each feature's signal

| Feature | Main signal | What it tells you |
|---|---|---|
| Dependabot alerts | Severity from the security advisory, based on CVSS | How bad the flaw would be if exploited |
| Code scanning (CodeQL) | Security severity: critical, high, medium or low | How serious the pattern the query found is |
| Secret scanning | Validity: active, inactive or unknown | Whether the secret works right now |

**CVSS**, the Common Vulnerability Scoring System, scores the impact of a vulnerability from 0 to 10.

**Security severity** comes from a score in the CodeQL query's metadata (`@security-severity`). It is separate from the plain severity of error, warning or note, which every code scanning alert also has.

**Validity checks** ask the secret's provider whether the secret still works, where the provider supports it. An active secret can be used by anyone who has it, so it outranks almost everything else.

**EPSS**, the Exploit Prediction Scoring System, answers a different question. Severity tells you how bad a flaw would be. EPSS estimates how likely it is to be exploited soon. GitHub shows the EPSS score for many advisories. For where you can sort or filter by it, check the current GitHub Docs.

A practical order:

1. Active secrets.
2. Critical and high Dependabot alerts with a high EPSS score, in code you deploy.
3. Critical and high code scanning alerts on the default branch.
4. Everything else, in batches.

## Fix, dismiss or accept the risk

Every alert ends in one of three decisions:

- **Fix**: change the code, update the package or revoke the secret. Code scanning and Dependabot alerts close as fixed when a later scan or the updated manifest no longer shows the problem. For a secret, you close the alert as revoked.
- **Dismiss**: the alert is wrong or does not apply. Examples are a false positive, or code that only runs in tests.
- **Accept the risk**: the problem is real, but you decide not to fix it now. This is a business decision, so someone with authority should own it.

Whichever you choose, record a reason and a short comment. Next year an auditor or a new teammate will read it, and you may not be there to explain.

## Dismissal reasons per feature

| Feature | Reasons you can choose |
|---|---|
| Code scanning | False positive, Used in tests, Won't fix |
| Dependabot | A fix has already been started, Risk is tolerable to this project, Vulnerable code is not actually used, This alert is inaccurate or incorrect, No bandwidth to fix this |
| Secret scanning (close) | Revoked, False positive, Used in tests, Won't fix |

Choose the honest reason. A risk you accepted but labelled as a false positive looks like a scanner error, and no one will review it again.

## Working with alerts through the API

The REST API has endpoints to list and update alerts for each feature. The `gh api` command in the GitHub CLI calls them with your login:

```bash
gh api --paginate "repos/my-org/octo-app/dependabot/alerts?state=open&severity=critical,high" \
  --jq '.[] | [.number, .security_advisory.severity, .dependency.package.name] | @csv'

gh api --paginate "repos/my-org/octo-app/code-scanning/alerts?state=open&severity=high" \
  --jq '.[] | [.number, .rule.id, .rule.security_severity_level] | @csv'

gh api --paginate "repos/my-org/octo-app/secret-scanning/alerts?state=open" \
  --jq '.[] | [.number, .secret_type, .validity] | @csv'
```

Each command prints one CSV row per alert. `--paginate` fetches every page when there are more alerts than fit on one page.

To dismiss a code scanning alert with a reason and a comment, send a PATCH request:

```bash
gh api --method PATCH repos/my-org/octo-app/code-scanning/alerts/7 \
  -f state=dismissed -f dismissed_reason="used in tests" \
  -f dismissed_comment="Test fixture only, never deployed"
```

The reason and the comment appear on the alert, exactly as if you had used the web page. You need write access to the repository to dismiss alerts.

## Webhooks and exporting to a SIEM

Polling the API works well for reports. For events as they happen, use webhooks. There are separate events for each feature: `code_scanning_alert`, `dependabot_alert` and `secret_scanning_alert`.

A small service or an integration can forward these events to a **SIEM** (security information and event management system). This is the tool your security team already watches. For ready-made integrations, check the current GitHub Docs.

## Remediation metrics

- **Mean time to remediate (MTTR)**: the average time from an alert opening to it being fixed.
- **Age of open alerts**: how many alerts have been open for a long time.
- **Dismissal share**: how many alerts close by dismissal instead of a fix.

Read these numbers together. If fix time falls while dismissals rise, alerts may be getting hidden instead of fixed. Security overview shows some of these numbers across an organization.

## Worked example: three alerts

1. **A cloud access token that secret scanning reports as active.** It goes first. Revoke the token at the provider, issue a new one, update whatever used it, then close the alert as revoked.
2. **A critical Dependabot alert with a high EPSS score in a direct dependency.** Merge the security update pull request. The alert closes as fixed.
3. **A high CodeQL alert in a test fixture that never ships.** Dismiss it as used in tests, with a comment that says why.

## Try it

1. Open a repository you own with Dependabot alerts, code scanning and secret scanning turned on.
2. Go to the **Security** tab. In each alert list, use the filter bar to show only open, critical and high alerts.
3. In a terminal, check your login with `gh auth status`. Run the three list commands above with your own owner and repository name. If you get a 403 or 404 error, run `gh auth refresh -s security_events` and try again.
4. Pick one code scanning alert in test-only code. Dismiss it with the PATCH command, then open the alert in the web UI and read the reason and comment.
5. Clean up: if you dismissed the alert only for practice, reopen it with `gh api --method PATCH repos/OWNER/REPO/code-scanning/alerts/NUMBER -f state=open`.

## Exam tips

- Know the dismissal reasons for each feature. Dependabot has the longest list, and secret scanning alerts are closed, with revoked as one of the reasons.
- An active secret is the top priority. Revoke and rotate it before you clean history or close the alert.
- Do not confuse a code scanning alert's severity (error, warning, note) with its security severity (critical, high, medium, low).
- Severity measures impact. EPSS measures how likely an exploit is. Questions about priority may need both.
- Fixed alerts close automatically when the problem disappears. You do not choose fixed as a dismissal reason.

## Key terms

- **Triage**: deciding the order and the outcome for each alert.
- **CVSS**: a 0 to 10 score for the impact of a vulnerability.
- **EPSS**: an estimate of how likely a vulnerability is to be exploited soon.
- **Security severity**: the critical-to-low rating on a code scanning alert.
- **Validity check**: a check with the provider of whether a secret still works.
- **Dismissal reason**: the recorded explanation for closing an alert without a fix.
- **SIEM**: a system that collects and analyses security events.
- **MTTR**: mean time to remediate.
