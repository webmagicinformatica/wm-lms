# Measuring a DevSecOps program: coverage, fix time and security champions

Your manager asks a simple question: are we more secure than we were six months ago? You have scanners, gates and dashboards full of alerts, but no clear answer. A small set of well-chosen metrics can give you one. A metric is a number you track over time to see whether something is getting better or worse.

## Why measure at all

Scanners produce a lot of data. Most of it does not tell you whether the program is working. A good DevSecOps metric answers a question that someone will act on. If nobody would change anything when the number moves, stop tracking it.

Keep the list short. Four measures cover most of what matters:

| Measure | The question it answers | Where the data comes from |
|---|---|---|
| Coverage | Are the controls switched on in every repository? | Security overview, workflow files, zizmor |
| Fix time by severity | How long do serious findings stay open? | Code scanning, Dependabot and secret scanning alerts |
| Escaped findings | What reached production that the pipeline should have caught? | Penetration tests, bug bounty reports, runtime and posture alerts |
| Security champions | Does each team have someone who owns security questions? | A simple list per team |

## Coverage: are the controls switched on

Start with coverage, because a scanner you never enabled finds nothing. Coverage is the share of repositories that have a control in place. Useful controls to count:

- **Scanning**: code scanning, secret scanning with push protection, and Dependabot alerts.
- **Pinning**: third-party actions pinned to a full commit SHA instead of a tag.
- **OIDC**: cloud deploys that use OpenID Connect federation instead of stored cloud keys.

In GitHub, security overview shows feature coverage across an organization, where your plan includes it (check the current GitHub documentation for availability). For pinning, a zizmor run reports every unpinned action. For OIDC, look for workflows that still read long-lived cloud keys from secrets.

Coverage is usually the easiest number to move, so it is where a new program often starts.

## Fix time by severity

Coverage tells you the controls exist. Fix time tells you whether anyone acts on what they find.

**Mean time to remediate** (MTTR) is the average time from when a finding is opened to when it is fixed. Measure it separately for each severity: critical, high, medium and low. One combined number hides the fact that a critical alert waited for weeks while many low ones were closed quickly.

One alert left open for a year can pull an average a long way. Many teams also report the **median**, the middle value, which one outlier cannot move much.

Compare each severity with the target your organization has agreed, and watch the trend from month to month. A single number on its own says little.

## Escaped findings

An **escaped finding** is a problem found in production that a pipeline control should have caught earlier. It might come from a penetration test, a bug bounty report, a runtime alert from a tool such as Falco, or a cloud posture finding.

For each one, ask which stage should have stopped it, then add or tune that control. Over time the count should fall. A rising count is not always bad news at first: it can mean your detection got better, so read it next to coverage.

## Security champions

Numbers alone do not change how teams work. A **security champion** is a developer in each team who gives part of their time to security. Champions answer first questions, review risky changes, and bring lessons back from the security team. Track how many teams have a champion, and whether those champions have the time to do the role.

## Reporting without blaming

How you report decides whether people trust the numbers.

- Show **trends per team** over time, not league tables that rank teams against each other.
- Talk about systems and controls, not about who made a mistake.
- Watch for gaming. When a number becomes a target, people find ways to move it. If open alerts fall because people dismiss them as false positives, the program is not improving. Track dismissals and their reasons as well.

## Worked example: fix time for one repository

The GitHub CLI can read the code scanning API. This command lists every fixed alert in one repository and prints its security severity and the number of whole days it took to fix:

```bash
gh api "repos/my-org/octo-app/code-scanning/alerts?state=fixed&per_page=100" \
  --paginate \
  --jq '.[] | [.rule.security_severity_level, (((.fixed_at | fromdateiso8601) - (.created_at | fromdateiso8601)) / 86400 | floor)] | @tsv'
```

Each output line is one alert: a severity such as `high` or `critical`, a tab, and the days to fix. Alerts from rules without a security severity print an empty first column. Group the lines by severity and you have fix time per severity for that repository. Run the same command across your repositories on a schedule, store the results, and you have a trend.

## Try it

1. Open your fork of the sample app on GitHub and go to **Settings > Code security**. Write down which of code scanning, secret scanning, push protection and Dependabot alerts are on.
2. Open each file in `.github/workflows/` and count the `uses:` lines that point to a tag instead of a full commit SHA.
3. In a local terminal with the GitHub CLI installed, run `gh auth login` and sign in with your account.
4. Run the command from the worked example, replacing `my-org/octo-app` with your user name and fork name. If no alerts have been fixed yet, the output is empty; that is a valid baseline.
5. Create a file `METRICS.md` in your fork with three lines: features enabled, unpinned actions, and fix days per severity, each with today's date.
6. Clean up: nothing was created in any cloud account. Keep `METRICS.md` as your baseline, or delete it if you do not want it.

## Common mistakes

- Tracking activity, such as the number of scans run, instead of outcomes such as coverage and fix time.
- Reporting one fix time for all severities, which hides slow critical fixes.
- Ranking teams in public, which teaches people to hide findings.
- Celebrating a falling alert count without checking how many alerts were dismissed, and why.
- Treating an escaped finding as one bug to fix instead of a missing control to add.

## Key terms

- **Coverage**: the share of repositories where a security control is in place.
- **Mean time to remediate (MTTR)**: the average time from a finding being opened to being fixed.
- **Median**: the middle value of a sorted list; less affected by outliers than the mean.
- **Escaped finding**: a problem found in production that an earlier control should have caught.
- **Security champion**: a developer in a team who gives part of their time to security.
- **Blameless reporting**: sharing results as trends about systems, not as judgements on people.
