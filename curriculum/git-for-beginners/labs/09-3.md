# Lab: Make the site check required before merge

**Goal**

You will add `site-check` to the `main` ruleset as a required status check, see it block the broken pull request, fix the link, and merge once the check passes.

**Where and cost**

- **Where:** GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** free for a public repository; a few free Actions minutes for a private one.

**Before you start**

Continue in `my-site` from **Lab: Add a status badge and see a pull request check fail**. The **Add team page link** pull request is open with a failed check.

## Make the check required in the main ruleset

### Edit your existing ruleset

1. Select **Settings**. In the left sidebar, under **Code and automation**, select **Rules > Rulesets**.
2. Click the ruleset that targets `main`, the one you created when you locked down `main`.
3. Under **Branch rules**, tick **Require status checks to pass**.
4. Click **Add checks**, type `site-check` in the search box and select **site-check** from the list.
   - GitHub suggests checks that have run recently in this repository. That is why it was useful to run the workflow first.
   - Use the job's check name, `site-check`. Do not use the workflow name `Site check`.
5. Leave **Require branches to be up to date before merging** unticked for this lab. It is useful on busy teams, but it adds extra update steps here.
6. Scroll down and click **Save changes**.

### If you have no ruleset yet

1. Go to **Settings > Rules > Rulesets > New ruleset > New branch ruleset**.
2. Set **Ruleset Name** to `protect-main` and **Enforcement status** to **Active**.
3. Under **Bypass list**, click **Add bypass**, tick **Repository admin** and click **Add selected**. Then set its mode to **For pull requests only** (it defaults to **Always**).
4. Under **Target branches**, click **Add target > Include default branch**.
5. Tick these branch rules: **Require a pull request before merging** (Required approvals: `1`), **Require linear history**, and **Require status checks to pass**, with `site-check` added as in step 4 above.
6. Keep **Block force pushes** ticked and click **Create**.

## See the merge blocked, fix the link and merge

1. Go back to the open **Add team page link** pull request (**Pull requests** tab).
2. Read the merge box. It now says that merging is blocked, and it lists **site-check** as a required check that is failing. Do **not** tick the bypass checkbox yet. The point of this step is to see the check stop the merge.
3. Fix the link on the pull request's branch:
   1. Select the **Code** tab, open the branch menu and choose `add-team-link`.
   2. Open `index.html` and click the pencil icon.
   3. Change `href="team.html"` to `href="about.html"` and the link text to `About us`.
   4. Click **Commit changes...**, keep **Commit directly to the `add-team-link` branch** selected, and use the message `Fix team link to point to about page`.
   5. Click **Commit changes**.
4. Return to the pull request. The check runs again automatically. Wait for **site-check** to turn green.
5. The merge box no longer lists a failing check. Only the review requirement is left. Select **Squash and merge**, tick the bypass checkbox (for the review only) and confirm. With a classmate's approval instead, you can merge without the bypass.
6. Scroll up through the pull request's conversation. The timeline shows the failed check run, your fix commit and the passing run.

**Check your work**

You are done with this section's labs when all of these are true:

- The **Add team page link** pull request timeline shows a **failed** `site-check` run that blocked the merge, followed by a **passing** run after your fix commit.
- **Settings > Rules > Rulesets** shows your `main` ruleset with **Require status checks to pass** and **site-check** listed.
- The README on the repository's main page shows the **Site check** badge as **passing**.
- The **Actions** tab shows green **Site check** runs on `main`.

**Clean up**

Keep the workflow, the badge and the required check: the capstone builds on them. The workflow costs nothing for a public repository and only a few free minutes for a private one.

Optional tidying: if **Automatically delete head branches** is off in **Settings > General**, delete `add-site-check`, `add-team-link` and `add-badge` with the **Delete branch** button on each merged pull request, or from the **Branches** page.
