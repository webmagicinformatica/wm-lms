# Lab: Create a custom security configuration

**Goal**

You read the GitHub-recommended security configuration in your free organization, then create your own baseline called `wmi-baseline` with the features every repository should have. You also create two test repositories to roll it out to in the next lab.

**Where and cost**

- Environment: the GitHub web UI. A `gh api` fallback is given for the configuration and repository steps.
- Time: about 13 minutes.
- Cost: free. You use a free organization and public repositories, where secret scanning, push protection, Dependabot and code scanning are free.
- A few options can depend on your plan. If an option in this lab is missing or greyed out with a plan or licence message, you have two choices. You can start a 30-day GitHub Enterprise Cloud trial, or you can follow the steps as a read-through. Check the current pricing page before you start any trial. Do not add a payment method for this lab.

**Before you start**

- You need the free organization you created in **Lab: Dismiss an alert by API and check organization coverage**. It should contain your fork of the course's vulnerable sample repository. If you skipped that lab, create a free organization now: your avatar > **Your organizations** > **New organization** > **Free**.
- You must be an **owner** of the organization. Only owners and security managers can manage security configurations.
- In this lab, `my-org` stands for your organization's name. Replace it with your own wherever it appears.
- Optional, for the fallback blocks: the GitHub CLI (`gh`), for example in a Codespace.

A note on menu names: GitHub renamed the security settings pages in 2025. Where this lab says **Advanced Security**, some accounts still show **Code security**. Both labels lead to the same pages.

## Read the GitHub-recommended configuration

1. Go to your organization's page (`https://github.com/my-org`) and select the **Settings** tab.
2. In the left sidebar, under **Security**, select **Advanced Security** > **Configurations**.
3. The page lists the **GitHub recommended** configuration first, then any custom configurations. Below them is a list of the organization's repositories and the configuration attached to each one.
4. Open **GitHub recommended** to see its settings. GitHub manages this configuration. You read it and can apply it, but you do not edit it.
5. Note which features it enables and which ones it leaves as they are. You will compare it with your own baseline in the next step.

## Create the custom configuration `wmi-baseline`

6. On the same **Configurations** page, select **New configuration**.
7. Fill in the top of the form:
   - **Name**: `wmi-baseline`
   - **Description**: `Course baseline: secrets, dependencies and CodeQL default setup`
8. If the form shows a choice for the licensed products (**Secret Protection** and **Code Security**, or an older single **GitHub Advanced Security** toggle), include them. These features are free on public repositories. The apply dialog in the next lab shows whether any licences would be used.
9. Set these features to **Enabled**. Each feature has a drop-down with **Enabled**, **Disabled** and **Not set**:
   - **Dependency graph**
   - **Dependabot alerts**
   - **Security updates** (Dependabot security updates)
   - **Code scanning** > **Default setup**
   - **Secret scanning** > **Alerts**
   - **Push protection**
   - **Private vulnerability reporting**
10. Leave every other option at its default value.
11. Leave the **Policy** section at the bottom unchanged for now. You set it in the next lab.
12. Select **Save configuration**. `wmi-baseline` now appears in the list of custom configurations. No repositories are attached to it yet.

**Fallback: create the configuration with the API**

Sign in with the organization admin scope, then create the configuration. Use `enforcement=unenforced` here, because the UI path turns enforcement on in the next lab.

```bash
gh auth refresh -h github.com -s admin:org

gh api --method POST /orgs/my-org/code-security/configurations \
  -f name='wmi-baseline' \
  -f description='Course baseline: secrets, dependencies and CodeQL default setup' \
  -f dependency_graph=enabled \
  -f dependabot_alerts=enabled \
  -f dependabot_security_updates=enabled \
  -f code_scanning_default_setup=enabled \
  -f secret_scanning=enabled \
  -f secret_scanning_push_protection=enabled \
  -f private_vulnerability_reporting=enabled \
  -f enforcement=unenforced \
  --jq '.id'
```

The command prints one number: the configuration's id. Write it down, because the next lab's fallback needs it. If the API rejects a field name, compare the fields with the "REST API endpoints for code security settings" page in GitHub Docs, because these fields change from time to time.

## Create two test repositories

13. Go back to your organization's page and select the **Repositories** tab > **New repository**.
14. Fill in the form:
    - **Owner**: your organization (`my-org`)
    - **Repository name**: `wmi-config-test-1`
    - **Visibility**: **Public**
    - **Add README**: on
15. Select **Create repository**.
16. In the new repository, select **Add file** > **Create new file**.
    - **Name your file**: `index.js`
    - **Content**: `console.log("hello from wmi-config-test-1");`
    - Select **Commit changes...**, then **Commit changes** to commit straight to `main`.

    This small JavaScript file gives CodeQL default setup something to analyze.
17. Repeat steps 13 to 16 with the name `wmi-config-test-2` and a matching message in `index.js`.

You now have three repositories: the lab fork and the two test repositories. None of them has a configuration attached yet.

**Fallback: create the repositories with the CLI**

```bash
gh repo create my-org/wmi-config-test-1 --public --add-readme
gh repo create my-org/wmi-config-test-2 --public --add-readme
```

Each command prints the new repository's URL. Then add `index.js` to each repository in the web UI, as described in step 16.

**Check your work**

You are done when the **Configurations** page lists `wmi-baseline` under the custom configurations with the seven features above enabled, and the organization has the lab fork plus `wmi-config-test-1` and `wmi-config-test-2`, each test repository with an `index.js`.

**Clean up**

Remove nothing yet. Keep `wmi-baseline` and both test repositories: the next lab applies and enforces the configuration on them.
