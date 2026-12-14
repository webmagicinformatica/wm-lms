# Lab: Edit in github.dev and open a codespace

**Goal**

You try two browser editors on `gh900-portfolio`. First you edit and commit a file in **github.dev** and confirm that it has no terminal. Then you open a **codespace**, a full development environment with a terminal, and run Git and Node commands in it.

**Where and cost**

- **Environment:** github.dev and GitHub Codespaces, in a desktop web browser.
- **Time:** about 10 minutes.
- **Cost:** github.dev is free. Personal accounts get a free monthly amount of Codespaces compute and storage. A codespace uses compute while it runs and storage until you delete it. Check the current amounts in the Codespaces billing documentation and your billing settings. Keep the default machine type, because larger machines use your included amount faster.

**Before you start**

- Continue in `gh900-portfolio` from **Lab: Add the starter Simple workflow and read its run**.
- The repository has a `README.md` and an `about.md` from the Git fundamentals labs. If `about.md` is missing, edit `README.md` wherever the steps mention `about.md`.
- Shortcuts: the Command Palette is **Ctrl+Shift+P** on Windows and Linux, and **Cmd+Shift+P** on macOS.

## Edit and commit in github.dev

1. Go to `https://github.com/<your-username>/gh900-portfolio`.
2. Click an empty part of the page, so you are not typing in a text box, and press the `.` (full stop) key. The browser opens `https://github.dev/<your-username>/gh900-portfolio`, an editor that looks like Visual Studio Code. If nothing happens, change `github.com` to `github.dev` in the address bar and press Enter.
3. In the **Explorer** on the left, open `about.md` and add one line at the end:

   ```markdown
   Edited in github.dev, a browser editor with no terminal.
   ```
4. Open the **Source Control** view (the branch-shaped icon, or **Ctrl+Shift+G** / **Cmd+Shift+G**). `about.md` is listed under **Changes**.
5. In the **Message** box, type `Edit about.md in github.dev` and click **Commit & Push**. In github.dev a commit goes straight to the repository on GitHub. There is no separate push step.
6. Now look for a terminal. There is no Terminal panel. In the Command Palette, type `terminal`: no command opens a shell, and github.dev may offer to continue in a codespace instead. github.dev only edits files. It has no compute, so you cannot run code, tests or Git commands there.
7. Go back to the repository on github.com and refresh. The latest commit is **Edit about.md in github.dev**. Because it was a push to `main`, the **Actions** tab also shows a new **CI** run.

## Open a codespace

8. On the repository page, click the green **Code** button, select the **Codespaces** tab and click **Create codespace on main**. A new tab opens and sets up the codespace, which can take a minute or two. Then you see Visual Studio Code in the browser, with a **Terminal** panel at the bottom.
9. In the terminal, run:

   ```bash
   git status
   git log --oneline -3
   ```

   `git status` reports branch `main`, up to date with `origin/main`, nothing to commit. `git log` shows **Edit about.md in github.dev** at the top.
10. Run:

    ```bash
    node --version
    ```

    This repository has no dev container configuration yet, so the codespace uses GitHub's default image. That image includes many tools, so this probably prints a version such as `v` followed by digits. In the next lab you make the environment explicit and repeatable.

**Check your work**

- The commit history on github.com shows **Edit about.md in github.dev**.
- You have a running codespace for `gh900-portfolio`, and `git log --oneline -3` in its terminal shows that commit at the top.

**Clean up**

Keep the codespace: the next lab adds a dev container configuration in it. If you take a break, stop it with the Command Palette > `Codespaces: Stop Current Codespace`. To come back, open `https://github.com/codespaces` and select it.
