# Lab: Accept a completion word by word and add type hints with inline chat

**Goal**

You open the course sample app, a small Python FastAPI to-do API, and record a test baseline. Then you write a `validate_title` function from a comment, accepting Copilot's code completion one word at a time, and use inline chat to add type hints to `app/models.py`.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, on your fork of the sample app.
- **Time:** about 13 minutes.
- **Copilot plan:** Copilot Free is enough. Copilot Free has monthly limits on completions and chat requests. Check the current GitHub Copilot plans page for the limits. Verified students and teachers may get Copilot Pro at no cost.
- **Codespaces:** personal accounts get a free monthly allowance of Codespaces usage. Check the current Codespaces billing documentation for the amounts. A running Codespace uses that allowance, so stop it when you take a break. Do not choose a larger machine type than the default.
- **Model:** keep the default model in the chat model picker. Some other models count as premium requests.

**Before you start**

- You have a GitHub account with Copilot enabled: **Settings > Copilot** on github.com shows Copilot Free or a paid plan.
- You have a fork of the course sample app. If you completed the labs in the first section, use that fork.
- Copilot generates different code each time. Your suggestions will not exactly match the examples here. Read and judge what you get, as you would with a colleague's code.

These are the VS Code shortcuts you will use in this section's labs:

| Action | Windows / Linux | macOS |
|---|---|---|
| Accept a whole suggestion | `Tab` | `Tab` |
| Accept the next word | `Ctrl+Right Arrow` | `Cmd+Right Arrow` |
| Next / previous alternative | `Alt+]` / `Alt+[` | `Option+]` / `Option+[` |
| Open inline chat | `Ctrl+I` | `Cmd+I` |
| Open the chat view | `Ctrl+Alt+I` | `Ctrl+Cmd+I` |
| Command Palette | `Ctrl+Shift+P` | `Cmd+Shift+P` |

Your browser may take some shortcuts for itself. If a shortcut does nothing, open the **Command Palette** and type the action instead, for example "chat" or "inline chat".

## Open the sample app and record a baseline

1. On github.com, open your fork of the sample app.
2. Select **Code > Codespaces > Create codespace on main**. If a Codespace already exists for this fork, select it to reopen it.
3. Wait for VS Code to load in the browser. Check the Copilot icon in the status bar at the bottom of the window. If it shows a warning or asks you to sign in, select it and follow the prompts.
4. Open the terminal with **Terminal > New Terminal** from the menu (the three-line icon at the top left). Install the dependencies and run the tests:

   ```bash
   pip install -r requirements.txt
   python -m pytest
   ```

   You should see pytest collect the existing tests and print a summary line such as "N passed". If the README gives different install or test commands, use those. Note the result. One test may fail because of the planted pagination bug. That is expected.

## A function from a comment, accepted word by word

5. In the **Explorer** (the file icon in the left bar), open `app/utils.py`.
6. Go to the end of the file, add a blank line, and type this comment exactly:

   ```python
   # validate_title: return the title without surrounding spaces.
   # Raise ValueError if it is empty or longer than 200 characters.
   ```

7. Press `Enter` and type `def validate_title(`. Stop typing and wait a moment. Grey ghost text should appear with the rest of the function.
8. Do **not** press `Tab`. Instead, press `Ctrl+Right Arrow` (`Cmd+Right Arrow` on macOS) several times. Each press accepts one more word of the suggestion. Accepting word by word is useful when you want only part of a suggestion. If your browser takes the shortcut, hover over the ghost text and use **Accept Word** from the small toolbar that appears.
9. Once the signature line is accepted, wait for the next suggestion. Press `Alt+]` (`Option+]`) to cycle through alternatives, or use the arrows and the counter, for example "1/3", in the hover toolbar. Pick the version closest to the comment and press `Tab` to accept it.
10. Read the result and check that it strips spaces, rejects an empty title and rejects a title longer than 200 characters. Edit it by hand if anything is missing. A correct result looks like this:

    ```python
    def validate_title(title: str) -> str:
        """Return the title without surrounding spaces.

        Raise ValueError if it is empty or longer than 200 characters.
        """
        cleaned = title.strip()
        if not cleaned:
            raise ValueError("Title must not be empty")
        if len(cleaned) > 200:
            raise ValueError("Title must be 200 characters or fewer")
        return cleaned
    ```

11. Save the file with `Ctrl+S` (`Cmd+S`). Test it in the terminal:

    ```bash
    python -c "from app.utils import validate_title; print(validate_title('  Buy milk  '))"
    python -c "from app.utils import validate_title; validate_title('   ')"
    ```

    The first command prints `Buy milk`. The second ends with `ValueError: Title must not be empty`, or the message your version uses.

## Type hints with inline chat

12. Open `app/models.py`.
13. Select all the code with `Ctrl+A` (`Cmd+A`).
14. Press `Ctrl+I` (`Cmd+I`) to open inline chat above the selection.
15. Type this prompt and press `Enter`:

    ```text
    Add type hints to every function, parameter, return value and class attribute in this file. Do not change any behaviour or names.
    ```

16. Copilot shows the proposed change as a diff in the editor. Removed lines are marked in red and added lines in green. Review each change:
    - Do the types match how the values are used, for example `str` for a title and an optional date for a due date?
    - Did any logic, name or default value change? If so, reject that change.
17. Keep the change with the button labelled **Accept** or **Keep**, depending on your VS Code version. If the diff changed behaviour, discard it with **Discard** or **Undo**, then ask again with a more specific prompt.
18. Save the file and run `python -m pytest`. The results should be the same as your baseline.

**Check your work**

You are done when all of these are true:

- `validate_title` in `app/utils.py` returns `Buy milk` for `'  Buy milk  '` and raises `ValueError` for a blank title.
- `app/models.py` has type hints, and its behaviour is unchanged.
- `python -m pytest` gives the same result as your baseline.

**Clean up**

Don't commit or discard anything yet. Keep the Codespace and your uncommitted changes in `app/utils.py` and `app/models.py`: the next lab uses them, and you commit them at the end of this section. If you take a break, stop the Codespace with **Codespaces: Stop Current Codespace** from the Command Palette. Uncommitted changes stay in a stopped Codespace.
