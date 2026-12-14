# Lab: Turn on Dependabot and merge a security update

**Goal**

You turn on the dependency graph, Dependabot alerts and Dependabot security updates for your fork of the sample app, then review and merge one security update pull request that Dependabot opens for you.

**Where and cost**

- **Environment:** GitHub web UI.
- **Time:** about 10 minutes, plus some waiting while Dependabot and Actions run.
- **Cost:** Free. Dependabot, the dependency graph and dependency review are free on public repositories.

**Before you start**

- You need a free GitHub account and your **public** fork of the course sample app. You created it when you took the security baseline.
- In your fork, open the **Actions** tab. If GitHub shows a message that workflows are disabled on this fork, click the button to enable them. Without this step, no checks run on your pull requests.
- Find the folder that holds the app's `package.json`. In most copies it is the repository root (`/`). If it is in a subfolder, use that path wherever this lab says `/`.
- The sample app pins some older npm packages on purpose, so Dependabot has something to find.

## Turn on the dependency features

1. In your fork, click **Settings** and open **Code security** in the left sidebar, under **Security**. In some accounts this page is named **Advanced Security**. It is the same page.
2. Find **Dependency graph**. On a public repository it is usually already on. If you see an **Enable** button, click it.
3. Find **Dependabot alerts** and click **Enable**.
4. Find **Dependabot security updates** and click **Enable**.
5. Do not turn on **Dependabot version updates** here yet. You add that configuration yourself in a later lab.

**Expected result:** each of the three rows now shows a **Disable** button, which means the feature is on. Dependabot starts scanning in the background. Alerts can take a few minutes to appear.

## Merge one Dependabot security update

1. Click the **Pull requests** tab. Look for a pull request opened by **dependabot** with a title like "Bump *package* from *old version* to *new version*".
2. If you do not see one, open a **High** or **Critical** alert under **Security > Dependabot**. If the alert page has a **Create Dependabot security update** button, click it and wait a few minutes. If the alert says Dependabot cannot update the package, pick another alert.
3. Open the Dependabot pull request and read the description. It links to the advisory and to release notes.
4. Click the **Files changed** tab. Normally only `package.json` and `package-lock.json` change.
5. Click the **Checks** tab, or scroll to the bottom of the **Conversation** tab. Wait until every check shows a green tick.
6. Click **Merge pull request**, then **Confirm merge**.

**Expected result:** the pull request shows **Merged**. Within a few minutes, the related alert in **Security > Dependabot** moves to **Closed** with the reason "fixed".

**Check your work**

You are done when both of these are true:

- **Settings > Code security** shows the dependency graph, Dependabot alerts and Dependabot security updates as on.
- In **Pull requests**, the filter `is:pr is:merged author:app/dependabot` lists at least one pull request, and its alert in **Security > Dependabot** is **Closed**.

**Clean up**

Nothing to clean up. Keep the dependency features on: the next labs use them.
