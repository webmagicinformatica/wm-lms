# Lab: Narrow the context with #selection and #file

**Goal**

You give Copilot the real code instead of a description of it. You close unrelated tabs, select the create route and reference the schema file in the prompt, then confirm in the references list that Copilot used exactly that context.

**Where and cost**

- **Environment:** a GitHub Codespace on your fork of the course sample app.
- **Time:** about 7 minutes.
- **Cost:** one chat request from your Copilot allowance (Copilot Free is enough) and some of your free monthly Codespaces usage.

**Before you start**

Continue in your sample app Codespace from **Lab: Turn a vague prompt into a structured one**, with the untitled comparison editor still open.

## Prepare the context

1. Close the tabs you don't need. Right-click any editor tab and choose **Close All**. If VS Code asks about the untitled comparison editor, choose **Cancel** so it stays open, then close the other tabs one by one.
2. Open only two files from the Explorer: the file with the create route (`app/main.py`) and the schema file.
3. In `app/main.py`, select the whole create route, from the `@app.post` decorator line to the last line of the function.

## Ask with a selection and a file reference

4. Start a new chat with **New Chat** (**+**) and keep the mode on **Ask**.
5. In the chat input, type the prompt below. When you type `#file:`, a list of files appears. Choose your schema file from the list, and the reference is inserted for you.

   ```text
   Add validation to the request body used by #selection. The body model is in #file:models.py. Use Pydantic field constraints. The title must be 1 to 200 characters after trimming spaces. The body {"title": "   "} must return HTTP 422.
   ```

   If your schema file is `app/schemas.py`, choose that file instead of `models.py`.

6. Press **Enter**. Under the answer, expand **Used n references** and confirm that it lists your selection and the schema file.
7. Copy the answer into the untitled editor as `--- Answer 3: selection and file ---`. It should now use the real class and field names from your code.

You don't need to apply this change. Ask mode leaves your files untouched, and the endpoint you commit later in this section comes from a prompt file.

**Check your work**

You are done when both of these are true:

- The **Used n references** list under the answer shows your selection and the schema file.
- Answer 3 in your untitled editor uses the real class and field names from your code, unlike Answers 1 and 2.

**Clean up**

Nothing to remove. Keep the Codespace: the next lab adds files to it. You can keep the untitled editor open for reference until the end of the section. If you take a break, stop the Codespace from the Command Palette with **Codespaces: Stop Current Codespace**.
