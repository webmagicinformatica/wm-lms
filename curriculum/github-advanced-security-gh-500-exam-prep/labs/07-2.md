# Lab: Dismiss an alert by API and check organization coverage

**Goal**

You dismiss one code scanning alert through the REST API with a reason and a comment, and check that the record shows in the UI. Then you create a free organization, fork the lab repository into it, and read the coverage and risk views of security overview.

**Where and cost**

- **Environment:** a GitHub Codespace plus the GitHub web UI.
- **Time:** about 18 minutes.
- **Cost:** nothing, if you stay within free allowances.
  - A Free organization costs nothing, and you can create one without a paid plan.
  - A running Codespace uses your free monthly allowance, so stop it when you finish.
  - Some security overview views may need a GitHub Advanced Security licence. If a view is missing in your Free organization, use a 30-day GitHub Enterprise Cloud trial or follow the recorded demo for that step.

**Before you start**

Continue in your Codespace from **Lab: Rank open alerts and export them to a CSV**. Start it again from `https://github.com/codespaces` if you stopped it, then open a terminal and set it up again:

```bash
unset GITHUB_TOKEN
REPO="$GITHUB_REPOSITORY"
gh auth status
```

`gh auth status` should still show your account with the `security_events` scope. If it does not, repeat the `gh auth login` step from the previous lab.

## Part 1: Dismiss one alert through the API

1. List the open code scanning alerts with their numbers and paths:
   ```bash
   gh api --paginate "repos/$REPO/code-scanning/alerts?state=open&per_page=100" \
     --jq '.[] | "\(.number)\t\(.rule.id)\t\(.most_recent_instance.location.path)"'
   ```
2. Choose one alert that you would not fix now. If possible, choose one in a test file. Do not choose one of your three picks from the previous lab. Store its number, for example `ALERT=7`:
   ```bash
   ALERT=<number>
   ```
3. Dismiss it with a reason and a comment.
   - The API accepts three reasons: `false positive`, `won't fix` and `used in tests`.
   - Use `used in tests` for test code. Otherwise use `won't fix` and explain why in the comment.
   - Keep the comment short, because the API limits its length.
   ```bash
   gh api --method PATCH "repos/$REPO/code-scanning/alerts/$ALERT" \
     -f state=dismissed \
     -f dismissed_reason="used in tests" \
     -f dismissed_comment="Lab triage: only reachable from test code. Reviewed during alert triage."
   ```
   The command prints the updated alert as JSON. Look for `"state": "dismissed"`, your `dismissed_reason`, your comment and your login under `dismissed_by`.
4. Check the result from the API in a shorter form:
   ```bash
   gh api "repos/$REPO/code-scanning/alerts/$ALERT" \
     --jq '{state, dismissed_reason, dismissed_comment, by: .dismissed_by.login}'
   ```
5. Check it in the UI: go to **Security > Code scanning**, change the filter to `is:closed` and open the alert. It shows as **Dismissed**, and its timeline shows your username, the reason **Used in tests** and your comment. This record is what an auditor reads later.

## Part 2: Create a Free organization and fork the lab repository (web UI)

1. Select your profile picture (top right), then **Your organizations**, then **New organization**.
2. On the plan page, under **Free**, select **Create a free organization**.
3. Fill in the form:
   - **Organization name:** `wmi-lab-your-username` (it must be unique on GitHub)
   - **Contact email:** your own email address
   - **This organization belongs to:** My personal account
4. Complete the verification, accept the terms and select **Next**.
5. Skip adding members and finish the setup.
6. Go back to your lab repository and select **Fork**. If you see a menu, choose **Create a new fork**.
7. On the **Create a new fork** page, set **Owner** to `wmi-lab-your-username`, keep the suggested **Repository name**, and leave **Copy the `main` branch only** selected.
8. Select **Create fork**. The new repository opens under your organization. Settings, alerts and enabled features are not copied to a fork. Each repository has its own alerts and its own settings.

## Part 3: Read security overview for the organization (web UI)

1. Go to your organization's page (`https://github.com/wmi-lab-your-username`) and select the **Security** tab.
2. In the left sidebar, open the **Coverage** view. It may be called **Security coverage**.
   - Find the forked repository.
   - Note which features show as enabled and which do not, for example Dependabot alerts, code scanning and secret scanning.
   - Gaps here are expected, because the fork has no settings of its own yet.
3. Open the **Risk** view. It may be called **Security risk**. It shows open alerts by feature and severity for each repository. The fork probably shows few or no alerts, because alerts are not copied when you fork.
4. To see coverage change, turn on one feature in the fork: open the fork's **Settings > Code security** (in some accounts, **Advanced Security**) and select **Enable** next to **Dependabot alerts**.
5. Return to the organization's **Coverage** view and refresh. The fork should now show Dependabot alerts as enabled.
   - The view can take a few minutes to update.
   - If a view is missing on a Free organization, read the same information on the fork's own **Security** tab. You can also follow the recorded demo.

**Check your work**

You are done when both of these are true:

- The alert you dismissed through the API shows as **Dismissed** in **Security > Code scanning**, with your reason and comment in its timeline.
- Your organization's security overview shows coverage for the forked repository, including the feature you turned on.

**Clean up**

Keep the Codespace, the organization and its forked repository. The next lab can use the Codespace terminal, and the lab after it uses the organization. Stop the Codespace from `https://github.com/codespaces` (**...** > **Stop codespace**) if you are taking a break.
