# Lab: Write an issue and hand it to the Copilot coding agent

**Goal**

You write a well-scoped issue with clear acceptance criteria, then assign it to the Copilot coding agent. You read the agent's session log and leave one review comment on its draft pull request.

**Where and cost**

- **Environment:** the GitHub web UI on your fork of the sample app.
- **Time:** about 12 minutes, plus the time the coding agent takes to work.
- **Cost:** creating an issue is free. The coding agent depends on your plan, so check the current plans comparison page in the GitHub Copilot documentation. If your plan does not include it, create the issue and read through the agent steps without doing them.

> **Cost warning:** the coding agent runs on GitHub Actions and uses premium requests. On a paid plan, both count against your monthly allowances. If you have set a spending budget above zero, going over an allowance can cost money. Check **Settings > Billing and licensing** before you assign the issue.

**Before you start**

Continue on your fork from **Lab: Chat on your fork, a pull request summary and a Copilot review**. Then prepare the fork:

1. Turn on Issues for your fork. Forks have Issues switched off by default.
   - Go to the fork's **Settings** tab.
   - Open **General** and scroll to **Features**.
   - Tick **Issues**.
2. If you plan to try the coding agent, open the fork's **Actions** tab. If GitHub asks, click the button to enable workflows on the fork. The coding agent's environment runs on GitHub Actions.

## Create a well-scoped issue

1. Open the fork's **Issues** tab and click **New issue**.
2. **Title:** `Add a health check endpoint`
3. **Description:**

   ```markdown
   ## Goal
   Add an endpoint that monitoring tools can call to check that the API is running.

   ## Acceptance criteria
   - `GET /health` returns HTTP status 200
   - The response body is the JSON `{"status": "ok"}`
   - The endpoint needs no authentication and does not touch the to-do data
   - A pytest test covers the endpoint
   - The README lists the new endpoint
   ```

4. Click **Create**.

**CLI fallback** (from the repository folder, with your fork set as the default repository with `gh repo set-default`):

```bash
gh issue create --title "Add a health check endpoint" --body 'GET /health returns HTTP 200 with the JSON {"status": "ok"}, needs no authentication, has a pytest test, and is listed in the README.'
```

The command prints the URL of the new issue.

## Assign the issue to the coding agent (if your plan includes it)

Re-read the cost warning near the top before you start.

5. Open the issue **Add a health check endpoint**.
6. In the right sidebar, click **Assignees** and select **Copilot**. If a dialog appears with optional instructions or a base branch, leave the base branch as `main` and confirm.
7. If **Copilot** is not in the list, the coding agent is not available for this repository. Possible reasons:
   - your plan does not include it;
   - it is switched off for this repository in your Copilot settings.

   Check the coding agent pages in the Copilot documentation, then go to **Check your work**.
8. After a short time, Copilot reacts to the issue and links a **draft pull request**. Open that pull request. Its branch name usually starts with `copilot/`.
9. In the pull request timeline, click **View session** to read the session log. Look for three things:
   - how the agent planned the work;
   - which files it changed;
   - whether it ran the tests.
10. If you see **Approve and run workflows**, read the changed files first, then approve. Workflows on the agent's pull requests wait for a person with write access to approve them.

## Leave a review comment for the agent

11. When the agent has finished, open **Files changed**. Hover over a line, click the **+** icon and leave one review comment. Write it as a clear request for one small change. For example:

    ```text
    @copilot Please also assert the JSON body in the health check test, not just the status code.
    ```

    Mentioning `@copilot` asks the agent to act on the comment. Check the documentation for how the agent currently responds to review comments.
12. Click **Add single comment** and watch the timeline for the agent's follow-up.

**Check your work**

You are done when the issue **Add a health check endpoint** exists with acceptance criteria. If you used the coding agent, its draft pull request also has your review comment.

**Clean up**

The next lab does not need the issue or the agent's pull request.

1. **Agent's pull request.** If you do not want to merge it, open it, click **Close pull request**, then click **Delete branch**.
2. **Issue.** If the agent's work is closed and not merged, close the issue with **Close issue**.

Keep your fork: the next lab uses its files.
