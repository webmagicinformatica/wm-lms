# Lab: Require the security checks with a ruleset

**Goal**

You move your fork into a free organization and create a ruleset that blocks any merge unless the ZAP check passes and CodeQL reports no new high-severity alerts. Then you open a pull request with a path injection flaw and watch the ruleset block it.

**Where and cost**

- **Environment:** GitHub web UI.
- **Time:** about 15 minutes, much of it waiting for CodeQL.
- **Cost:** free. Your repository is public, the organization uses the Free plan, and standard GitHub-hosted runners are free for public repositories. No step needs a paid plan. When GitHub offers you a paid plan or a trial, choose Free.

**Before you start**

Continue in your fork from **Lab: Fix the headers ZAP found and tune one rule**. CodeQL must run on pull requests to `main`, from the CodeQL and Semgrep labs.

## Put your fork in a free organization

Rulesets and security overview work across an organization. Skip steps 1 to 3 if your fork already belongs to an organization you own.

1. Click your profile picture (top right) > **Your organizations** > **New organization**. Under **Free**, click **Create a free organization**.
2. Fill in the form:
   - **Organization name:** something unique, for example `<your-username>-devsecops`.
   - **Contact email:** your own email.
   - **This organization belongs to:** My personal account.

   Accept the terms, click **Next**, then skip adding members.
3. Open your fork and go to **Settings > General**. Scroll to **Danger Zone** and click **Transfer**.
   - Choose your new organization as the new owner.
   - Type the repository name to confirm.
   - Click **I understand, transfer this repository**.

   GitHub redirects the old URL to the new one.

> **Note:** the trust policy on the AWS role from the keyless access lab names your old owner in its subject claim. If you reuse that role later, update the condition to the new owner.

4. Open the **Actions** tab of the transferred repository. If you see a banner saying workflows are not running on this fork, click **I understand my workflows, go ahead and enable them**.

## Require the security checks with a ruleset

5. Open your organization's page and click **Settings**. In the sidebar under **Code, planning, and automation**, click **Repository > Rulesets**.

    If organization rulesets are not offered on your plan, the page tells you which plan they need. In that case, use the repository instead: open the repository and go to **Settings > Rules > Rulesets**. The remaining steps are the same, except there is no repository target. Plans change, so check the current documentation for availability.

6. Click **New ruleset > New branch ruleset** and fill in:
    - **Ruleset Name:** `security-gates`
    - **Enforcement status:** Active
    - **Bypass list:** leave empty, so the rules apply to you as well.
    - **Target repositories** (organization ruleset only): **Add target > All repositories**.
    - **Target branches:** **Add target > Include default branch**.
7. Under **Branch rules**, keep **Restrict deletions** and **Block force pushes** ticked, then tick:
    - **Require a pull request before merging**, with **Required approvals** set to `0` so you can merge your own pull requests.
    - **Require status checks to pass**. Click **Add checks**, type `ZAP baseline` and select it. You can also add checks from earlier labs, such as dependency review or Trivy.
    - **Require code scanning results**. Click **Add tool**, choose **CodeQL**, and set **Security alerts** to **High or higher** and **Alerts** to **Errors**.

    If your organization ruleset offers **Require workflows to pass before merging**, you can use it instead of the status check. Click **Add workflow**, pick your repository, the file `.github/workflows/security-dast.yml` and the branch `main`.

8. Click **Create**. On the repository's **Settings > Rules > Rulesets** page, `security-gates` now shows as **Active**. Organization rulesets also appear there.

## See the ruleset block a risky pull request

9. On the **Code** tab, click **Add file > Create new file** and name it `src/unsafe-files.js`. If your app code lives in another folder, use that folder. Paste:

    ```javascript
    // Lab only: unsafe on purpose. The file name comes straight from the query string.
    const express = require('express');
    const fs = require('fs');

    const router = express.Router();

    router.get('/files', (req, res) => {
      const data = fs.readFileSync(req.query.name);
      res.type('text/plain').send(data);
    });

    module.exports = router;
    ```

    Nothing imports this file, so the running app (and the ZAP check) is unchanged. CodeQL still analyzes it and sees user input flowing into a file path, which is a path injection.

10. Click **Commit changes...** and choose **Create a new branch for this commit and start a pull request**.
    - **Branch name:** `lab-unsafe-files`
    - **Commit message:** `Add file route`

    Click **Propose changes**, set the title to `Lab: unsafe file route (do not merge)`, and click **Create pull request**.

11. Wait for the checks. CodeQL takes a few minutes. Then look at:
    - The **Files changed** tab, which shows a CodeQL annotation on the `readFileSync` line.
    - The merge box at the bottom of **Conversation**, which says merging is blocked. The code scanning rule reports a new alert at or above your threshold. The alert page shows the exact severity label.
    - **ZAP baseline**, which should be green. That shows the block comes from the code scanning rule alone.

    Do not merge, and leave the pull request open until clean-up.

**Check your work**

You are done when both of these are true:

- **The ruleset is active.** On the repository's **Settings > Rules > Rulesets** page, `security-gates` shows as **Active**.
- **The ruleset blocks the risky pull request.** The `lab-unsafe-files` pull request shows a new CodeQL alert with merging blocked, while **ZAP baseline** is green.

**Clean up**

Leave the `lab-unsafe-files` pull request open: the next lab closes it at the end. Keep the `security-gates` ruleset.
