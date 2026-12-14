# Lab: Chat on your fork, a pull request summary and a Copilot review

**Goal**

You use Copilot in the browser to explore your fork of the course sample app, a small Python FastAPI to-do API. Then you open a pull request with a summary that Copilot writes, request a Copilot code review and respond to each comment.

**Where and cost**

- **Environment:** the GitHub web UI. A terminal is only needed for the optional CLI fallback.
- **Time:** about 14 minutes.
- **Cost:** chat on GitHub.com works with Copilot Free. Pull request summaries and Copilot code review depend on your plan. Check the current plans comparison page in the GitHub Copilot documentation before you start. You do not need to buy anything. If your plan does not include a feature, read through those steps and skip them. Verified students and teachers may be able to get Copilot Pro at no cost.

| Part | What it needs |
|---|---|
| Chat on your fork | Any Copilot plan, including Free |
| Pull request summary | A plan that includes pull request summaries (check the plans page) |
| Copilot code review | A plan that includes code review (optional) |

**Before you start**

1. Sign in to github.com with the account you use for this course.
2. Open your fork of the course sample app. This is the fork you made when you turned on Copilot. If you do not have one yet, fork the sample app now: use **Fork > Create fork** on the sample app's repository page.
3. Confirm your Copilot plan. Click your profile picture, then **Settings > Copilot**. The page shows which plan you have.

## Ask Copilot about the repository

1. On your fork's main page (the **Code** tab), click the **Copilot** icon next to the search box at the top of the page. The Copilot chat panel opens.
2. Check that the conversation is scoped to your fork. The repository name should appear in the chat as the attached context. If it does not, use the panel's attach or add-context control to add your fork.
3. Type this prompt and press Enter:

   ```text
   How are the API routes in this repository organised? Which file defines them, and how is the FastAPI app created?
   ```

4. Read the answer. Then expand the **references** list under it. This list shows the files Copilot used to build the answer.
5. Click the reference for the file that defines the routes. It is most likely `app/main.py`. The file opens in the browser.
6. Compare what you see in the file with what Copilot said. Note one thing it got right and anything it got wrong or left out.
7. Keep a note of the main files and what each one does. You will use this note in the README edit next.

## Edit the README and open a pull request with a generated summary

8. Go back to the **Code** tab and click `README.md`.
9. Click the **pencil icon** (**Edit this file**).
10. At the end of the file, add a short section based on your notes. For example:

    ```markdown
    ## Project layout

    - `app/main.py`: creates the FastAPI app and defines the routes
    - `app/models.py`: the data models for a to-do item
    - `tests/`: the pytest tests
    ```

    Adjust the lines so they match the files your fork really has.

11. Click **Commit changes...**. In the dialog, set the following:
    - **Commit message:** `Add project layout to README`
    - Select **Create a new branch for this commit and start a pull request**.
    - **Branch name:** `docs/project-layout`
12. Click **Propose changes**.
13. On the **Comparing changes** page, check the **base repository** first. In a fork, it often defaults to the original sample app's repository. Change it to your fork:
    - **base repository:** `<your-username>/<your-fork>`
    - **base:** `main`
    - **compare:** `docs/project-layout`
14. Click **Create pull request** to open the form.
15. In the description box toolbar, click the **Copilot** icon and choose **Summary**. Copilot reads the diff and writes a summary into the description.
16. Read the summary and correct anything that is inaccurate or too vague. You are responsible for the text, just as you are for code.
17. Click **Create pull request**.

If the Copilot icon does not appear in the description toolbar, your plan does not include pull request summaries. Write a two-sentence summary yourself and continue.

**CLI fallback.** Use this if you prefer a terminal, for example in a Codespace on your fork. Run it in the repository folder:

```bash
gh repo set-default "$GITHUB_REPOSITORY"
git switch -c docs/project-layout
printf '\n## Project layout\n\n- `app/main.py`: creates the FastAPI app and defines the routes\n' >> README.md
git add README.md
git commit -m "Add project layout to README"
git push -u origin docs/project-layout
gh pr create --base main --title "Add project layout to README" --body "Adds a short project layout section to the README."
```

What each part does and what to expect:

- `gh repo set-default` makes your fork the base for new pull requests. In Codespaces, `$GITHUB_REPOSITORY` already holds your fork's name.
- The last command prints the URL of the new pull request.
- The CLI cannot generate the summary. Open the pull request in the browser, click **Edit** on the description, and use the **Copilot** icon there.

## Request a Copilot code review (if your plan includes it)

18. On your pull request, find **Reviewers** in the right sidebar and click the gear icon.
19. Select **Copilot**. The review starts automatically.
20. Wait until Copilot's review appears in the **Conversation** tab. Refresh the page if needed.
21. Open the **Files changed** tab and read each Copilot comment. Handle each one in one of two ways:
    - **Apply it.** If the comment contains a suggested change you agree with, click **Commit suggestion**, then **Commit changes**.
    - **Dismiss it.** If you disagree, reply with a one-line reason. For example: `Keeping this wording because it matches the file names exactly.`
22. Click **Resolve conversation** on every Copilot comment.
23. Notice what kind of review Copilot left. It leaves a comment review, not an approval. If a branch rule requires an approving review, a person must still give it.

Note that a README-only change may get few or no comments. That is a normal result.

**Check your work**

You are done when both of these are true:

- Your README pull request has a Copilot-generated summary in its description, reviewed and corrected by you. If your plan lacks summaries, the pull request has your own written summary instead.
- Each Copilot review comment on the pull request has been applied or answered with a reason, and every one is resolved. This only applies if your plan includes code review.

**Clean up**

The next labs don't need this pull request. Merge it with **Merge pull request** if you want to keep the change, or click **Close pull request**. Either way, click **Delete branch** afterwards. If you used a Codespace for the CLI fallback, stop it from `https://github.com/codespaces` (**...** menu, **Stop codespace**). Keep your fork: the next lab uses it.
