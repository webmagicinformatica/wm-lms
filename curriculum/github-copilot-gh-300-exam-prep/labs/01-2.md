# Lab: First suggestions, a chat question and a commit

**Goal**

You write a small function from a Copilot suggestion, and ask Copilot Chat to describe the project. You also switch completions off and on for one language. At the end, the new function is committed to your fork.

**Where and cost**

- **Environment:** your GitHub Codespace, which runs VS Code in your browser.
- **Time:** about 11 minutes.
- **Cost:** none if you stay inside the Copilot Free limits and the free monthly Codespaces usage. This lab uses only a few completions and chat messages.

**Before you start**

Continue in your sample app Codespace from **Lab: Turn on Copilot Free and open the sample app in a Codespace**. If you stopped it, reopen it from `https://github.com/codespaces` and check that the Copilot status icon shows you signed in.

## Write a function from a suggestion

1. In the **Explorer**, open `app/utils.py`.
2. Go to the end of the file and add two blank lines.
3. Type this function name and docstring exactly. Then press **Enter** after the closing quotes and stop typing:

    ```python
    def slugify_title(title: str) -> str:
        """Convert a to-do title into a URL-friendly slug: lowercase, spaces become hyphens, and other punctuation is removed."""
    ```

4. Wait a moment. Grey **ghost text** appears below the docstring. This is Copilot's suggested body for the function.
    - If nothing appears after a few seconds, trigger a suggestion with `Alt+\` (Windows and Linux) or `Option+\` (macOS).
5. **View the alternatives before you accept.** Hover the mouse over the ghost text. A small toolbar appears with arrows and a counter such as "1/2".
    - Select the arrows to move between suggestions.
    - You can also press `Alt+]` and `Alt+[` (Windows and Linux) or `Option+]` and `Option+[` (macOS).
    - Some suggestions have only one option. That is normal.
6. Choose the suggestion you think is clearest and press **Tab** to accept it. Press **Esc** if you want to reject all of them and try again.
7. **Read the accepted code as you would read a colleague's code.** Check that it lowercases the title, turns spaces into hyphens and removes other punctuation. Edit anything you disagree with. You are responsible for this code, not Copilot.
8. Save the file with `Ctrl+S` (or `Cmd+S`).
9. Test the function in the terminal. If the terminal is not open, use **Terminal > New Terminal** from the menu (the icon with three lines, top left). Run this from the repository root:

    ```bash
    python -c "from app.utils import slugify_title; print(slugify_title('Buy milk & eggs'))"
    ```

    - You should see a slug such as `buy-milk-eggs`. The exact result depends on the code you accepted.
    - If the output looks wrong, fix the function and run the command again.
    - If you see `ModuleNotFoundError`, run `pip install -r requirements.txt` first, then repeat the command.

## Ask Copilot Chat about the project

10. Open the **Chat** view. Select the Copilot chat icon at the top of the window, or press `Ctrl+Alt+I` (Windows and Linux) or `Ctrl+Cmd+I` (macOS).
11. If the chat box has a mode picker, choose **Ask**. This mode answers questions without changing files.
12. Type this prompt and press **Enter**:

    ```text
    #codebase Explain what this project does and how it is structured. List the main folders and files and say what each one is for.
    ```

    `#codebase` tells Copilot to search the whole repository for context. If your editor doesn't offer `#codebase`, start the prompt with `@workspace` instead.
13. Read the answer. It should say that this is a FastAPI to-do API. It should also name the main parts, such as the `app` folder, the routes, the models and the tests.
14. Expand the **references** list under the answer, if one is shown. It lists the files Copilot used. Compare the answer with the files in the Explorer. If something in the answer doesn't match a real file, treat that part as wrong.

## Turn completions off and on for Markdown

15. Open `README.md` from the Explorer.
16. Select the **Copilot icon** in the status bar. In the menu, find the code completions options. There is one for all files and one for the language of the current file, which is Markdown here.
17. Check the current state of the Markdown option. Markdown completions are off by default in many setups.
    - If Markdown completions are **off**, turn them **on** first.
    - Then go to the end of `README.md`, type `To run the tests, ` and wait a few seconds.
    - Grey ghost text may appear. Suggestions in prose are less frequent than in code, so it may not.
18. Turn Markdown completions **off** in the same menu.
19. Type a few more words at the end of `README.md` and wait a few seconds. Confirm that no ghost text appears. Open `app/utils.py` and confirm that completions still work there, because only Markdown is turned off.
20. Go back to `README.md` and press `Ctrl+Z` (or `Cmd+Z`) until the text you typed is gone. Don't save the README with test text in it.
21. Open the Copilot status menu again and turn Markdown completions back **on**.

**Settings fallback.** The same switch is stored in the `github.copilot.enable` setting. Open the Command Palette with `Ctrl+Shift+P` (or `Cmd+Shift+P`), run **Preferences: Open User Settings (JSON)**, and add or edit this entry. Keep a comma between it and any other entries.

```json
"github.copilot.enable": {
  "*": true,
  "markdown": false
}
```

`"*": true` keeps completions on for every language. `"markdown": false` turns them off for Markdown only. Change `false` to `true` to turn them back on.

## Commit the new function

22. Open the **Source Control** view with `Ctrl+Shift+G` (or the branch icon in the left bar).
23. Under **Changes** you should see only `app/utils.py`. If `README.md` is also listed, right-click it and choose **Discard Changes**.
24. Hover over `app/utils.py` and select **+** (Stage Changes).
25. In the **Message** box, type: `Add slugify_title helper to utils`
26. Select **Commit**. Then select **Sync Changes**, or **Push** in the Source Control menu, to send the commit to your fork on GitHub.

**CLI fallback.** Run these in the Codespace terminal:

```bash
git add app/utils.py
git commit -m "Add slugify_title helper to utils"
git push
```

`git commit` prints a summary with one file changed, and `git push` ends with a line showing your `main` branch being updated on your fork.

**Check your work**

You are done when both of these are true:

- **The function is committed.** On github.com, open your fork, select **Commits** (or the commit count above the file list), and find `Add slugify_title helper to utils`. Open `app/utils.py` on GitHub and check that the function is there.
- **Chat has described the project structure.** Your Chat view shows Copilot's answer about what the project does and how its folders and files are organised.

**Clean up**

Stop the Codespace so it stops using compute hours. Open the Command Palette with `Ctrl+Shift+P` (or `Cmd+Shift+P`) and run **Codespaces: Stop Current Codespace**, or go to `https://github.com/codespaces`, select **...** next to your Codespace and choose **Stop codespace**. On a computer with the GitHub CLI, `gh codespace stop` does the same; it asks you to pick a Codespace if you have more than one.

Keep your fork and leave Copilot Free turned on: the later labs use them. A stopped Codespace still uses some storage. If you won't come back to it soon, you can delete it from `https://github.com/codespaces`. Push your work first, because deleting a Codespace removes anything you didn't push.
