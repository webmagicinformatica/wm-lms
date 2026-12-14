# Lab: Find your Copilot changes in the audit log

**Goal**

You search your organization's audit log for the Copilot changes you made in this section: the seat assignment, the policies and the content exclusion. Then you clean up in the right order, so the Copilot Business trial does not turn into a paid plan.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 8 minutes.
- **Cost:** none. The clean-up at the end cancels the Copilot Business trial and removes your seat, so nothing keeps costing money.

**Before you start**

Continue with the organization `my-org` from **Lab: Exclude sensitive files from Copilot and prove it in a Codespace**.

## Search the audit log

1. Go to the organization **Settings**.
2. In the left sidebar, under **Archive**, select **Logs > Audit log**.
3. In the search box, type `action:copilot` and press Enter.
4. Look for these events:
   - your seat assignment
   - the policy changes for public code matching, the coding agent, MCP and models
   - the content exclusion change on `octo-app`
5. Select an entry to see who made the change and when.

The audit log records settings and seat changes. It does not record prompts or suggestions.

**Check your work**

You are done when both of these are true:

- The excluded file showed Copilot as disabled in the previous lab, and suggestions still appeared in `app/main.py`.
- The organization audit log, filtered with `action:copilot`, lists your policy changes, and also your seat assignment and the content exclusion change.

**Clean up**

Do these in order, so nothing keeps costing money.

1. **Stop or delete the Codespace.** If the Codespace from the previous lab is still running, stop it: go to `https://github.com/codespaces`, open the **...** menu next to it and select **Stop codespace**. If you no longer need it, select **Delete** from the same menu.
2. **Remove your seat.** Go to organization **Settings > Copilot > Access**, find your username and remove its seat, or set access to **Disabled**. Command-line fallback:

    ```bash
    gh api --method DELETE "/orgs/my-org/copilot/billing/selected_users" \
      -f "selected_usernames[]=YOUR-USERNAME"
    ```

    Expected output: a JSON object showing that one seat was cancelled, for example `{"seats_cancelled":1}`.
3. **Cancel the Copilot Business trial.** In organization **Settings**, open **Billing and licensing** (older layouts: **Billing and plans**). Find the Copilot Business entry and cancel the trial. If you cannot find the option, search the GitHub Docs for "cancel Copilot trial" for the current path. Check that the billing page no longer lists an upcoming Copilot charge.
4. **Optional: delete the organization.** If you do not need it any more, go to organization **Settings > General**, scroll to **Danger zone** and select **Delete this organization**. This also deletes `octo-app` and its fake secret files.
5. **Optional: restore personal settings.** If you changed the product-improvement data setting or any model options in your personal Copilot settings, set them back the way you want them.
