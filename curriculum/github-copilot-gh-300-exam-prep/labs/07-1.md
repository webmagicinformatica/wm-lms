# Lab: Measure coverage and generate tests with /tests

**Goal**

You measure the test coverage of the course sample app, a small Python FastAPI to-do API. Then you use Copilot to generate unit tests and edge-case tests for `app/services.py`, and review each test so you keep only those that check behaviour you want.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, using your fork of the sample app. About 70% of the work happens in the VS Code interface and about 30% in the terminal.
- **Time:** about 15 minutes.
- **Cost:** nothing if you stay inside the free monthly Codespaces usage for personal accounts and use Copilot Free or a plan you already have.
  - Copilot Free has monthly limits on completions and chat requests. The labs in this section use roughly 10 to 20 chat requests in total. Check the current limits in the GitHub Copilot plans documentation.
  - The default model is enough. You don't need to pick a premium model.
  - **Before you start a Codespace**, check the Codespaces budget or spending limit in your GitHub billing settings. When it is set to zero, usage stops at the free quota instead of being charged. Billing page names change from time to time, so check the current Codespaces billing documentation if you can't find it.

**Before you start**

- You have completed **Lab: Turn on Copilot Free and open the sample app in a Codespace**. That means Copilot is enabled on your account and you have a fork of the sample app.
- You know how to open your fork in a Codespace (**Code > Codespaces > Create codespace on main**, or reopen an existing one from https://github.com/codespaces).
- You have watched **Testing with pytest** and **Generating unit and integration tests with Copilot**.

The planted bugs are in the sample app on purpose. Your files may differ in small details from the descriptions below. When they do, follow the idea of each step rather than the exact line.

## Measure the baseline

1. Go to your fork on github.com and select **Code > Codespaces**. Open your existing Codespace, or select **Create codespace on main**. Wait until the editor loads and the Copilot icon appears in the status bar at the bottom.
2. Open a terminal: **Terminal > New Terminal** from the menu (the ☰ icon at the top left in the browser).
3. Install pytest and the coverage plugin:

   ```bash
   python -m pip install pytest pytest-cov
   ```

   You should see pip download or confirm the packages and finish with a "Successfully installed" or "Requirement already satisfied" message.
4. If your fork has a `requirements.txt` file (check the Explorer), install the app's own dependencies as well:

   ```bash
   python -m pip install -r requirements.txt
   ```

5. Run the tests with coverage for the `app` package:

   ```bash
   python -m pytest --cov=app --cov-report=term-missing
   ```

   pytest prints one dot per passing test, then a coverage table with the columns **Name**, **Stmts**, **Miss**, **Cover** and **Missing**, and a **TOTAL** row at the end.
6. Write down the **TOTAL** percentage. This is your baseline. Also note which files have the lowest **Cover** value. `app/services.py` is usually one of them.

## Generate tests with /tests

7. Open `app/services.py` from the Explorer.
8. Open the Chat view. Either select the Copilot chat icon in the title bar, or press **Ctrl+Shift+P** (**Cmd+Shift+P** on macOS), type `Chat: Open Chat` and press Enter.
9. In the mode picker at the bottom of the chat input, choose **Ask**. Ask mode answers without changing your files, so you decide what goes into the project.
10. Type this prompt and press Enter:

    ```text
    /tests #file:app/services.py Use pytest. Put the tests in tests/test_services.py. One test per behaviour, with clear names.
    ```

11. Read the answer before you use it. For each test, ask yourself:
    - Does the test name describe a behaviour you actually want?
    - Does each assertion check the **correct** result, or only whatever the code does now?
12. Hover over the code block in the answer and use the insert action (for example **Insert into New File**). Save the file as `tests/test_services.py`. If you prefer, copy the block and paste it into a new file you create in the Explorer.
13. Run the new tests:

    ```bash
    python -m pytest tests/test_services.py -v
    ```

    The `-v` flag prints each test name with PASSED or FAILED.
14. Fix or delete any assertion you disagree with. To check that a test can catch a real mistake, temporarily change one return value in `app/services.py`. Run the test again and confirm it fails, then undo the change with **Ctrl+Z**. A test that still passes against broken code is testing the wrong thing.

> A failing test here is not always a bad test. If a test about dates fails, keep it for the next lab. It may have found the planted bug.

## Ask for edge-case tests

15. In the same chat, send this follow-up prompt:

    ```text
    Add pytest edge-case tests for #file:app/services.py covering: an empty title, a duplicate id, and a due date in the past. For each one, say in a comment what behaviour the test expects.
    ```

16. Compare each proposed test with how the app should behave:
    - **Empty title:** should creating a to-do with `""` or only spaces be rejected?
    - **Duplicate id:** should the second item be rejected, or replace the first one?
    - **Past due date:** should the item count as overdue?
17. Keep only the tests that check behaviour you want. Add them to `tests/test_services.py`. Delete any test that just repeats one you already have.
18. Run the whole suite:

    ```bash
    python -m pytest -v
    ```

    Some tests may fail. That is expected if they expose a real bug.

**Check your work**

You are done when all of these are true:

- You have written down the baseline **TOTAL** coverage.
- `tests/test_services.py` exists with reviewed unit tests and edge-case tests for an empty title, a duplicate id and a past due date.
- Every test that fails does so because it checks behaviour you want and the code gets it wrong, not because the test is wrong.

**Clean up**

Don't commit yet. Keep the Codespace, `tests/test_services.py` and your baseline number: the next lab uses a failing date test to find a bug. If you take a break, stop the Codespace from the Command Palette with `Codespaces: Stop Current Codespace`. Uncommitted files stay in a stopped Codespace.
