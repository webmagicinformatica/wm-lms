# Lab: Share an organization secret and audit your changes

**Goal**

You create an organization secret that only two repositories can use and prove that it reaches one of them without ever being printed. Then you find your Actions policy change, and the secret's creation, in the organization's audit log.

**Where and cost**

- **Environment:** the GitHub web UI, with an optional `gh` fallback.
- **Time:** about 10 minutes.
- **Cost:** free. You use a free organization and **public** repositories. GitHub-hosted runner minutes are free for public repositories.

**Before you start**

Continue in your organization from **Lab: Require CI before merge with a ruleset**. Replace `my-org` with your organization's name. The secret in this lab is a dummy value. Never paste a real password, key or token into a lab.

## Step 1: Create an organization secret for two repositories

1. Go to **Organization Settings**. In the sidebar, under **Security**, click **Secrets and variables > Actions**.
2. On the **Secrets** tab, click **New organization secret**.
3. Fill in the fields:
    - **Name:** `LAB_SHARED_SECRET`
    - **Value:** `lab-dummy-value-123`
    - **Repository access:** **Selected repositories**
4. Click the gear icon next to the access setting. Tick `policy-lab-a` and `policy-lab-b`, then click **Update selection**.
5. Click **Add secret**. The secret list shows `LAB_SHARED_SECRET`, with access for 2 repositories.

> Plan note: this lab uses public repositories. Whether private repositories can use organization secrets depends on your plan, so check the current GitHub documentation before you rely on that.

6. **Prove that the secret reaches the repository.** In `policy-lab-a`, open **Actions > CI > Run workflow > Run workflow**. In the new run, the step **Check the shared secret is available** now says the secret **is** available. The value is never printed.

**CLI fallback:**

```bash
gh secret set LAB_SHARED_SECRET --org my-org \
  --visibility selected \
  --repos policy-lab-a,policy-lab-b \
  --body "lab-dummy-value-123"
```

The command prints a confirmation that the secret was set for the organization. To confirm which repositories can use it, run `gh secret list --org my-org`.

## Step 2: Find the policy change in the audit log

7. Go to **Organization Settings**. In the sidebar, under **Archive**, click **Logs > Audit log**.
8. In the search box, type `actor:` followed by your username, for example `actor:octo-user`, and press Enter.
9. Look through the most recent entries. Find the entry recorded when you saved the Actions policy in the first lab of this section. Its event name starts with `org.` and refers to Actions settings.
10. Click the entry to see the details: who made the change, when, and on which organization.
11. Near it, you will also see an entry for the organization secret you created in Step 1. The entry records that the secret was created. It never shows the secret's value.

Event names change over time. If you can't find an entry, use the time you saved the setting as your guide, and check GitHub's audit log documentation for the current event names. On a free organization, use the web UI for this step: access to the audit log through the API depends on your plan.

**Check your work**

You are done when all of these are true for this section:

- [ ] The **Third-party action check** run history contains a **blocked run** whose error says `docker/setup-buildx-action@v3` is not allowed. A later attempt passes after you added the action to the allow list.
- [ ] The pull request from `update-readme` in `policy-lab-a` shows the **CI / test** check marked **Required**.
- [ ] The CI log in `policy-lab-a` says the organization secret is available, and the secret list shows access for 2 repositories.
- [ ] The audit log shows your Actions policy change.

**Clean up**

No clean-up is required. Everything in this lab stays within the free plan and costs nothing to keep.

If you plan to reuse this organization for other experiments, you may want to tidy up:

- **Organization Settings > Actions > General:** switch back to **Allow all actions and reusable workflows**, then click **Save**. Otherwise, any third-party action you use later will be blocked.
- **Organization Settings > Secrets and variables > Actions:** delete `LAB_SHARED_SECRET`.
- **`policy-lab-a` > Settings > Rules > Rulesets:** delete `Require CI on main` if you want to push to `main` directly again.
- To remove the repositories completely, open each one and go to **Settings > General > Danger Zone > Delete this repository**.
