# Lab: Create a custom secret pattern and bypass push protection

**Goal**

You define a custom secret pattern for an in-house token format, test it with a dry run and turn on push protection for it. You then watch it block a commit, bypass the block with a reason, and find the alert and its bypass record.

**Where and cost**

- Environment: GitHub web UI in your browser.
- Time: about 15 minutes.
- Cost: secret scanning and push protection are free on public repositories. Custom patterns need GitHub Secret Protection, so they may not appear in a personal account. If they don't, use a GitHub Enterprise Cloud trial organization (check the current trial terms, and do not add a payment method), or follow the recorded demo for the custom pattern steps.
- Safety: you only use fake tokens in a made-up format. No real secrets are created or pushed.

**Before you start**

- You need the lab repository you forked when you turned on GHAS features (the deliberately vulnerable Node.js API and Python service). It must be public, and its default branch must be `main`. In these steps it is called `my-org/octo-app`. Replace that with your own owner and repository name.
- Secret scanning and push protection must already be enabled on the repository. You will check this in step 2.
- You need the **Admin** role on the repository. Only admins can create custom patterns.
- If your organization uses delegated bypass for push protection, you will see a request form instead of a direct bypass. Ask an approver to handle your request, or have an organization owner turn delegated bypass off for the duration of the lab.
- You will use a fake token: `wmi_` followed by 24 lowercase letters and digits. Token A: `wmi_abcd1234efgh5678ijkl9012`.

## Define a custom pattern and run a dry run

1. Open your repository on GitHub and select the **Settings** tab.
2. In the left sidebar, under **Security**, select **Advanced Security**. Some accounts still show this page as **Code security** or **Code security and analysis**. Check that **Secret Protection** (or **Secret scanning**) shows as enabled and that **Push protection** is enabled. If either has an **Enable** button, select it.
3. Scroll to **Custom patterns** and select **New pattern**.
   - If you can't see **Custom patterns**, your repository doesn't have Secret Protection. Move the lab to a trial organization as described in **Where and cost**, or follow the recorded demo.
4. Fill in the form:
   - **Pattern name**: `WMI lab token`
   - **Secret format**: `wmi_[a-z0-9]{24}`
   - Leave **More options** (Before secret, After secret, Additional secret match requirements) at their defaults. The defaults stop the pattern from matching inside a longer word.
5. In the **Test string** box, paste:

   ```text
   api_token = wmi_abcd1234efgh5678ijkl9012
   ```

   The token part of the line should be highlighted as a match. If nothing is highlighted, check the secret format for typing errors.
6. Select **Save and dry run**. The dry run searches your repository's history for matches. When it finishes, the results area should show no matches, because no `wmi_` token has been committed yet. This is what a dry run is for: you see how noisy a pattern would be before it creates any alerts.

## Publish the pattern and enable push protection

7. On the same page, select **Publish pattern**. GitHub saves the pattern and starts scanning the repository with it. You return to the pattern's page, or to the list of custom patterns, which now shows `WMI lab token`.
8. Open `WMI lab token` if it isn't already open. Find the **Push protection** section and select **Enable**. The section should now show that push protection is enabled for this pattern.
9. Wait about a minute before the next step so the setting can take effect.

## Commit a fake token and read the block message

10. Go to the repository's **Code** tab and select **Add file > Create new file**.
11. In **Name your file...**, type `config/lab-settings.env`. Typing the `/` creates the `config` folder.
12. Paste this content:

    ```text
    # Lab settings: fake values only
    SERVICE_URL=https://api.example.com
    WMI_API_TOKEN=wmi_abcd1234efgh5678ijkl9012
    ```

13. Select **Commit changes...**. In the dialog, enter:
    - **Commit message**: `Add lab settings`
    - Choose **Commit directly to the `main` branch**.
    - Select **Commit changes**.
14. The commit is blocked, and a dialog reports that a secret was detected. Read the dialog before you continue. It names the secret type (your pattern, `WMI lab token`), shows where it was found, and offers bypass reasons. The exact wording can change, but you should see these three options:
    - It's used in tests
    - It's a false positive
    - I'll fix it later

## Bypass the block and find the alert

15. Select **It's used in tests**, then select **Allow secret**.
16. Commit the file again with the same message. This time the commit goes through.
17. Open the **Security** tab. In the left sidebar, under **Vulnerability alerts**, select **Secret scanning**.
18. The list opens with the filter `is:open`, so your alert isn't shown. A bypass with "used in tests" or "false positive" creates the alert already closed with that reason and sends no notification. Only "I'll fix it later" leaves the alert open. Change the filter to:

    ```text
    is:closed bypassed:true
    ```

    You should see one alert for `WMI lab token`. If the page has separate views (for example **Default** and **Generic**), check both.
19. Open the alert and look at the bypass record:
    - A label shows that **push protection was bypassed**.
    - The location shows `config/lab-settings.env`, line 3.
    - The timeline at the bottom shows that you bypassed push protection, with the reason "used in tests", and that the alert was closed as used in tests.

**Check your work**

You are done when all of the following are true:

- **Settings > Advanced Security > Custom patterns** lists `WMI lab token` as published, with push protection enabled.
- `config/lab-settings.env` is on `main`, committed after a bypass.
- Under **Security > Secret scanning**, the filter `is:closed bypassed:true` shows one `WMI lab token` alert with the push protection bypassed label and the reason "used in tests" in its timeline.

**Clean up**

Remove nothing yet. Keep the `WMI lab token` pattern, `config/lab-settings.env` and the closed alert: the next lab excludes a folder from scanning and closes this alert as revoked. If you are using a trial organization, keep it for the next lab.
