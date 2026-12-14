# Lab: Exclude a folder from secret scanning and close an alert as revoked

**Goal**

You exclude a documentation folder from secret scanning and confirm that a fake token committed there raises no alert. Then you close the alert from the previous lab with the correct reason, revoked, and read its timeline. At the end you will have walked through the full life of one secret scanning alert, from detection to a closed, audited record.

**Where and cost**

- Environment: GitHub web UI in your browser. An optional GitHub CLI fallback is shown for checking and closing alerts.
- Time: about 12 minutes.
- Cost: free on a public repository. The custom pattern from the previous lab needs GitHub Secret Protection, as explained there.
- Safety: you only use fake tokens in a made-up format. No real secrets are created or pushed.

**Before you start**

Continue in your lab repository from **Lab: Create a custom secret pattern and bypass push protection**. You need the published `WMI lab token` pattern and its closed alert. You will use a second fake token, Token B: `wmi_zyxw9876vuts5432rqpo1098`.

## Exclude the docs folder and commit a token there

1. Go to **Code > Add file > Create new file**. In **Name your file...**, type `.github/secret_scanning.yml` and paste:

   ```yaml
   paths-ignore:
     - "docs/**"
   ```

2. Commit it directly to `main` with the message `Exclude docs from secret scanning`.
3. Create one more file the same way. Name it `docs/example-config.md` and paste:

   ```markdown
   # Example configuration

   This page shows the shape of a token. The value is fake.

   WMI_API_TOKEN=wmi_zyxw9876vuts5432rqpo1098
   ```

4. Commit it directly to `main` with the message `Add example config page`. No block dialog should appear, because paths listed in `paths-ignore` are skipped by push protection as well as by alerting. If a block dialog does appear, select **Cancel**. Then check that `.github/secret_scanning.yml` is on `main` and that the path is spelled exactly `docs/**`, and try again.
5. Wait two or three minutes. On **Security > Secret scanning**, clear the filter box and enter `is:open`, then `is:closed`. There should be no alert for `docs/example-config.md`. The only `WMI lab token` alert is still the one for `config/lab-settings.env`.

## Close the first alert as revoked and read the timeline

Now imagine that Token A was real after all. In real life you would revoke it with the service that issued it, rotate it (issue and deploy a replacement), and only then consider cleaning Git history. The fake token can't be revoked anywhere, so here you only record the decision.

6. With the filter `is:closed bypassed:true`, open the `WMI lab token` alert for `config/lab-settings.env` and select **Reopen alert**. The alert's state changes to open.
7. Open the **Close as** menu and choose **Revoked**.
8. In the comment box, type: `Token revoked at the issuer and replaced. Lab exercise with a fake value.` Then select **Close alert**.
9. Read the timeline from top to bottom. It should show, in order: the alert was created when push protection was bypassed (with the reason), it was closed as used in tests, you reopened it, and you closed it as revoked with your comment. This timeline is the audit trail that a reviewer would read later.

**CLI fallback (optional).** If you have the GitHub CLI signed in (`gh auth login`), you can list the alerts and close one from a terminal. List every alert with its state and bypass details:

```bash
gh api repos/my-org/octo-app/secret-scanning/alerts \
  --jq '.[] | {number, state, resolution, secret_type_display_name, push_protection_bypassed}'
```

You should see one object for `WMI lab token`. Its `push_protection_bypassed` value is `true`, and after step 8 its `state` is `resolved` with `resolution` set to `revoked`. To close an alert from the CLI instead of the UI, replace `1` with your alert's number:

```bash
gh api -X PATCH repos/my-org/octo-app/secret-scanning/alerts/1 \
  -f state=resolved \
  -f resolution=revoked \
  -f resolution_comment="Token revoked at the issuer and replaced. Lab exercise with a fake value."
```

The command prints the updated alert as JSON, with `"resolution": "revoked"`.

**Check your work**

You are done when all of the following are true:

- Under **Security > Secret scanning**, the filter `is:closed` shows one `WMI lab token` alert with the closing reason **revoked**.
- The alert shows its bypass record: the push protection bypassed label and a timeline entry with the reason "used in tests".
- No alert exists for `docs/example-config.md`, under either `is:open` or `is:closed`.

**Clean up**

1. **Settings > Advanced Security > Custom patterns**: open `WMI lab token` and remove the pattern. When GitHub asks what to do with existing alerts, choose to close them. The lab alert is already closed, so nothing else changes.
2. On the **Code** tab, open `config/lab-settings.env`. Select the **...** menu, then **Delete file**, and commit to `main`.
3. Delete `docs/example-config.md` in the same way.
4. Delete `.github/secret_scanning.yml` too, so later labs are not affected by the `docs/` exclusion.
5. Keep the repository. You need it for later labs.
6. If you created a trial organization, note when the trial ends. Keep the organization if you plan to use it for later labs. Otherwise, cancel the trial.

Deleting a file does not remove the fake tokens from Git history. That is acceptable here because the values were never real. With a real secret, revoking and rotating it comes first, and rewriting history alone never makes it safe.
