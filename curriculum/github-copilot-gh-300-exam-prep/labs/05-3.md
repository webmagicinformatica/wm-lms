# Lab: Build a Copilot Space from your repository files

**Goal**

You create a Copilot Space that holds chosen files from your fork of the sample app and an optional instruction. Then you ask it a question and check that its answer is grounded in those files.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 7 minutes.
- **Cost:** Copilot Spaces work with any Copilot plan, including Copilot Free. Confirm this in the current Spaces documentation.

**Before you start**

Continue on your fork from **Lab: Write an issue and hand it to the Copilot coding agent**. Have your notes from the first lab of this section about which file defines the routes.

## Create the Space

1. Go to `https://github.com/copilot/spaces` and click **Create space**.
2. Fill in the form:
   - **Name:** `todo-api-guide`
   - **Owner:** your personal account
3. Click **Create**.
4. Use the option to add sources (files or repositories). Choose your fork, then select `README.md` and `app/main.py`.
5. Optionally, add a short instruction in the Space's instructions field. For example: `Answer for a developer new to this FastAPI project. Point to the exact file to edit.`

## Ask the Space a question

6. In the Space's chat box, ask:

   ```text
   How do I add a new route to this app? List the steps and the file I should change.
   ```

7. Check that the answer lists `app/main.py` or `README.md` in its references. Then check that the steps match what you saw when you asked Copilot about the routes in **Lab: Chat on your fork, a pull request summary and a Copilot review**.

**Check your work**

You are done when the Space `todo-api-guide` answers the route question with references to its files.

**Clean up**

1. **Space.** If you no longer need it, open `https://github.com/copilot/spaces`, open `todo-api-guide`, find the option to delete it in the Space's settings or menu, and confirm.
2. **Earlier work.** If you skipped the clean-up in the earlier labs of this section, do it now: close or merge the README pull request and the agent's pull request, delete their branches, and close the issue if its work was not merged.
3. **Codespace.** If you used a Codespace for the CLI fallbacks, stop it: go to **Codespaces** at `https://github.com/codespaces`, open the **...** menu next to it and choose **Stop codespace**.

Keep your fork: later labs use it.
