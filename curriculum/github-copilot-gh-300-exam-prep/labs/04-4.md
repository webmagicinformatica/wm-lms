# Lab: Build an endpoint with agent mode and approve each command

**Goal**

You ask Copilot in agent mode to build a `GET /todos/overdue` endpoint with tests. The agent plans the work, edits files and asks to run terminal commands, and you approve each one. Then you undo one agent change you disagree with, keep the rest and commit the work from this section.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, on your fork of the sample app.
- **Time:** about 15 minutes.
- **Copilot plan:** Copilot Free is enough. Agent mode uses chat requests, so a long agent session uses more of your monthly allowance. Check the current GitHub Copilot plans page for the limits.
- **Codespaces:** this uses your free monthly Codespaces allowance. Stop the Codespace when you finish (see **Clean up**).
- **Model:** keep the default model in the chat model picker. Some other models count as premium requests.

**Before you start**

Continue in your sample app Codespace from **Lab: Add a priority field across files in edit mode**. Your `validate_title`, type hint and `priority` changes are still uncommitted.

## Build GET /todos/overdue in agent mode

1. In the chat view, select **New Chat** (the `+` icon) so the earlier conversation does not affect this task.
2. Set the mode picker to **Agent**.
3. Type this prompt and press `Enter`:

   ```text
   Add a GET /todos/overdue endpoint that returns to-dos whose due date is before today and that are not completed. Use the existing field names. Add pytest tests for an overdue item, an item due today, an item with no due date and a completed item. Then run pytest and fix any failures.
   ```

4. Watch the agent work. It reads files, edits them, and then asks to run terminal commands such as `python -m pytest`.
5. Each time it asks to run a command, read the command first:
   - Approve it with **Allow** (or **Continue**, depending on your version) only if you understand it and it stays inside the project, for example running tests or installing a package listed in `requirements.txt`.
   - Choose **Skip** or **Cancel** for anything unexpected, such as deleting files, installing packages you don't recognise or changing files outside the repository.
   - Approve one command at a time. Do not choose an option that allows all commands automatically.
6. Let the agent run pytest and fix its own failures until the tests pass. If it keeps going round in a loop, stop it with the **Stop** button and give it a more specific follow-up.
7. Review the result. One point to check carefully: in FastAPI, routes are matched in the order they are declared. `GET /todos/overdue` must be declared **before** a route such as `GET /todos/{id}`. Otherwise the word "overdue" is treated as an id and the request fails. If the order is wrong, ask the agent to fix it, or move the route yourself.

## Undo one agent change and keep the rest

8. In the chat view, look at the list of files the agent changed. Open each one and read its diff.
9. Find one change you disagree with. For example:
   - an edit to a file the task did not need,
   - a reformatted block,
   - a new dependency,
   - a test you think is weak.
10. Undo just that change. In the editor, use the **Undo** control on that change or on that file. Keep the other changes with **Keep**.
11. If you have already kept everything, undo it in the terminal instead. Replace the path with the file you want to restore:

    ```bash
    git restore app/some_file.py
    ```

    This discards uncommitted changes to that file only. Do not restore `app/utils.py` or `app/models.py` this way, because that would also remove your earlier work.
12. Run the tests again:

    ```bash
    python -m pytest
    ```

    All tests should pass. If they don't, the change you undid was needed. Restore a working state, or choose a different change to undo.

## Commit the work

13. Open **Source Control** (`Ctrl+Shift+G`).
14. Review the remaining changed files one last time.
15. Select **+** next to **Changes** to stage them all.
16. In the **Message** box, type `Add validate_title, type hints, priority field and overdue endpoint`.
17. Select **Commit**, then **Sync Changes** to push to your fork.

CLI fallback:

```bash
git add -A
git commit -m "Add validate_title, type hints, priority field and overdue endpoint"
git push
```

**Check your work**

You are done when all of these are true:

- **The new endpoint exists.** `GET /todos/overdue` is defined in the routes file and appears on the `/docs` page when the app runs (`uvicorn app.main:app --reload`, then open port 8000 and add `/docs`).
- **pytest passes.** `python -m pytest` reports all tests passed, including the new overdue tests.
- **The commit history shows the pagination fix.** Run:

  ```bash
  git log --oneline -5
  ```

  The list includes "Fix off-by-one error in pagination" as its own commit, followed by your feature commit.

**Clean up**

Stop the Codespace so it stops using your free monthly allowance:

1. In the Codespace, open the **Command Palette** (`Ctrl+Shift+P`), type `Codespaces: Stop Current Codespace` and press `Enter`.
2. Or go to github.com/codespaces, select **...** next to the Codespace and choose **Stop codespace**.

CLI fallback, from any terminal where the GitHub CLI is signed in:

```bash
gh codespace stop
```

Choose the Codespace when prompted. Your commits are already pushed, so you can also delete the Codespace from the same **...** menu if you no longer need it. Keep your fork: later labs use it.
