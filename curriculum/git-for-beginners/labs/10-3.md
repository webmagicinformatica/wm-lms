# Lab: Add community health files and check Community standards

**Goal**

You will add `CONTRIBUTING.md` and `SECURITY.md` to `my-site` in one pull request, merge it with your bypass, and check that **Insights > Community standards** ticks both files.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** free.

**Before you start**

- Continue in `my-site` from **Lab: Open Discussions and publish the site with Pages**. The repository must stay **public**, because the Community standards page needs it.
- If you finished the earlier labs, `main` is protected by a ruleset that requires a pull request and a passing site check, and you are on the bypass list for pull requests. If you have no ruleset, you can commit straight to `main`.

## Add CONTRIBUTING.md and SECURITY.md

1. On the `my-site` **Code** tab, select **Add file > Create new file**.
2. **Name your file:** `CONTRIBUTING.md`. Paste this content:

   ```markdown
   # Contributing to my-site

   Thank you for helping to improve this site.

   ## How to propose a change

   1. Open an issue that describes the change.
   2. Create a branch from `main`, for example `feature/short-name`.
   3. Make small commits with clear messages.
   4. Open a pull request that says `Closes #<issue number>`.
   5. Wait for the site check to pass and for a review.

   ## Style

   - Keep the HTML simple and valid.
   - Check that every link works before you open a pull request.
   ```

3. Select **Commit changes...**. In the dialog:
   - **Commit message:** `Add contributing guide`
   - Choose **Create a new branch for this commit and start a pull request**
   - **Branch name:** `add-community-files`

   Select **Propose changes**, then **Create pull request** on the next page. Do not merge it yet.

   If your `main` has no ruleset, you can choose **Commit directly to the main branch** instead, and do the same for SECURITY.md.
4. Go back to the **Code** tab. In the branch dropdown at the top left, switch to `add-community-files`.
5. Select **Add file > Create new file**. **Name your file:** `SECURITY.md`. Paste this content:

   ```markdown
   # Security policy

   ## Reporting a vulnerability

   Please do not open a public issue for a security problem.

   Use the **Report a vulnerability** button on the **Security** tab of this repository.
   We will reply in the private report and agree on a fix before anything is made public.

   ## Supported versions

   Only the latest release of this site receives fixes.
   ```

6. Select **Commit changes...**, keep **Commit directly to the `add-community-files` branch**, and select **Commit changes**. The open pull request now contains both files.
7. Optional: turn on the reporting button that the policy mentions. Go to **Settings > Advanced Security** and enable **Private vulnerability reporting**. On some accounts this page is called **Code security**.

## Merge and check Community standards

1. Open the pull request from the **Pull requests** tab. Wait for the site check to finish. If it fails, open **Details** next to the check and read the failing line.
2. Merge the pull request:
   - If you are on the ruleset's bypass list, tick **Merge without waiting for requirements to be met (bypass rules)**.
   - Then select **Squash and merge** and **Confirm squash and merge**.
3. Select the **Insights** tab, then **Community standards** in the left sidebar. **Contributing** and **Security policy** now show green ticks. Items you have not added, such as **Code of conduct**, stay unticked. That is expected.
4. The merge to `main` also starts a new **pages build and deployment** run, so the live site stays in step with `main`.

**Check your work**

You are done with this section's labs when all of these are true:

- `https://<your-username>.github.io/my-site/` loads your site, and the same link appears in the repository's **About** section.
- The **Board** view of `my-site capstone` shows three issues, each with a **Priority** and an **Iteration**. The **Roadmap** view shows them on the timeline.
- **Insights > Community standards** shows green ticks for **Contributing** and **Security policy**.
- The Q&A discussion shows the **Answered** badge.

**Clean up**

- **Nothing needs to be cleaned up.** Pages from a public repository is free.
- **Keep** the project, the issues and the Discussions. You use them in the capstone.
- **If you prefer not to keep the site online:** go to **Settings > Pages** and select **Unpublish site** if it is shown. Otherwise, set **Branch** to **None** and select **Save**. The capstone expects the site to be live, so turn it back on before then.
- **If you opened a Codespace** for any fallback, stop it at github.com/codespaces: select **...** next to the Codespace, then **Stop codespace**.
