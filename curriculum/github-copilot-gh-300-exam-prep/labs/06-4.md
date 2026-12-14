# Lab: Create a prompt file and use it to add PATCH /todos/{id}

**Goal**

You turn a repeated task, adding a new endpoint with its schema and tests, into a reusable prompt file. You run it in agent mode to build a `PATCH /todos/{id}` endpoint, review every change, and commit the endpoint together with your instructions and prompt files.

**Where and cost**

- **Environment:** a GitHub Codespace on your fork of the course sample app.
- **Time:** about 13 minutes.
- **Cost:** a few chat requests from your Copilot allowance (Copilot Free is enough) and some of your free monthly Codespaces usage.
  - On a paid Copilot plan, agent requests can use premium requests. The number depends on the model you pick. Check the current premium request documentation.
  - Stop the Codespace at the end (see **Clean up**).

**Before you start**

Continue in your sample app Codespace from **Lab: Write repository custom instructions and check they are used**. The file `.github/copilot-instructions.md` is saved but not yet committed.

## Create the prompt file

1. Right-click `.github`, choose **New Folder** and name it `prompts`.
2. Right-click `prompts`, choose **New File** and name it `new-endpoint.prompt.md`.
3. Paste this content and save:

   ```markdown
   ---
   description: Add a FastAPI endpoint with its schema and pytest tests
   ---
   Add the endpoint described in my chat message to this FastAPI to-do API.

   1. Add or update the Pydantic schema for the request body and the response.
   2. Add the route next to the existing to-do routes.
   3. Return HTTP 404 with HTTPException when the to-do does not exist.
   4. Add pytest tests in tests/ for a successful call, a missing id and an invalid body.
   5. Run the tests and fix any failure you caused.

   Follow the repository instructions. Do not change unrelated code.
   ```

   Prompt files can also set the chat mode, the model and the tools in this header. The names of those fields have changed between VS Code releases, so check the VS Code documentation on prompt files before you add any.

## Run the prompt file in agent mode

4. Start a new chat (**+**). In the mode picker, choose **Agent**, so that Copilot can edit files and run the tests.
5. Type `/new-endpoint`. It appears in the list as you type, so select it from there. Then add the endpoint description after it on the same line and press **Enter**:

   ```text
   /new-endpoint PATCH /todos/{id} that updates only the fields sent in the body; every to-do field in the body is optional
   ```

   If `/new-endpoint` doesn't appear in the list, run **Chat: Run Prompt** from the Command Palette and choose `new-endpoint`. If it still isn't listed, search **Settings** for `prompt files` and make sure prompt files are enabled and that `.github/prompts` is one of the locations.

6. When the agent asks to run a terminal command, such as `python -m pytest`, read the command first. Approve it only if it does what you expect.
7. Review every change before you keep it:
   - Open each changed file from the list in the chat response and read the diff.
   - Check that the route uses type hints and `Depends`, and that a missing id returns 404.
   - Check that the tests assert the real behaviour. For example, a field that is not sent should stay unchanged.
   - Select **Keep** for changes you agree with and **Undo** for any you don't.
8. Run the tests yourself:

   ```bash
   python -m pytest -q
   ```

   Every test should pass, and the summary line should show more tests than the baseline you noted at the start of the section.

## Commit your work

9. Open **Source Control** with **Ctrl+Shift+G** (macOS **Cmd+Shift+G**).
10. Check the list of changes. It should contain:
    - `.github/copilot-instructions.md`
    - `.github/prompts/new-endpoint.prompt.md`
    - the changed app file or files
    - the new or changed test file

    The untitled comparison file is not listed, because you never saved it.
11. Hover over **Changes** and select **+** (**Stage All Changes**).
12. In the message box, type:

    ```text
    Add Copilot instructions, a new-endpoint prompt file and PATCH /todos/{id}
    ```

    You can also use the sparkle icon in the message box to generate a message, then edit it.
13. Select **Commit**, then **Sync Changes** (or **Publish Branch**) to push.

**Terminal fallback:**

```bash
git status
git add .github/copilot-instructions.md .github/prompts/new-endpoint.prompt.md app tests
git commit -m "Add Copilot instructions, a new-endpoint prompt file and PATCH /todos/{id}"
git push
```

`git status` lists the changed files. `git commit` prints a summary line with the number of files changed. `git push` ends with a line showing your branch being updated on GitHub.

**Check your work**

You are done when all of the following are true:

1. **The instructions file and the prompt file are committed.** On github.com, open your fork and confirm that `.github/copilot-instructions.md` and `.github/prompts/new-endpoint.prompt.md` are on the main branch. You can also run this command:

   ```bash
   git log --stat -1
   ```

   It should list both files and the endpoint changes in your latest commit.
2. **A chat answer lists the instructions file in its references.** The **Used n references** list from the previous lab shows `.github/copilot-instructions.md`.
3. **The endpoint works.** `python -m pytest -q` passes, and it includes tests for `PATCH /todos/{id}`.

**Clean up**

1. Close the untitled comparison editor and choose **Don't Save**.
2. Stop the Codespace so it stops using your free hours. Use one of these:
   - Open the Command Palette and run **Codespaces: Stop Current Codespace**.
   - On github.com, go to **Your codespaces** (`https://github.com/codespaces`), select **...** next to the codespace and choose **Stop codespace**.
   - From a terminal on your own machine with the GitHub CLI installed:

     ```bash
     gh codespace stop
     ```

     If you have more than one codespace, it asks you to choose one.

Keep the committed files. Later labs build on the same fork.
