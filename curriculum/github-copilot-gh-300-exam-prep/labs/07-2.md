# Lab: Fix a date bug and an SQL injection with Copilot

**Goal**

You use a failing test and its stack trace to find and fix a planted date-comparison bug with `/fix`. Then you ask Copilot to review `app/search.py` for security issues, replace its string-built SQL with a parameterised query and add a test that proves the fix holds.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, using your fork of the sample app.
- **Time:** about 15 minutes.
- **Cost:** a few chat requests from your Copilot allowance (Copilot Free is enough) and some of your free monthly Codespaces usage. The default model is enough.

**Before you start**

Continue in your sample app Codespace from **Lab: Measure coverage and generate tests with /tests**. Your new `tests/test_services.py` is still uncommitted. You have watched **Copilot for security and code quality**.

## Find and fix the date-comparison bug

1. Find a failing test that involves a due date. If none fails, add the past-due-date test from the previous lab, or ask chat:

   ```text
   Write a pytest test for #file:app/services.py that checks a to-do with a due date yesterday is reported as overdue, and one due tomorrow is not.
   ```

2. Run only the failing test so the output is short:

   ```bash
   python -m pytest tests/test_services.py -k overdue -v
   ```

   Change `overdue` to a word from your test's name if your test is named differently. pytest prints the failing assertion and a stack trace that ends at the line that failed.
3. Copy the failure output from the terminal: the assertion line and the stack trace.
4. In chat, paste it after this prompt:

   ```text
   /fix This test fails. Here is the output. Explain the cause first, then propose the smallest fix in #file:app/services.py.
   ```

   If the Python extension is installed, you can also open the **Testing** view (the flask icon in the Activity Bar), hover over the failing test and use the Copilot fix action when it is offered.
5. Read the explanation. Date bugs are often a reversed comparison (`<` instead of `>`), a comparison that includes or excludes "today" by mistake, or a date compared with a datetime. Make sure the explanation matches what you see in the code.
6. Apply the fix by hand or with the code block's apply action. Then run everything again:

   ```bash
   python -m pytest -v
   ```

   The date test should now pass, and no other test should break.

## Review app/search.py for security issues

7. Open `app/search.py`.
8. In chat, ask:

   ```text
   Review #file:app/search.py for security issues. List each issue with the line, the risk and a fix.
   ```

9. Copilot should point out that the SQL query is built by inserting user input into a string, for example with an f-string or `+`. This allows **SQL injection**, where crafted input changes the meaning of the query.
10. Replace the string-built query with a **parameterised query**. In a parameterised query, the SQL text contains placeholders, and the values are passed separately to the database driver. With Python's `sqlite3`, the placeholder is `?`. Other drivers use other styles, such as `%s`, so follow the driver your file already imports. For a `LIKE` search, add the `%` signs to the value, not to the SQL text.
11. If you want to see the difference first, run this self-contained demo in the terminal. It uses an in-memory database and does not touch your app:

    ```bash
    python - <<'EOF'
    import sqlite3

    conn = sqlite3.connect(":memory:")
    conn.execute("CREATE TABLE todos (id INTEGER PRIMARY KEY, title TEXT)")
    conn.executemany("INSERT INTO todos (title) VALUES (?)", [("buy milk",), ("pay rent",)])

    term = "x' OR '1'='1"

    unsafe = f"SELECT id, title FROM todos WHERE title = '{term}'"
    print("string-built:", conn.execute(unsafe).fetchall())

    safe = "SELECT id, title FROM todos WHERE title = ?"
    print("parameterised:", conn.execute(safe, (term,)).fetchall())
    EOF
    ```

    The string-built line prints both rows, because the input rewrote the query. The parameterised line prints an empty list, because the input was treated as plain text.
12. Ask chat to add a test that proves your fix holds:

    ```text
    Write a pytest test for #file:app/search.py that searches for "x' OR '1'='1" and asserts that no unrelated to-dos are returned. Put it in tests/test_search.py.
    ```

    Review the test, save it as `tests/test_search.py` and run `python -m pytest -v`.

Remember the limit: a Copilot review is a helpful check, but it does not replace code scanning or secret scanning. Copilot Autofix for code scanning alerts is a separate GitHub Advanced Security feature.

**Check your work**

You are done when all of these are true:

- The date test passes, which shows the date-comparison bug is fixed.
- `app/search.py` passes user input as query parameters, not inside the SQL string, and the injection test in `tests/test_search.py` passes.
- `python -m pytest -v` reports no failures.

**Clean up**

Don't commit yet. Keep the Codespace and all your uncommitted changes: the next lab refactors, documents and commits everything. If you take a break, stop the Codespace from the Command Palette with `Codespaces: Stop Current Codespace`.
