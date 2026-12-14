# Managing Copilot for an organization: seats, policies and feature access

Your company has bought GitHub Copilot for its developers. Someone now has to decide three things: who gets it, which features they may use, and who pays. These are the three admin jobs for Copilot in an organization:

- **Seats**: a seat is the licence that lets one person use Copilot through the organization.
- **Policies**: settings that turn individual Copilot features on or off for the people with seats.
- **Billing**: the organization pays for assigned seats and for any extra premium requests it allows.

Organization owners do this work. In larger companies, enterprise owners also take part.

## Copilot Business and Copilot Enterprise

Organizations buy Copilot as one of two plans.

| | Copilot Business | Copilot Enterprise |
|---|---|---|
| Who can buy it | Organizations, including those on GitHub Free and GitHub Team | Enterprises on GitHub Enterprise Cloud |
| Features | Completions, chat, agent mode and the admin controls | Everything in Business, plus more Copilot features on GitHub.com |
| Premium requests | A monthly allowance per seat | A larger monthly allowance per seat |
| Price | Check the current pricing page | Check the current pricing page |

Both plans give you seat management, policies and content exclusions, and GitHub does not train its models on your organization's code. The feature list changes often, so check the current plans page before you choose.

## Assigning seats

In the web interface, open your organization, then **Settings**. In the left sidebar, under **Code, planning, and automation**, select **Copilot**, then **Access**. Menu names change from time to time, so check the docs if yours look different.

You can give access to:

- **All members** of the organization, or
- **Selected teams and members**.

Assigning a **team** is usually the tidier choice. When someone joins the team, they get a seat automatically. When they leave it, their seat is marked for cancellation.

Removing a seat does not cut access at once. The seat is marked as **pending cancellation**. Check the documentation for exactly when access and billing stop.

Depending on how an enterprise is set up, enterprise owners may also assign licences. Check the enterprise documentation for your setup.

The same actions are available through the **REST API**, which helps when you manage many organizations or want seat changes in a script:

| Task | Endpoint |
|---|---|
| Add teams | `POST /orgs/{org}/copilot/billing/selected_teams` |
| Add users | `POST /orgs/{org}/copilot/billing/selected_users` |
| Remove teams or users | `DELETE` on the same two endpoints |
| List seats | `GET /orgs/{org}/copilot/billing/seats` |

## Enterprise policies vs organization policies

When organizations belong to an enterprise account, policies are set at two levels. For each policy, an enterprise owner can:

- turn the feature **on everywhere**,
- turn it **off everywhere**, or
- **leave the choice** to each organization.

Only when the enterprise leaves it open can an organization owner set the policy for its own members. If the enterprise has set a policy, **the enterprise wins**: the organization sees the setting locked and cannot change it. The labels on these choices have changed over time, so learn the meaning rather than the button name.

## Policies that control features

On **Settings > Copilot > Policies**, each feature has its own setting. The main groups are:

- **Chat surfaces**: Copilot Chat in the IDE, Copilot on GitHub.com, GitHub Mobile and the command line.
- **Copilot coding agent**: works on issues and opens pull requests.
- **Copilot code review**: Copilot as a reviewer on pull requests.
- **MCP servers**: whether agent mode may use Model Context Protocol servers, which give Copilot extra tools.
- **Preview features** and **suggestions matching public code**.

A separate **Models** page lists the AI models. There you enable the models members may choose in the model picker.

Some features may stay off until an admin turns them on. Check the current defaults before you tell your team a feature is ready.

## Billing for seats and premium requests

- **Seats**: the organization pays for each assigned seat, whether or not the person uses Copilot that month. Review seat activity regularly and remove seats nobody uses.
- **Premium requests**: some requests, such as those that use more capable models or the coding agent, count as premium requests. Each seat includes a monthly allowance.
- **Going over the allowance** costs extra. Admins decide whether to allow it, usually by setting a **budget**. Check the current pricing page for the numbers.

## Worked example: seats from the command line

An organization called `my-org` wants every member of `platform-team` to have Copilot, plus one developer, `octo-dev`, who is not in that team. Access must be set to selected teams and members for these calls to work.

```bash
# One-time: give the GitHub CLI permission to manage Copilot seats
gh auth refresh -h github.com -s manage_billing:copilot

# Give every member of platform-team a seat
gh api --method POST /orgs/my-org/copilot/billing/selected_teams \
  -f 'selected_teams[]=platform-team'

# Add one person who is not in that team
gh api --method POST /orgs/my-org/copilot/billing/selected_users \
  -f 'selected_usernames[]=octo-dev'

# List seats and when each was last used
gh api /orgs/my-org/copilot/billing/seats --paginate \
  --jq '.seats[] | [.assignee.login, .last_activity_at] | @tsv'
```

The two `POST` calls each return a small JSON object with a `seats_created` count. The last command prints one line per seat: the username, then the time it was last used. An empty time means the person has never used Copilot, so that seat is a good one to review. If a call returns an error, check that you are an organization owner and that access is set to selected teams and members.

## Try it

You need an organization where you are an owner and that has Copilot Business or a trial. Assigning a seat can cost money; on a trial, read the trial terms first.

1. On github.com, open your organization and select **Settings**.
2. In the sidebar, under **Code, planning, and automation**, select **Copilot > Policies**. Read each policy and note any that are locked by an enterprise.
3. Open **Models** and note which models are enabled.
4. Open **Access**, choose selected teams and members, and add yourself.
5. Optionally, run the seat list command above with your organization name and confirm your seat appears.
6. Clean up: remove your seat if you do not need it, and set back any policy you changed.

## Exam tips

- If an enterprise sets a policy, the organization cannot override it. Only a policy left open by the enterprise can be set by the organization.
- Copilot Enterprise needs GitHub Enterprise Cloud; Copilot Business is available to organizations.
- Seats can go to whole teams; new team members then get a seat automatically.
- Seat management is available in the web settings and through the REST API `copilot/billing` endpoints.
- An assigned seat is billed even if unused; premium requests beyond the allowance cost extra only if admins allow it.

## Key terms

- **Seat**: the licence that lets one person use Copilot through an organization.
- **Policy**: an admin setting that turns a Copilot feature on or off for members.
- **Enterprise owner**: an admin of an enterprise account, whose policies apply to every organization in it.
- **Premium request**: a request that uses more capable models or features such as the coding agent, counted against a monthly allowance.
- **Budget**: a spending limit admins set for usage beyond the included allowance.
