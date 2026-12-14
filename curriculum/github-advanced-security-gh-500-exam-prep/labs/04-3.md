# Lab: Set up grouped Dependabot version updates

**Goal**

You add a `.github/dependabot.yml` file that asks for weekly version updates for npm and for GitHub Actions, with minor and patch npm updates collected into one grouped pull request. You then check that Dependabot read the file and opened the grouped pull request.

**Where and cost**

- **Environment:** the GitHub web UI, in your own fork of the course sample repository.
- **Time:** about 10 minutes, including a few minutes of waiting for Dependabot.
- **Cost:** nothing. Dependabot version updates are free.

**Before you start**

Continue in your fork from **Lab: Fix a vulnerable dependency with a Dependabot security update**. You need the folder that holds the Node.js API's `package.json`; these steps assume `api/`.

## Add grouped version updates

1. Select the **Code** tab, then **Add file > Create new file**.
2. In the name field, type `.github/dependabot.yml`. Typing the `/` characters creates the folder.
3. Paste this content. Change `/api` if your `package.json` is in another folder.

```yaml
version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/api"
    schedule:
      interval: "weekly"
    groups:
      npm-minor-and-patch:
        update-types:
          - "minor"
          - "patch"

  - package-ecosystem: "github-actions"
    directory: "/"
    schedule:
      interval: "weekly"
```

4. Select **Commit changes...**
   - Commit message: `Add Dependabot version updates`
   - Choose **Commit directly to the main branch**
   - Select **Commit changes**

## Check that Dependabot read the file

5. Select **Insights > Dependency graph > Dependabot**.
   - You should see one entry for the npm manifest and one for GitHub Actions.
   - If the file has an error, this page shows it. Fix the YAML and commit again.
6. Pushing the file starts a first run, so you do not wait for the weekly schedule. If nothing happens after a few minutes, select **Check for updates** on the npm entry.

## Read the grouped pull request

7. Open the **Pull requests** tab. For npm, you should see **one** pull request whose title names the `npm-minor-and-patch` group. It contains several package bumps.
   - Any major-version updates arrive as separate pull requests. The group only collects minor and patch updates.
   - The group applies to version updates. Security updates are not grouped unless you add `applies-to: security-updates`.
8. Leave these pull requests open for now. You can merge or close them at the end of the next lab.

**Check your work**

You are done when both of these are true:

- **Insights > Dependency graph > Dependabot** lists an npm entry and a GitHub Actions entry with no errors.
- The **Pull requests** tab shows a Dependabot version update pull request for the `npm-minor-and-patch` group, with several packages in one pull request.

**Clean up**

Remove nothing. Keep `.github/dependabot.yml`, because later labs build on it, and leave the version update pull requests open for now. The next lab adds a dependency review check in the same fork.
