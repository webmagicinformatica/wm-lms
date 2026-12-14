# Lab: Turn a vague prompt into a structured one

**Goal**

You ask Copilot Chat a vague question about the sample app and save the answer. Then you rewrite the prompt with a goal, context, constraints and an example, and compare the two answers side by side.

**Where and cost**

- **Environment:** a GitHub Codespace on your fork of the course sample app (the small Python FastAPI to-do API). You work in the browser.
- **Time:** about 12 minutes.
- **Cost:** the lab fits Copilot Free and the free monthly Codespaces usage that personal accounts get.
  - Copilot Free has monthly limits on chat messages and completions. The labs in this section use roughly 10 to 15 chat requests in total. Check the current limits in the GitHub Copilot plans documentation before you start.
  - Codespaces time counts against your free monthly quota while the codespace is running. Stop it when you take a break. Check your billing settings at **Settings > Billing and licensing** if you are not sure whether usage beyond the free quota can be charged.

**Before you start**

- Copilot is enabled for your account. You did this in the lab where you turned on Copilot. You can confirm it at **github.com > your avatar > Settings > Copilot**.
- You have a fork of the course sample app in your own account.
- Basic Git is enough. You only stage, commit and push.

## Open the sample app in a Codespace

1. On github.com, open your fork of the sample app.
2. Select **Code > Codespaces**.
   - If you have a codespace from an earlier lab, select its name to reopen it.
   - Otherwise select **Create codespace on main**.
3. Wait for VS Code to load in the browser. The Copilot icon in the status bar at the bottom should not show a warning. If it asks you to sign in, select **Sign in** and follow the prompts.
4. Open a terminal with **Terminal > New Terminal**. Run the tests to confirm the app works before you change anything:

   ```bash
   python -m pip install -r requirements.txt
   python -m pytest -q
   ```

   The install step prints either "Requirement already satisfied" lines or installs the packages. The test run ends with a line such as `5 passed`. The number depends on your copy of the app. Note it as your baseline. If any test fails here, fix or note it now, so that you don't blame Copilot for it later.
5. Find the files you will use in this section:
   - Press **Ctrl+Shift+F** (macOS: **Cmd+Shift+F**) and search for `/todos`. The result that starts with `@app.post` is the **create route**. In the sample app it is in `app/main.py`.
   - Look in `app/` for the Pydantic classes that define the to-do request body. In the sample app they are in `app/models.py`. If your copy has a separate `app/schemas.py`, use that file wherever these steps say "the schema file".

## Ask a vague question and save the answer

6. Open the Chat view. Select the chat icon in the title bar, or open the Command Palette (**Ctrl+Shift+P**, macOS **Cmd+Shift+P**) and run **Chat: Open Chat**.
7. In the mode picker under the chat input box, choose **Ask**. Ask mode answers without changing your files, which is what you want while you compare prompts.
8. Type exactly this and press **Enter**:

   ```text
   add validation
   ```

9. Read the answer. It is usually generic. It may guess which file you mean, pick a validation approach you don't use, or ask you a question back.
10. Save the answer for comparison:
    1. Select **File > New Text File** to open an untitled editor. Don't save it into the repository.
    2. In the Chat view, select the answer text, then right-click and choose **Copy**.
    3. Paste it into the untitled editor and type `--- Answer 1: vague prompt ---` above it.

## Rewrite the prompt with goal, context, constraints and an example

11. Start a fresh conversation so the first answer doesn't influence the second. Select **New Chat** (the **+** icon at the top of the Chat view), or type `/clear` and press **Enter**.
12. Keep the mode on **Ask**. Paste this prompt and press **Enter**:

    ```text
    Goal: add input validation to the request body for creating a to-do in this FastAPI app.
    Context: the create route is a POST route for /todos, and the request body is a Pydantic model.
    Constraints: use Pydantic field constraints, not manual if statements in the route. The title must be 1 to 200 characters after leading and trailing spaces are removed. Keep the existing response format. Do not add new dependencies.
    Example: the body {"title": "   "} must be rejected with HTTP 422, and the body {"title": "Buy milk"} must be accepted.
    ```

    The 200-character limit is an example rule for this exercise, not a FastAPI default.

13. Copy the answer into your untitled editor under `--- Answer 2: structured prompt ---`.
14. Compare the two answers with this table:

    | Check | Vague prompt | Structured prompt |
    |---|---|---|
    | Does it name the model or route it changes? | | |
    | Does it use Pydantic constraints? | | |
    | Does it follow the length rule and the trimming rule? | | |
    | Does it explain how to check the two example bodies? | | |

The structured prompt usually wins on every row. It still doesn't know the real field names, because you described the code instead of showing it. The next lab fixes that.

**Check your work**

You are done when your untitled editor holds both answers, labelled `Answer 1` and `Answer 2`, and you have filled in the comparison table for them.

**Clean up**

Keep the Codespace and leave the untitled comparison editor open without saving it: the next lab adds a third answer to it. If you take a break, stop the Codespace with **Codespaces: Stop Current Codespace** from the Command Palette. If the untitled editor is gone when you come back, open a new one and paste your notes again.
