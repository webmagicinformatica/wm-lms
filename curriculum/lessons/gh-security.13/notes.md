# Secret scanning alerts in practice: alert types, exclusions, remediation and closing reasons

A developer pastes a cloud access key into a config file, commits it and pushes. A few minutes later an alert appears in the repository's **Security** tab. The alert is only the start. What matters is what you do next, and in which order, and how you record the decision when you close the alert.

## What secret scanning looks for

Secret scanning compares text in your repository against patterns. There are three groups:

- **Provider patterns**: token formats issued by specific services, such as cloud platforms and payment providers. These are the most precise matches.
- **Non-provider patterns**: generic secrets with no single issuer, such as private keys and connection strings. You turn these on as a separate setting.
- **Copilot secret scanning**: uses AI to find generic passwords that no fixed pattern can describe. Plan availability changes, so check the current documentation.

If someone bypasses push protection, an alert is also created, and it records the bypass reason.

## Where scanning looks

Secret scanning does not only read the latest code. It scans:

- the **full Git history** on every branch, so a secret deleted last month is still found
- **issues**: titles, descriptions and comments
- **pull requests**: titles, descriptions and comments
- **discussions** and **wikis**

A token pasted into a bug report is a leak, just like a token in code.

## Partner alerts vs user alerts

| | Partner alert | User alert |
|---|---|---|
| Where it goes | Sent to the provider that issued the secret | Shown in the repository's Security tab |
| When | A partner's secret is found in public content | Secret scanning is enabled on the repository |
| Who acts | The provider decides; some revoke the token automatically | Your team must act |

You may never see a partner alert yourself. Do not rely on one: treat any secret you find as your own problem.

## Excluding paths with secret_scanning.yml

Some folders hold fake secrets on purpose, such as test fixtures or documentation samples. To stop alerts from them, commit a file at `.github/secret_scanning.yml` with a `paths-ignore` list of glob patterns:

```yaml
paths-ignore:
  - "docs/**"
  - "test/fixtures/**"
```

Secret scanning does not raise alerts for matches in these paths. Use it sparingly: a real secret committed to an ignored folder raises no alert either.

## Remediating a leaked secret

Think of a lost house key. You change the lock first. Finding the key later does not make the house safe. A pushed secret works the same way: deleting the file does not help, because the secret is already in history and possibly in someone's clone or fork.

Work in this order:

1. **Revoke** the secret at the provider so it stops working.
2. **Rotate**: create a new credential, store it in a secrets manager, update every app that used the old one, and check the provider's logs for use you don't recognise.
3. **Clean history**, only if your policy needs it, with a tool such as `git filter-repo`. This rewrites history for everyone who has the repository, and it is optional once the secret no longer works.
4. **Close the alert** with a reason and a comment. Removing the secret from the code does not close the alert for you.

## Closing an alert

| Reason | Use it when |
|---|---|
| **Revoked** | The secret no longer works. The right reason for most real leaks. |
| **False positive** | The match is not a secret, for example a random string that looks like a token. |
| **Used in tests** | A test-only value that grants no access. |
| **Won't fix** | You accept the risk and decide not to act. Say why in the comment. |

The reason and comment stay on the alert's timeline. Someone reviewing the alert later, such as an auditor, should be able to see what you decided and why.

## Working with alerts at scale

- **REST API**: list secret scanning alerts for a repository or an organization, and update an alert's state and resolution.
- **Webhooks**: the `secret_scanning_alert` webhook event fires when alerts are created, resolved or reopened, so you can feed them into ticketing or a security information and event management (SIEM) system.
- **Audit log**: the organization audit log records security events such as push protection bypasses. Check the documentation for the exact event names.

With the GitHub CLI (`gh`), using an account that can manage secret scanning alerts:

```bash
gh api "repos/my-org/octo-app/secret-scanning/alerts?state=open" \
  --jq '.[] | {number, secret_type, state}'

gh api --method PATCH repos/my-org/octo-app/secret-scanning/alerts/3 \
  -f state=resolved -f resolution=revoked \
  -f resolution_comment="Revoked and rotated"
```

The first command prints one small JSON object per open alert. The second closes alert 3 with the reason `revoked`. The API resolution values are `false_positive`, `wont_fix`, `revoked` and `used_in_tests`. Check the REST API documentation for the token permissions each call needs.

## Worked example: one alert from detection to closed

1. A developer pushes a config file containing a cloud access key to `octo-app`.
2. Secret scanning opens an alert showing the secret type, the file and the commit.
3. The team revokes the key in the cloud provider's console.
4. They create a new key, store it in their secrets manager and redeploy the services that used it. The provider's logs show no unknown use.
5. Their policy does not require a history rewrite for a revoked key, so they skip it.
6. They close the alert as **Revoked** with the comment "Revoked and rotated; no misuse in provider logs". The timeline shows the detection and the closure.

## Try it

1. Create a public repository named `secret-alerts-demo` with a README.
2. Open **Settings** and the code security page (shown as **Advanced Security** or **Code security**, depending on the current UI). Confirm secret scanning and push protection are enabled. If you see an option for non-provider patterns, turn it on.
3. Choose **Add file > Create new file**, name it `.github/secret_scanning.yml`, paste the `paths-ignore` example above and commit to `main`.
4. Open **Security > Secret scanning**. Look at the open and closed filters. In a new repository the list is empty.
5. In a terminal where `gh` is signed in, run the list command with your own user name in place of `my-org` and `secret-alerts-demo` in place of `octo-app`. You should see no output, because there are no alerts.
6. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- Remediation order: revoke first, then rotate, then clean history only if needed. Deleting the file is never the first step.
- Partner alerts go to the provider and are not shown in your repository; user alerts are.
- Know the four closing reasons: revoked, false positive, used in tests, won't fix. Removing the secret does not close the alert.
- `.github/secret_scanning.yml` with `paths-ignore` excludes paths from alerts.
- Scanning covers full Git history, issues, pull request text, discussions and wikis.

## Key terms

- **Provider pattern**: a match for a token format from a specific service.
- **Non-provider pattern**: a match for a generic secret such as a private key.
- **Partner alert**: an alert sent to the secret's provider, not to the repository.
- **User alert**: an alert shown in the repository's Security tab.
- **Revoke**: make a secret stop working at its provider.
- **Rotate**: replace a secret with a new one everywhere it is used.
