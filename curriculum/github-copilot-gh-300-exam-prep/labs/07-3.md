# Lab: Refactor, document and commit with Copilot

**Goal**

You refactor the longest function in the sample app with inline chat and prove with the tests that its behaviour is unchanged. Then you generate docstrings and a README "Running tests" section, measure coverage against your baseline and commit all the work from this section.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, using your fork of the sample app.
- **Time:** about 12 minutes.
- **Cost:** a few chat requests from your Copilot allowance (Copilot Free is enough) and some of your free monthly Codespaces usage. Stop the Codespace at the end.

**Before you start**

Continue in your sample app Codespace from **Lab: Fix a date bug and an SQL injection with Copilot**. Have your baseline coverage number from the first lab of this section.

## Refactor the longest function with inline chat

1. Find the longest function in `app/services.py` (or in another file under `app/` if it is longer). The **Outline** section at the bottom of the Explorer helps you see the functions in a file.
2. Select the whole function.
3. Press **Ctrl+I** (**Cmd+I** on macOS) to open inline chat, and type:

   ```text
   Refactor this function for readability. Keep the behaviour and the signature exactly the same. Use small helper functions if useful.
   ```

4. Read the diff shown in the editor. Select **Accept** if it is clearer and keeps the same logic. Otherwise select **Discard** and try a more specific prompt.
5. Run the tests:

   ```bash
   python -m pytest -v
   ```

   All tests must pass. If one fails, the refactor changed the behaviour. Undo it with **Ctrl+Z** and try again.

## Docstrings and README

6. In `app/services.py`, select a function that has no docstring, press **Ctrl+I** and type `/doc`. Review the docstring. Make sure it describes what the function really does, including the date fix and any errors it raises. Accept it, then repeat for the other functions you changed.
7. Open `README.md`. In chat, ask:

   ```text
   Write a "Running tests" section for #file:README.md. Include installing pytest and pytest-cov and running: python -m pytest --cov=app --cov-report=term-missing
   ```

   Check that every command in the answer is one you actually ran. Paste the section into the README and save.
8. Measure coverage again:

   ```bash
   python -m pytest --cov=app --cov-report=term-missing
   ```

   Compare the **TOTAL** percentage with your baseline.

## Commit the work

9. Open **Source Control** in the Activity Bar (**Ctrl+Shift+G**). Select **+** (Stage All Changes) next to **Changes**.
10. Select the sparkle icon in the commit message box to generate a commit message with Copilot. Edit it so it mentions the tests, the date fix and the SQL fix.
11. Select **Commit**, then **Sync Changes** to push to your fork.

CLI fallback for the commit:

```bash
git add -A
git commit -m "Add tests, fix overdue date check and SQL injection in search, add docs"
git push
```

`git push` ends with a line that shows your branch being updated on your fork.

**Check your work**

You are done when all of these are true:

- `python -m pytest` reports every test as passed, with none failing.
- The coverage **TOTAL** is higher than your baseline.
- The date test passes, which shows the date-comparison bug is fixed.
- `app/search.py` passes user input as query parameters, not inside the SQL string, and the injection test in `tests/test_search.py` passes.
- Your fork on github.com shows the new commit with the tests, fixes, docstrings and README section.

**Clean up**

1. Stop the Codespace. In the Codespace, press **Ctrl+Shift+P** (**Cmd+Shift+P** on macOS) and run `Codespaces: Stop Current Codespace`. You can also go to https://github.com/codespaces, select **...** next to the Codespace and choose **Stop codespace**.
2. Optional: if you no longer need the Codespace, choose **Delete** from the same **...** menu. A stopped Codespace still uses storage, which counts against your free monthly usage. Your committed work is safe on your fork either way.
