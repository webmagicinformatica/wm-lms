# Lab: Exclude sensitive files from Copilot and prove it in a Codespace

**Goal**

You add content exclusions for a secrets file and every `.env` file in your organization's repository. Then you open the repository in a Codespace and prove that Copilot is disabled in the excluded files and still works everywhere else.

**Where and cost**

- **Where:** the GitHub web UI and one Codespace.
- **Time:** about 12 minutes, plus some waiting time for the content exclusion to reach the editor.
- **Cost:** the Codespace uses Codespaces hours. Personal accounts include a free monthly allowance. Check the current Codespaces billing documentation for the amount and for who pays when the repository belongs to an organization. The Copilot Business trial from the previous lab is still running.

**Before you start**

Continue with `my-org/octo-app` from **Lab: Assign a Copilot Business seat and set organization policies**. You need your organization Copilot seat. Without the trial, read this lab without doing it.

## Add content exclusions to the repository

1. Open the repository `my-org/octo-app` and select **Settings**.
2. In the left sidebar, under **Code and automation**, select **Copilot**, then **Content exclusion** if it appears as a separate page.
3. In the box labelled **Paths to exclude in this repository**, enter:

   ```yaml
   - "/config/secrets.py"
   - "*.env"
   ```

   The first line excludes one file, with the path starting from the repository root. The second line excludes every file whose name ends in `.env`, in any folder. That includes `config/local.env`.

4. Select **Save changes**.

What this does: Copilot gives no completions inside these files, and it does not use them as context for other files or for chat. It is not an access control. Anyone who can read the repository can still open the files.

You can also set content exclusions for every repository in an organization (organization **Settings > Copilot > Content exclusion**) or for a whole enterprise. Those use a slightly different format that names the repositories. Check the Content exclusion documentation for the current syntax.

## Confirm the exclusion in a Codespace

5. Wait a few minutes. Copilot in your editor fetches content exclusion settings, and changes can take some time to arrive. The documentation gives the current delay.
6. On the repository page, select **Code > Codespaces > Create codespace on main**. If GitHub asks who should pay for the Codespace, read the choice carefully. Choose your personal account if you want it to use your free monthly hours.
7. When the editor has loaded, check the **Copilot status icon** in the status bar. If it asks you to sign in, do so with your GitHub account.
8. Open `app/main.py`. At the end of the file, type a comment such as `# return the number of todos` and press Enter. Ghost text should appear. This proves Copilot is working with your organization seat.
9. Press **Esc** to dismiss the suggestion, then undo your typing.
10. Open `config/secrets.py`. Look at the Copilot status icon. It now shows that Copilot is disabled for this file. Hover over it to read the reason.
11. In `config/secrets.py`, type `# return the database url` and press Enter. No suggestion appears. Undo your typing.
12. Open `config/local.env` and check the status icon there too.
13. If Copilot still suggests code in the excluded files, the settings have not arrived yet. Open the Command Palette (**Ctrl+Shift+P**, or **Cmd+Shift+P** on macOS), run **Developer: Reload Window**, and check again. If that does not work, wait a few more minutes.

Optional: in the Chat view, ask a question about `config/secrets.py`. Copilot should not use the file's content in its answer.

**Check your work**

You are done when, in the Codespace, the Copilot status icon shows that Copilot is **disabled** in `config/secrets.py`, and no suggestions appear there. Suggestions still appear in `app/main.py`.

**Clean up**

The next lab works in the web UI only, so stop the Codespace now. In the Codespace, open the Command Palette and run **Codespaces: Stop Current Codespace**, or go to `https://github.com/codespaces`, open the **...** menu next to the Codespace and select **Stop codespace**.

Keep the organization, the trial, your seat and the content exclusion settings: the next lab finds these changes in the audit log and then removes them.
