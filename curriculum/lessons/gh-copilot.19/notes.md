# Copilot coding agent: assign an issue, review the pull request

Picture a list of small, clear issues: a missing test, an outdated README section, a simple endpoint that nobody has had time to add. Each one is easy to describe, but each one still takes time to do. The Copilot coding agent lets you assign an issue like this to Copilot and come back later to a draft pull request. You stay the reviewer, and you decide what merges.

## What the coding agent is

The coding agent is an autonomous helper. It works in the background on GitHub, not inside your editor. You give it a task. It plans the work, edits code and runs commands such as your tests. Then it delivers the result as a pull request.

It is different from agent mode in your IDE:

| | Agent mode in the IDE | Copilot coding agent |
|---|---|---|
| Where it runs | Your editor, on your machine or in a Codespace | A temporary environment powered by GitHub Actions |
| How you follow it | You watch each step and approve commands | You review the pull request at the end |
| What you get | Changes in your working files | Commits on a `copilot/` branch and a draft pull request |

The agent works best on well-scoped tasks: bug fixes, extra tests, documentation updates, small features and tidy-up work. A good issue states the problem, the acceptance criteria (the checks that prove the work is done) and, where it helps, the files involved.

## How a task flows

1. **Start the task.** Assign an issue to Copilot from the issue's **Assignees** list, as you would assign a colleague. You can also start a task from Copilot Chat or the agents page on GitHub.com.
2. **Copilot picks it up.** It reacts to the issue with an eyes emoji. Then it starts a session in a temporary development environment powered by GitHub Actions.
3. **It works on its own branch.** It creates a branch whose name starts with `copilot/` and pushes commits there as it works.
4. **It opens a draft pull request** early and keeps the description up to date. The **View session** link opens the session log, which shows each step it took and why.
5. **It requests your review** when it finishes. Nothing has reached your main branch at this point.

## The agent's environment and copilot-setup-steps.yml

The agent can explore your repository and work out what it needs. It works faster, and more reliably, when your tools are already installed. You prepare its environment with a workflow file at `.github/workflows/copilot-setup-steps.yml`.

- The file must contain one job named `copilot-setup-steps`. The agent does not use a job with any other name.
- The job's steps run before the agent begins its work.
- The file must be on your default branch for the agent to use it.
- Keep `permissions` small. Reading the repository contents is usually enough.

For a Python project, the file can look like this:

```yaml
name: Copilot Setup Steps
on: workflow_dispatch

jobs:
  copilot-setup-steps:
    runs-on: ubuntu-latest
    permissions:
      contents: read

    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v6
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
```

The steps check out the code, set up Python and install the dependencies, so the agent can run your tests from its first minute. The `workflow_dispatch` trigger lets you run the file yourself from the **Actions** tab to confirm the steps succeed. For other supported keys, such as the runner type, check the official documentation.

## Safeguards: firewall, branches and approvals

Because the agent works on its own, GitHub surrounds it with safeguards:

- **Firewall.** A built-in firewall limits what the agent can reach on the internet. Administrators can adjust the allowlist in the repository's coding agent settings when a task really needs another site.
- **Limited permissions.** The agent can push only to branches that start with `copilot/`. It never pushes straight to your main branch.
- **Workflow approval.** By default, GitHub Actions workflows on its pull requests do not run until someone with write access selects **Approve and run workflows**. A workflow run executes the changed code, so read the changes first. Check the documentation for the current settings.
- **No self-approval.** Copilot cannot approve or merge its own pull request. When the repository requires approvals, the developer who asked Copilot for the work cannot approve that pull request either. Another person must review it.
- **Traceability.** The agent's commits are co-authored by the developer who assigned the task, so the history shows who asked for each change.

## Steering and reviewing the pull request

If the pull request is not right, you do not need to rewrite it yourself:

- Leave a comment that mentions `@copilot`. The agent starts a new session to make the change.
- For several changes, use **Start a review** and submit your comments together, so the agent works on them in one session.
- The agent only acts on comments from people with write access to the repository.

Then review it like any colleague's pull request: read the diff, run the tests and check that the acceptance criteria are met.

## Plans, policies and premium requests

- The coding agent needs a paid Copilot plan. Copilot Free does not include it. Check the current plans page for the list.
- In Copilot Business and Copilot Enterprise, an administrator must turn on the coding agent policy before members can use it.
- Each session uses premium requests from your allowance, and it runs on GitHub Actions minutes. Check the current documentation and pricing page for how much.

## Worked example

You write this issue in a repository you own:

```markdown
Title: Add a health check endpoint

Add GET /health that returns {"status": "ok"} with status code 200.

Acceptance criteria:
- A test covers the new endpoint
- All existing tests still pass
- The README lists the endpoint
```

You assign it to Copilot. It reacts with an eyes emoji, creates a `copilot/` branch and opens a draft pull request. The session log shows it reading the routes, adding the endpoint and a test, and running the tests. When it requests your review, you leave one comment mentioning `@copilot` to ask for a clearer test name. After its next session, you approve the workflow runs, check the results, and a teammate approves the merge.

## Try it

You need a paid Copilot plan that includes the coding agent. Each session uses premium requests and GitHub Actions minutes, so check your allowance first.

1. Choose a small repository you own, such as a test repository or a fork.
2. Optional: add `.github/workflows/copilot-setup-steps.yml` to the default branch and run it from the **Actions** tab.
3. Create an issue with a clear goal and acceptance criteria, like the worked example.
4. In the issue's **Assignees** list, select **Copilot**. Wait for the eyes reaction and the draft pull request.
5. Open the pull request and select **View session** to read the session log.
6. Leave a comment that mentions `@copilot` with one small change request.
7. Read the diff, then approve the workflow runs if you are happy with the changes.
8. Clean up: close the pull request, delete its `copilot/` branch and close the issue, unless you want to keep the work.

## Exam tips

- The agent runs in a temporary GitHub Actions environment, not on your machine. `copilot-setup-steps.yml` prepares that environment, and its job must be named `copilot-setup-steps`.
- It pushes only to `copilot/` branches and opens a draft pull request. It cannot approve or merge its own work.
- When approvals are required, the person who assigned the task cannot approve the pull request. Another reviewer must.
- Workflows on its pull requests wait for approval from someone with write access.
- Business and Enterprise need the coding agent policy enabled. Sessions use premium requests and Actions minutes.

## Key terms

- **Copilot coding agent**: a Copilot feature that works on a task in the background on GitHub and returns a pull request.
- **Session log**: the record of each step the agent took, opened from **View session**.
- **copilot-setup-steps.yml**: a workflow file that installs tools before the agent starts.
- **Firewall allowlist**: the sites the agent may reach on the internet.
- **Premium request**: a unit of usage counted against your Copilot plan's allowance.
