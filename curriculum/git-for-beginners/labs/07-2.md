# Lab: Require code owner review with CODEOWNERS

**Goal**

You will add a CODEOWNERS file that makes you the owner of every HTML file, merge it through a pull request with your bypass, turn on **Require review from Code Owners**, and see the requirement on a new pull request.

**Where and cost**

- **Where:** the GitHub web UI only.
- **Time:** about 10 minutes.
- **Cost:** nothing on a free account with a public `my-site`.

**Before you start**

- Continue in `my-site` from **Lab: Protect main with a ruleset and test a direct push**. The `protect-main` ruleset must be Active.
- Know your GitHub username. In this lab it appears as `your-username`; replace it with your own every time.

## Add a CODEOWNERS file and require code owner review

`main` is now protected, so the CODEOWNERS file also has to arrive through a pull request.

1. Go to the **Code** tab of `my-site`, then select **Add file > Create new file**.
2. In the file name box, type `.github/CODEOWNERS`. Typing the `/` turns `.github` into a folder.
3. Paste this content and replace `your-username` with your GitHub username:

   ```text
   # Every HTML file in the repository is owned by this user
   *.html @your-username
   ```

4. Select **Commit changes...**. In the dialog:
   - **Commit message**: `Add CODEOWNERS for HTML files`
   - Choose **Create a new branch for this commit and start a pull request**.
   - Branch name: `add-codeowners`
   - Select **Propose changes**.
5. On the **Open a pull request** page, select **Create pull request**.
6. Scroll down to the merge box. It says merging is blocked because a review is required. Tick **Merge without waiting for requirements to be met (bypass rules)**. The exact wording may differ slightly.
7. Open the arrow on the merge button and choose **Squash and merge**. A merge commit is not allowed because the ruleset requires linear history. Then select the merge button and confirm.
8. Open `.github/CODEOWNERS` on `main`. If GitHub shows a warning that the file contains errors, the username is usually misspelled. Fix it through another pull request.
9. Go to **Settings > Rules > Rulesets > protect-main**. Under **Require a pull request before merging**, tick **Require review from Code Owners**, then select **Save changes**.

## Test the rule with a change to an HTML file

1. On the **Code** tab, open `index.html` and select the pencil icon (**Edit this file**).
2. Change any visible text, for example a heading.
3. Select **Commit changes...**:
   - **Commit message**: `Test code owner review`
   - Choose **Create a new branch for this commit and start a pull request**.
   - Branch name: `test-codeowners`
   - Select **Propose changes**, then **Create pull request**.
4. Read the merge box. It now lists the review requirement, including a line about **code owner review**.
5. Open the **Files changed** tab. Next to `index.html` you will see a small shield icon. Hover over it to see that the file is owned by you through the CODEOWNERS file.

Leave this pull request open. It is evidence for the checks at the end of this section.

**Check your work**

You are done when:

- `.github/CODEOWNERS` is on `main` with no error warning.
- The ruleset shows **Require review from Code Owners** ticked.
- The open `test-codeowners` pull request's merge box mentions code owner review, and **Files changed** shows the shield icon on `index.html`.

**Clean up**

Nothing to remove yet. Keep the open `test-codeowners` pull request and the ruleset: the next lab finishes the section and closes it. If `add-codeowners` was not deleted automatically, use **Delete branch** on its merged pull request.
