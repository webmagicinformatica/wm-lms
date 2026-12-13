# Monitoring and auditing Actions

A deploy workflow ran late last night, and nobody on the team expected it. Your lead asks two short questions: who changed this workflow, and what exactly ran? GitHub records the answers, but not in one place. If you know where each answer lives, you can go straight to it.

## What it is and why it matters

Monitoring and auditing Actions means answering questions about change, activity, cost and health. Each question has its own place to look:

| Question | Where to look |
|---|---|
| Who edited the workflow file, and what changed? | The file's commit history |
| Who changed Actions settings, secrets, runners or policies? | The audit log |
| What ran, when, from which event and commit? | The run history, plus `workflows` events in the audit log |
| How many minutes and how much storage are we using? | Usage reports in billing |
| Which workflows are slow, wait long in the queue, or fail often? | Actions performance metrics |

The key idea is that a workflow file is code. Edits to it are commits, not audit log events. The things around the file, such as settings, secrets, runners and runs, are recorded as events.

## The audit log

For an organization, open **Settings > Archive > Logs > Audit log**. Organization owners can see it. An enterprise has its own audit log in the enterprise settings, which covers its organizations.

Each entry is one event. It records the action name, the actor who did it, the repository (when there is one), the time and some extra details. Events that matter for Actions include:

- **The `workflows` category**: workflow runs created, completed, re-run, cancelled or deleted; workflows enabled or disabled; and deployment jobs approved or rejected through a protected environment.
- **Secrets**: for example `org.create_actions_secret`, `org.update_actions_secret` and `repo.create_actions_secret`. The event says that a secret changed, never what its value is.
- **Runners**: for example `org.register_self_hosted_runner`, `org.remove_self_hosted_runner` and changes to runner groups.
- **Policies and settings**: changes to which actions are allowed, and other Actions settings.

Event names change over time, so check the documentation page on audit log events for your organization for the current list.

You narrow the list with **qualifiers** in the search box: `action:`, `actor:`, `repo:`, and `created:` with a date or date range. For example:

```text
action:workflows repo:my-org/octo-app
action:org.update_actions_secret
```

You can export the results as JSON or CSV. On GitHub Enterprise Cloud you can also read the audit log through the REST API and stream it to an external system, such as a security monitoring tool. Plan availability and how long events are kept can change, so check the current documentation.

## Workflow file history

A workflow is a YAML file under `.github/workflows/`, so you use normal code history to see who changed it:

- In the web UI, open the file and select **History**, or use **Blame** to see who last changed each line.
- In a clone, run `git log` with `--follow` and `-p`. It lists every commit that touched the file, with the author and the exact diff.
- The pull request that merged the change shows who reviewed it.

Anyone who can read the repository can read its history, while the audit log is for organization owners. To control who can change workflow files, protect them like other important code, for example with rulesets that require review on the default branch.

## Run history: what ran

The **Actions** tab lists every run. You can filter by workflow, event, status, branch or actor. Each run page shows the triggering event, who triggered it and the commit it ran on. The `gh` CLI gives the same data in a form that suits scripts:

```bash
gh run list --workflow deploy.yml --json event,headSha,conclusion
```

## Usage reports

For cost, open **Settings > Billing and licensing > Usage** in your organization or personal account. Filter to Actions and group by repository to see where minutes and storage go. You can download the report and open it in a spreadsheet.

Remember that public repositories on standard GitHub-hosted runners are free, private repositories use included minutes, and Windows and macOS runners use minutes faster than Linux. The billing pages change from time to time, so check the current billing documentation for the exact layout.

## Actions performance metrics

The organization **Insights** tab can show **Actions usage metrics** and **Actions performance metrics**, depending on your plan. Organization owners, and people given a role that allows viewing Actions metrics, can open them.

Performance metrics show average run time, average queue time and failure rate, broken down by workflow, job, repository and runner type. Read them like this:

- A long **queue time** points to too few runners for the demand.
- A high **failure rate** points to flaky tests or a broken step.
- A long **run time** points to missing caches or a matrix that is too wide.

## Worked example

A deploy workflow in `my-org/octo-app` ran late at night. You trace it in three steps.

1. **Audit log**: search `action:workflows repo:my-org/octo-app`. You see when the run was created and, because the job used a protected environment, who approved the deployment. You also search `action:org.update_actions_secret` to check whether a secret changed.
2. **File history**: run `git log` on the workflow file. You find a commit that added a manual `workflow_dispatch` trigger to the deploy workflow.
3. **Run history**: `gh run list` shows each run's event, the commit SHA it ran on and its result.

```text
# Audit log search box
action:workflows repo:my-org/octo-app
action:org.update_actions_secret
```

```bash
git log --follow -p -- .github/workflows/deploy.yml
gh run list --workflow deploy.yml --json event,headSha,conclusion
```

Now you can say who changed the workflow and what ran.

## Try it

You need a free organization that you own, and a repository in it with a workflow that has a `workflow_dispatch` trigger.

1. In the repository, open **Settings > Secrets and variables > Actions** and select **New repository secret**. Name: `AUDIT_DEMO`. Secret: `test`. Select **Add secret**.
2. Open the **Actions** tab, pick the workflow and select **Run workflow**.
3. Open the organization's **Settings > Archive > Logs > Audit log**. Search `action:repo.create_actions_secret`. You should see your event with your username and no secret value.
4. Search `action:workflows` and find the events for your run.
5. In the repository, open the workflow file and select **History** to see who changed it and when.
6. Open **Settings > Billing and licensing > Usage** and filter to Actions.
7. Open the organization's **Insights** tab and look for the Actions metrics views, if your plan shows them.
8. Clean up: delete the `AUDIT_DEMO` secret from **Settings > Secrets and variables > Actions**.

## Exam tips

- "Who changed a secret, a runner or an Actions policy" is an **audit log** question. "Who edited the workflow YAML" is a **commit history** question.
- The `workflows` audit log category records run activity, including approvals and rejections of deployments to protected environments.
- Audit log events never show secret values, only that a secret was created, updated or removed.
- Minutes and storage per repository come from **usage reports**. Queue time and failure rate come from **Actions performance metrics**.
- On GitHub Enterprise Cloud the audit log can also be read through the REST API and streamed to an external system; check the docs for current details.

## Key terms

- **Audit log**: a record of events in an organization or enterprise, each with an action, actor, repository and time.
- **Qualifier**: a search filter such as `action:`, `actor:`, `repo:` or `created:`.
- **`workflows` category**: the group of audit log events about workflow runs and deployment approvals.
- **Usage report**: the billing view of minutes and storage, which you can filter and download.
- **Queue time**: how long a job waits before a runner picks it up.
- **Failure rate**: the share of runs or jobs that end in failure.
