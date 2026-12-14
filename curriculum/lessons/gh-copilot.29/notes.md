# Measuring Copilot's impact: usage metrics and the metrics API

Your organization has had GitHub Copilot seats for a few months. A manager asks a fair question: is it helping? You could open a dashboard and read out one number. But which number should you use, and what does it really show?

Copilot usage metrics answer questions about **adoption**: who uses Copilot, how often and which features. They don't directly answer questions about **impact**: whether your team ships better software, sooner. Knowing the difference is the most important skill here.

## What usage metrics are

Usage metrics are aggregated numbers that GitHub builds from Copilot activity in an organization or enterprise. Editors and GitHub.com record usage events, such as a suggestion shown, a suggestion accepted or a chat message sent. GitHub turns these events into daily counts and totals, with breakdowns by feature, editor, language and model.

The reports hold numbers, not the text of prompts or code. Some details change often, so check the GitHub Docs pages on Copilot usage metrics for the current rules on:

- which roles can view the data (owners and admins, and in some cases custom roles)
- how editor telemetry affects what is counted
- whether data for very small groups is hidden to protect individual privacy

## Where to find them

### The usage metrics dashboard

GitHub shows Copilot usage in the web interface for enterprises and organizations, in the insights area. It charts active and engaged users, feature adoption, completion acceptance and chat use. The exact location and the charts available have changed over time, and some views started in preview, so follow the current documentation.

### The Copilot metrics REST API

The REST API returns similar data as JSON, so you can store it, chart it over months and join it with your own delivery data. There are endpoints at organization, team and enterprise level:

```text
GET /orgs/{org}/copilot/metrics
GET /orgs/{org}/team/{team_slug}/copilot/metrics
GET /enterprises/{enterprise}/copilot/metrics
```

Each returns a list with one entry per day. To call them you need a suitable role (for example organization owner), a token with a scope the docs list, and a Copilot policy that allows metrics API access. GitHub has also been adding newer, report-style metrics endpoints, so check the REST API documentation for the endpoints to build on.

A related endpoint, `GET /orgs/{org}/copilot/billing/seats`, lists assigned seats with each user's last activity. It helps you find seats nobody uses.

## The key numbers

| Metric | What it counts | Watch out for |
|---|---|---|
| Active users | People with any Copilot activity on a day, even just receiving a suggestion | Includes passive use |
| Engaged users | People who used a feature, for example accepted a suggestion or sent a chat prompt | Stricter, usually lower |
| Acceptance rate | Accepted suggestions divided by suggestions shown | Code completions only |
| Chat usage | Users and requests for Copilot Chat, by surface | Volume, not value |

Example: if 100 suggestions are shown and 30 are accepted, the acceptance rate is 30%.

## Why acceptance rate is not a productivity measure

Acceptance rate is easy to report, so it often becomes the headline. It is a signal about how relevant completions are, but it is not a productivity measure:

- An accepted suggestion may be edited heavily or deleted a minute later. It still counts as accepted.
- A team writing lots of boilerplate may accept short, trivial suggestions all day.
- A team that reviews carefully may reject more, and that can be the right behaviour.
- It ignores work done in chat, edit mode and agent mode. A falling rate might only mean people moved to chat.

## Pairing metrics with outcomes and surveys

Usage metrics tell you about adoption. To judge impact, pair them with:

- **Team outcomes** your team already trusts, such as lead time for changes, pull request review time and how often changes fail.
- **Developer surveys**: short, regular questions about focus, satisfaction and time saved. They catch what no dashboard can.

Good habits:

- Measure a baseline before a rollout, then compare.
- Look at trends over weeks, not single days.
- Use the numbers to plan training and enablement, never to rank individual developers.

## Worked example

You are an owner of `my-org` and want a quick look at the last day of data from a terminal, using the GitHub CLI:

```bash
gh api /orgs/my-org/copilot/metrics \
  --jq '.[-1] | {total_active_users, total_engaged_users}'
```

The `--jq` filter keeps the last entry in the list and only two fields. You see a small JSON object with those two fields, for example 12 active users and 9 engaged users: twelve people had some Copilot activity that day, and nine engaged with a feature. Each daily entry also holds sections for IDE completions, IDE chat, chat on GitHub.com and pull request features, broken down by editor, model and language.

One useful reading: if active users are far above engaged users, many people have Copilot turned on but rarely use it. That points to training or enablement, not to a problem with the tool.

## Try it

You need to be an owner of an organization with Copilot Business or Copilot Enterprise and some active users.

1. In your organization's Copilot policies, confirm that Copilot metrics API access is allowed.
2. Open the Copilot usage view in your organization's insights. Note active users, engaged users and acceptance rate.
3. In a terminal, run `gh auth status` to confirm the GitHub CLI is signed in to the right account.
4. Run the worked example command with your organization name. If you get a 403 or 404 error, check your role, the policy and the token scopes listed in the docs.
5. List completions by language for the last day:

```bash
gh api /orgs/my-org/copilot/metrics \
  --jq '.[-1].copilot_ide_code_completions.editors[]?.models[]?.languages[]? | {name, total_code_suggestions, total_code_acceptances}'
```

Each object shows a language with the suggestions shown and accepted. Divide acceptances by suggestions to get that language's acceptance rate.

6. Write down one team outcome you would track alongside these numbers.
7. Clean up: you only read data, so there is nothing to remove.

## Exam tips

- Usage metrics come from two places: the dashboard in the web interface and the Copilot metrics REST API, with organization, team and enterprise endpoints.
- Know active versus engaged users: active includes passive activity such as receiving a suggestion; engaged means a feature was actually used.
- Acceptance rate is accepted suggestions divided by suggestions shown. In scenario questions, it is not a productivity measure; the best answer usually pairs metrics with team outcomes and developer surveys.
- Metrics are aggregated counts, not the content of prompts or code, and API access depends on role and a Copilot policy.
- The seat list shows each user's last activity, which helps you find unused seats.

## Key terms

- **Active user**: someone with any Copilot activity on a given day.
- **Engaged user**: someone who used a Copilot feature, such as accepting a suggestion or sending a chat prompt.
- **Acceptance rate**: accepted code suggestions divided by suggestions shown.
- **Copilot metrics API**: REST endpoints that return daily Copilot usage data as JSON.
- **Outcome measure**: a number about delivered results, such as lead time for changes or how often changes fail.
