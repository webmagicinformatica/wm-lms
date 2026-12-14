# Lab: Add a status badge and see a pull request check fail

**Goal**

You will add the workflow's status badge to the README through a pull request, then open a second pull request with a broken link and read the failing log line. The broken pull request stays open for the next lab.

**Where and cost**

- **Where:** GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** free for a public repository; a few free Actions minutes for a private one.

**Before you start**

Continue in `my-site` from **Lab: Add a site check workflow and watch it run**. The **Site check** workflow is on `main` and has run at least once.

## Add the status badge to the README

1. Select the **Actions** tab and click **Site check** in the left list of workflows.
2. Click the **...** menu at the top right of the workflow page and select **Create status badge**.
3. Set **Branch** to `main`. Leave **Event** at its default, and click **Copy status badge Markdown**.
4. The copied Markdown looks like this, with your own username:

   ```markdown
   [![Site check](https://github.com/<your-username>/my-site/actions/workflows/site-check.yml/badge.svg?branch=main)](https://github.com/<your-username>/my-site/actions/workflows/site-check.yml)
   ```

5. Select the **Code** tab, open `README.md` and click the pencil icon. Paste the badge on the line directly under the first heading.
6. Click **Commit changes...**. Enter the message `docs: add site check badge`, select **Create a new branch for this commit and start a pull request**, and set **Branch name** to `add-badge`.
7. Click **Propose changes**, then **Create pull request**. Wait for **site-check** to pass, then select **Squash and merge**, tick the bypass checkbox (for the review only) and confirm.
8. Open the repository's main page. The README shows a badge that reads **Site check** and **passing**. If it still shows the old README, wait for the run on `main` to finish and reload.

## Open a pull request with a broken link

1. Select the **Code** tab, make sure the branch menu shows `main`, and click `index.html`.
2. Click the pencil icon (**Edit this file**).
3. Inside the `<body>` element, add this line:

   ```html
   <p><a href="team.html">Meet the team</a></p>
   ```

4. Click **Commit changes...**. Enter the message `Add team page link`, select **Create a new branch for this commit and start a pull request**, and set **Branch name** to `add-team-link`.
5. Click **Propose changes**, then **Create pull request**.
6. Wait for **Site check / site-check (pull_request)** to finish. It fails with a red cross.
7. Click **Details** next to the failed check and expand the **Check links** step, which has the red cross.
8. Find the failing line. It reports a **404** (not found) for a URL ending in `/team.html`, followed by a summary that says broken links were detected. The page does not exist, so the link is broken.

**Check your work**

You are done when:

- The README on the repository's main page shows the **Site check** badge as **passing**.
- The **Add team page link** pull request is open with a failed `site-check`, and its log shows the 404 for `team.html`.

**Clean up**

Leave the **Add team page link** pull request open, without merging it: the next lab makes the check required and fixes it. If **Automatically delete head branches** is off, you can delete `add-badge` from its merged pull request.
