# Lab: Explain a route with /explain and fix a bug with /fix

**Goal**

You use the `/explain` slash command to understand the route that lists to-dos, then `/fix` in inline chat to repair a planted off-by-one error in its pagination. You commit the fix on its own, so it is easy to find in the history.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, on your fork of the sample app.
- **Time:** about 10 minutes.
- **Cost:** a few chat requests from your Copilot allowance (Copilot Free is enough) and some of your free monthly Codespaces usage. Keep the default chat model.

**Before you start**

Continue in your sample app Codespace from **Lab: Accept a completion word by word and add type hints with inline chat**. Your changes to `app/utils.py` and `app/models.py` are still uncommitted, and that is how they should stay for now.

## Explain the list route

1. Open the file that defines the to-do routes. In the sample app this is `app/main.py`. If you can't find the list route, open the chat view (`Ctrl+Alt+I`) in **Ask** mode and ask: `@workspace Where is the route that lists to-dos with pagination?` Then open the file it lists under **References**.
2. Select the whole function for the route that lists to-dos.
3. In the chat view, type `/explain` and press `Enter`. Read the explanation. Note the names of the pagination parameters and how the code calculates which items to return.

## Fix the pagination bug

4. With the pagination code still selected, press `Ctrl+I` and type:

   ```text
   /fix The list endpoint returns the wrong number of items for a page. Find the off-by-one error.
   ```

5. Review the diff. The fix should change only the slice or index calculation. Accept or keep it if it is correct. Discard it if it changes anything else.
6. Run the tests:

   ```bash
   python -m pytest
   ```

   Any test that failed because of pagination should now pass.
7. Optional: check the fix in the browser. Start the app with the command from the README, which is usually:

   ```bash
   uvicorn app.main:app --reload
   ```

   When VS Code offers to open port 8000, select **Open in Browser**. Add `/docs` to the end of the address to open FastAPI's interactive documentation. Try the list endpoint with a small page size and confirm it returns the right number of items. Press `Ctrl+C` in the terminal to stop the server.

## Commit the fix on its own

8. Open **Source Control** in the left bar (`Ctrl+Shift+G`).
9. Select **+** (Stage Changes) next to **only the file with the pagination fix**.
10. In the **Message** box, type `Fix off-by-one error in pagination`.
11. Select **Commit**.

CLI fallback (replace the path if your fix is in a different file):

```bash
git add app/main.py
git commit -m "Fix off-by-one error in pagination"
```

Your other changes (`utils.py` and `models.py`) stay unstaged. You commit them later.

**Check your work**

You are done when both of these are true:

- `python -m pytest` shows no failure caused by pagination.
- `git log --oneline -3` lists "Fix off-by-one error in pagination" as its own commit, and `git status` still shows `app/utils.py` and `app/models.py` as modified.

**Clean up**

Keep the Codespace, the commit and your uncommitted changes: the next lab builds on them. If you take a break, stop the Codespace from the Command Palette with **Codespaces: Stop Current Codespace**.
