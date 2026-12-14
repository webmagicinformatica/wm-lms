# Lab: Open a draft pull request and suggest a change

**Goal**

You will create a branch from your issue, edit a file in the web editor, open a draft pull request that closes the issue, mark it ready for review, and leave a suggested change in the **Files changed** view.

**Where and cost**

- **Where:** the GitHub web UI only.
- **Time:** about 12 minutes.
- **Cost:** nothing.

**Before you start**

- Continue in `my-site` from **Lab: Add an issue form and plan an issue**. You need the open issue "Add a footer" and its number, `<n>`.
- Optional: a classmate or a second GitHub account. GitHub doesn't let you approve your own pull request. You will leave a review comment instead, and a second person can do the real approval if you have one.
- Keep your note open to write down the pull request number.

## Create a linked branch and open a draft pull request

1. On the issue page, find the **Development** section in the right-hand sidebar. Click **Create a branch**.
2. In the dialog, keep the suggested branch name (`<n>-add-a-footer`) and the branch source `main`. Under **What's next?**, choose **Checkout locally**, then click **Create branch**. A box shows the Git commands you would use on your own machine. You don't need them here, so close it. The **Development** section now shows the branch.
3. Go to the **Code** tab. Open the branch dropdown, which currently shows `main`, and choose `<n>-add-a-footer`.
4. Click `index.html`, then click the pencil icon (**Edit this file**).
5. Just above the closing `</body>` tag, add this footer. It contains a deliberate typo, "Buit", that you will fix through a review suggestion:

   ```html
   <footer>
     <p>Buit with Git and GitHub.</p>
   </footer>
   ```

6. Click **Commit changes...**, enter the message `Add footer to home page`, choose **Commit directly to the `<n>-add-a-footer` branch**, and click **Commit changes**.
7. A banner saying the branch had recent pushes appears near the top of the repository. Click **Compare & pull request**. If you don't see it, go to **Pull requests > New pull request**, set **base:** `main` and **compare:** `<n>-add-a-footer`, then click **Create pull request**.
8. Fill in:
   - Title: `Add a footer`
   - Description (replace `<n>` with your issue number):

     ```markdown
     Adds a one-line footer to the home page.

     Closes #<n>
     ```

9. Click the arrow next to **Create pull request** and choose **Create draft pull request**. Then click **Draft pull request**.
10. Write down the pull request number. Open the **Conversation** tab and look at the sidebar under **Development**: the issue is listed. Open the issue too. Its **Development** section now shows the pull request. The `Closes #<n>` keyword made this link, and it will close the issue when the pull request merges into `main`.

## Mark it ready and leave a suggested change

1. At the bottom of the **Conversation** tab, click **Ready for review**. The draft badge changes to **Open**.
2. Open the **Files changed** tab. Hover over the line `<p>Buit with Git and GitHub.</p>` and click the blue **+** that appears next to it.
3. In the comment box, click the **Add a suggestion** icon. It looks like a small file with plus and minus signs. A `suggestion` block appears with a copy of the line. Change it so the box reads:

   ````markdown
   Small typo in the footer.

   ```suggestion
     <p>Built with Git and GitHub.</p>
   ```
   ````

   Keep the same indentation as the original line. The suggestion replaces the whole line exactly as you write it.
4. Click **Start a review**. Your comment is saved as pending.
5. Click **Submit review** (on some screens it is **Finish your review** or **Review changes**). Choose **Comment**. **Approve** and **Request changes** are greyed out because this is your own pull request. Click **Submit review**.

If you have a classmate or a second account, you can get a real approval. Go to **Settings > Collaborators > Add people**, invite them, and ask them to accept the invitation. Then, from the pull request sidebar, request their review under **Reviewers**. They can leave the suggestion and choose **Approve**.

**Check your work**

You are done when:

- The pull request "Add a footer" is **Open** (not draft) and its **Development** section lists issue `#<n>`.
- **Files changed** shows your review comment with a suggestion that changes "Buit" to "Built".

**Clean up**

Nothing to remove. Leave the pull request open and the suggestion uncommitted: the next lab commits it and merges.
