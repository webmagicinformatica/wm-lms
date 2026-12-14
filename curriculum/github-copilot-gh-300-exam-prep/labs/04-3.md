# Lab: Add a priority field across files in edit mode

**Goal**

You use the chat view in edit mode to make one change across several files you choose: a new `priority` field on to-dos. You review each file's diff, keep what you agree with and check the tests.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser, on your fork of the sample app.
- **Time:** about 8 minutes.
- **Cost:** one or two chat requests from your Copilot allowance (Copilot Free is enough) and some of your free monthly Codespaces usage. Keep the default chat model, because some other models count as premium requests.

**Before you start**

Continue in your sample app Codespace from **Lab: Explain a route with /explain and fix a bug with /fix**.

## Choose edit mode and attach the files

1. In the chat view, open the mode picker. It is the dropdown at the bottom of the chat input and normally shows **Ask** or **Agent**. Choose **Edit**. If your version of VS Code no longer lists Edit, choose **Agent** and include the instruction "Change only the files I have attached".
2. Attach the files you want changed. Select **Add Context** (the paperclip icon) and choose:
   - the file with the to-do model (`app/models.py`),
   - the file with the routes (`app/main.py`),
   - the file with the request and response schema (the Pydantic classes; search the project for `BaseModel` with `Ctrl+Shift+F` if you are not sure).

## Ask for the change and review it

3. Type this prompt and press `Enter`:

   ```text
   Add a priority field to to-dos. Allowed values: low, medium, high. Default: medium. Add it to the model, the request and response schema, and the create and update routes. Do not change other behaviour.
   ```

4. The chat lists each changed file. Open each file and read its diff. Check that:
   - the allowed values and the default are the same in every file,
   - no unrelated code changed.
5. Keep the changes you agree with, file by file or with **Keep** for all of them.
6. Run the tests:

   ```bash
   python -m pytest
   ```

   If an existing test fails because responses now include `priority`, decide whether the test or the change is wrong, and fix it.

**Check your work**

You are done when both of these are true:

- The model, the schema and the create and update routes all know the `priority` field, with the values low, medium and high and the default medium.
- `python -m pytest` passes.

**Clean up**

Don't commit yet. Keep the Codespace and all your uncommitted changes: the next lab adds an endpoint and then commits everything. If you take a break, stop the Codespace from the Command Palette with **Codespaces: Stop Current Codespace**.
