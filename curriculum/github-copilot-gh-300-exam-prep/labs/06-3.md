# Lab: Write repository custom instructions and check they are used

**Goal**

You write the project rules down once, in `.github/copilot-instructions.md`, so that every chat in this repository follows them. Then you ask for a new route and confirm that the instructions file appears in the answer's references and that the answer follows the rules.

**Where and cost**

- **Environment:** a GitHub Codespace on your fork of the course sample app.
- **Time:** about 10 minutes.
- **Cost:** one or two chat requests from your Copilot allowance (Copilot Free is enough) and some of your free monthly Codespaces usage.

**Before you start**

Continue in your sample app Codespace from **Lab: Narrow the context with #selection and #file**.

## Write the repository custom instructions

1. In the Explorer, right-click the top-level folder and choose **New Folder**. Name it `.github`. Skip this step if the folder already exists.
2. Right-click `.github`, choose **New File** and name it `copilot-instructions.md`.
3. Paste this content and save with **Ctrl+S** (macOS **Cmd+S**):

   ```markdown
   # Project rules for Copilot

   This repository is a small Python FastAPI to-do API.

   - Write tests with pytest. Put them in the `tests/` folder in files named `test_<module>.py`.
   - Add type hints to every function parameter and every return value.
   - Use snake_case for functions, variables and module names.
   - Use FastAPI dependency injection (`Depends`) for shared resources such as storage or settings. Do not create them inside route functions and do not use new global objects.
   ```

Keep each rule short, specific and testable. You can check every rule in a generated answer by reading it.

**Terminal fallback:** if you prefer, create the same file from the terminal:

```bash
mkdir -p .github
cat > .github/copilot-instructions.md <<'EOF'
# Project rules for Copilot

This repository is a small Python FastAPI to-do API.

- Write tests with pytest. Put them in the `tests/` folder in files named `test_<module>.py`.
- Add type hints to every function parameter and every return value.
- Use snake_case for functions, variables and module names.
- Use FastAPI dependency injection (`Depends`) for shared resources such as storage or settings. Do not create them inside route functions and do not use new global objects.
EOF
```

The command prints nothing. Afterwards, `.github/copilot-instructions.md` appears in the Explorer.

## Confirm the instructions are used

4. Start a new chat (**+**) and keep the mode on **Ask**.
5. Send this prompt:

   ```text
   Show me how to add a GET /todos/count route that returns the number of to-dos, with a test.
   ```

6. Under the answer, expand **Used n references**. The list should include `.github/copilot-instructions.md`.
7. Check that the answer follows your rules:
   - It uses type hints.
   - It uses `Depends` for storage if the app has a shared store.
   - Its names are in snake_case.
   - Its test uses pytest.
8. If the instructions file is missing from the references, work through these checks:
   - Confirm the file is saved and the path is exactly `.github/copilot-instructions.md`.
   - Open **File > Preferences > Settings** (in a browser codespace, the gear icon at the bottom left, then **Settings**), search for `instructions`, and make sure the option to use instruction files for Copilot chat is turned on.
   - Start a new chat and ask again.

Leave the chat open, or take a screenshot of the expanded references list. It is your evidence that the instructions are used.

**Check your work**

You are done when both of these are true:

- `.github/copilot-instructions.md` exists with the four rules and is saved.
- A chat answer lists `.github/copilot-instructions.md` under **Used n references**, and the answer follows the rules.

**Clean up**

Don't commit yet. Keep the Codespace, the new instructions file and your screenshot or open chat: the next lab adds a prompt file and commits both files together. If you take a break, stop the Codespace from the Command Palette with **Codespaces: Stop Current Codespace**.
