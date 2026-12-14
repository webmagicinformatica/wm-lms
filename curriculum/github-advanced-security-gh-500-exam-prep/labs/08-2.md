# Lab: Apply and enforce a security configuration across an organization

**Goal**

You apply `wmi-baseline` to every repository in your free organization, make it the default for new repositories and enforce it, so that repository admins cannot switch features off. Then you prove the rollout worked in three places: the repository settings, security overview and the organization audit log.

**Where and cost**

- Environment: the GitHub web UI. A `gh api` fallback is given for the configuration steps.
- Time: about 17 minutes, plus a few minutes for the first CodeQL scans.
- Cost: free. Public repositories in a free organization get these features at no cost. CodeQL default setup runs on GitHub-hosted runners, and Actions minutes are free for public repositories.
- Enforcement and some security overview views can depend on your plan. If an option is missing or greyed out with a plan or licence message, use a 30-day GitHub Enterprise Cloud trial (check the current pricing page, and do not add a payment method) or follow the steps as a read-through.

**Before you start**

Continue in your organization from **Lab: Create a custom security configuration**. You need `wmi-baseline` and the repositories `wmi-config-test-1` and `wmi-config-test-2`. As before, `my-org` stands for your organization's name.

## Apply, set as default and enforce

1. Go to the organization's **Settings** > **Advanced Security** > **Configurations**.
2. In the repository list, select the checkbox in the list header. This selects every repository in the organization.
3. Select **Apply configuration**, then choose **wmi-baseline**.
4. Read the confirmation dialog before you confirm. It shows how many repositories will change and what the change means for licences. For public repositories, no licences should be used. Select **Apply**.
5. Watch the repository list. Each row moves to **wmi-baseline**. A row can show a short "attaching" or in-progress state first. If a row reports a failure, open the row's details to read the reason.
6. In the custom configurations list, select **wmi-baseline** to edit it. Scroll to **Policy** and set:
   - **Use as default for newly created repositories**: **All repositories** (or **Public**, if that is the only option you see)
   - **Enforce configuration**: **Enforce**
7. Select **Update configuration** (or **Save configuration**). If GitHub asks you to confirm that the change affects the attached repositories, confirm it.
8. Optional check of the default: create a third public repository, `wmi-config-test-3`. When you open the **Configurations** page again, it should show `wmi-baseline` attached without any action from you. If you create it, delete it at the end of the lab.

**Fallback: attach, set as default and enforce with the API**

Replace `12345` with the id you wrote down in the previous lab.

```bash
gh api --method POST /orgs/my-org/code-security/configurations/12345/attach \
  -f scope=all

gh api --method PUT /orgs/my-org/code-security/configurations/12345/defaults \
  -f default_for_new_repos=all

gh api --method PATCH /orgs/my-org/code-security/configurations/12345 \
  -f enforcement=enforced
```

- The attach call returns an empty body when it is accepted. Attaching then continues in the background.
- The defaults call returns JSON that shows `"default_for_new_repos": "all"`.
- The update call returns the configuration as JSON, with `"enforcement": "enforced"`.

## Try to turn push protection off as a repository admin

As an organization owner, you are also an admin of every repository. That makes you a good test of what enforcement blocks.

9. Open `my-org/wmi-config-test-1` and select **Settings**.
10. In the left sidebar, under **Security**, select **Advanced Security**.
11. Near the top of the page, read the notice. It says that the repository uses a security configuration from the organization and that the configuration is enforced.
12. Find **Push protection** and try to disable it. The control is locked, and the page explains that the organization's enforced configuration manages this setting.
13. Note what the message tells you to do. Changes now go through the organization's configuration, not through each repository. This is the point of enforcement.

## Check coverage and the audit log

14. On your organization's page, select the **Security** tab, then **Coverage** in the left sidebar.
15. Confirm that every repository is listed and shows the baseline's features as enabled: secret scanning, push protection, Dependabot alerts and code scanning.
16. CodeQL default setup runs a first scan after it is turned on. Until that scan finishes, code scanning can show as pending. Wait a few minutes and reload the page. You can follow the scan in each repository's **Actions** tab, where it runs under the name **CodeQL**.
17. If **Coverage** is not available on your plan, use the repository list on **Settings** > **Advanced Security** > **Configurations** instead. It shows the configuration attached to each repository.
18. Open the audit log: **Settings** > in the left sidebar under **Archive**, select **Logs** > **Audit log**.
19. In the search box, enter `action:security_configuration` and press Enter. You should see entries for creating `wmi-baseline`, applying it to repositories and updating its policy. Each entry shows you as the actor, with a timestamp.
20. If that search returns nothing, search for `actor:` followed by your username and look for entries that mention the security configuration. Event names are listed on the "Audit log events for your organization" page in GitHub Docs.

**Check your work**

You are done when all of these are true:

- On **Settings** > **Advanced Security** > **Configurations**, every repository in the organization shows **wmi-baseline**. The configuration is marked as enforced and set as the default for new repositories.
- In `wmi-config-test-1`, the repository settings show that push protection is managed by the enforced organization configuration and cannot be turned off there.
- Security overview **Coverage** (or the configurations list, on plans without Coverage) shows complete coverage for the baseline's features across all repositories.
- The organization audit log contains entries for creating, applying and updating `wmi-baseline`.

**Clean up**

1. Delete the two test repositories. For each one, open the repository > **Settings** > **General** > scroll to **Danger Zone** > **Delete this repository**. Follow the prompts and type the repository name (for example `my-org/wmi-config-test-1`) when asked.
2. If you created `wmi-config-test-3` in step 8, delete it the same way.
3. Keep the organization if you want to explore further, or delete it: **Settings** > **General** > **Danger zone** > **Delete this organization**. Deleting the organization also deletes the lab fork inside it, so keep the organization if you still need that repository.
4. Optional: if you keep the organization but no longer want the baseline, open **wmi-baseline** on the **Configurations** page and delete it. Read the confirmation dialog first, because it explains what happens to the repositories that are still attached.

**Fallback: delete the test repositories with the CLI**

```bash
gh auth refresh -h github.com -s delete_repo
gh repo delete my-org/wmi-config-test-1 --yes
gh repo delete my-org/wmi-config-test-2 --yes
```

Each command confirms that the repository was deleted.
