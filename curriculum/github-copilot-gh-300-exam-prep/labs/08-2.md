# Lab: Assign a Copilot Business seat and set organization policies

**Goal**

You start a Copilot Business trial for your organization, give yourself a seat and set organization policies for public code matching, the coding agent, MCP servers and models. Then you see the effect in your personal settings.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** Copilot Business is a paid plan. This lab uses a trial for it. Starting a trial may ask for a payment method, and the trial may turn into a paid subscription if you do not cancel it. Check the current trial terms on the sign-up page before you start. The **Clean up** of the last lab in this section shows how to cancel.
- **If you do not want to start a trial:** read the steps in this lab and the next two without doing them. Content exclusions and organization Copilot policies need Copilot Business or Enterprise, so without the trial you cannot reach the result of the section.

**Before you start**

Continue with the organization `my-org` from **Lab: Review your Copilot settings and create a free organization**. Keep your values for `YOUR-USERNAME` and `my-org` at hand.

## Start a Copilot Business trial and assign yourself a seat

> **Cost warning.** The next steps start a trial of a paid plan. Read the trial terms on the sign-up page: the length, whether a payment method is needed, and what happens when the trial ends. Do not continue if you cannot cancel it in time.

1. Go to your organization page (`https://github.com/my-org`) and select **Settings**.
2. In the left sidebar, under **Code, planning, and automation**, select **Copilot**. If your organization has no Copilot plan yet, this page offers Copilot Business. Select the option to start a trial. If you do not see one, search the GitHub Docs for "Copilot Business trial" for the current path.
3. Follow the sign-up pages. Choose `my-org` as the organization, read the terms, and start the trial.
4. Back in **Settings > Copilot**, open the **Access** page. This is where you control who in the organization can use Copilot.
5. Set access to **selected members** (the exact wording may differ), so seats go only to people you choose.
6. Select the button to add or assign seats, search for `YOUR-USERNAME`, select yourself, and confirm. Read the billing summary on the confirmation screen before you confirm.

What you should see: your username in the list of members with a Copilot seat.

**CLI fallback for step 6.** This uses the Copilot user management REST API. Your token needs extra scope first:

```bash
gh auth refresh -h github.com -s manage_billing:copilot

ORG="my-org"
ME="YOUR-USERNAME"

gh api --method POST "/orgs/$ORG/copilot/billing/selected_users" \
  -f "selected_usernames[]=$ME"
```

Expected output: a small JSON object showing that one seat was created, for example `{"seats_created":1}`. To list the seats afterwards:

```bash
gh api "/orgs/$ORG/copilot/billing/seats" --jq '.seats[].assignee.login'
```

Expected output: your username on its own line.

## Set organization policies

7. Still in **Settings > Copilot**, open the **Policies** page.
8. Find **Suggestions matching public code** and set it to **Blocked**. Copilot will now hide completions that match public code for everyone with a seat from this organization.
9. Find the policy for the **Copilot coding agent**. Choose **Disabled** for this lab, because you will not use the agent here. In a real team, you would enable it only after you agree how its pull requests are reviewed.
10. Find the policy for **MCP servers** in Copilot. Choose **Disabled** for this lab. In a real team, you would enable it only for servers you trust.
11. Open the **Models** page (on some layouts the models are on the **Policies** page). Enable only the models you want members to use. For this lab, leave the default model enabled and disable one other model, so you have a change to find in the audit log later.
12. Save any page that has a **Save** button. Many policy controls save as soon as you change them.
13. Open your personal Copilot settings (profile picture, **Settings > Copilot**) in another tab, or refresh it if it is still open. The public code setting now shows that your organization manages it.

This organization does not belong to an enterprise. In a GitHub enterprise, some of these policies can be set at enterprise level, and an enterprise policy decides what the organization can choose.

**Check your work**

You are done when all of these are true:

- Your username is listed with a Copilot seat on the organization's **Access** page.
- The organization policies block suggestions matching public code and disable the coding agent and MCP servers, and one model is disabled.
- Your personal Copilot settings show the public code setting as managed by your organization.

**Clean up**

Keep the trial, your seat and the policies: the next lab needs the seat to test content exclusions. Note the trial's end date. If you stop working through this section, do the full clean-up from **Lab: Find your Copilot changes in the audit log** so the trial does not turn into a paid plan.
