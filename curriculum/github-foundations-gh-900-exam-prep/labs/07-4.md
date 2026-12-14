# Lab: Ask Copilot about the workflow and retire the codespace

**Goal**

If Copilot Free (or a plan you already have) is available, you ask Copilot Chat to explain your workflow file and check its answer against what you read yourself. Then you go through the end of a codespace's life: you stop it, find it on the codespaces page and delete it.

**Where and cost**

- **Environment:** your `gh900-portfolio` codespace and `https://github.com/codespaces`.
- **Time:** about 8 minutes.
- **Cost:** the Copilot part is optional. Use it only if Copilot Free or a plan you already have is available to you; check the current Copilot plans page for what each includes. The codespace stops using compute when stopped and storage when deleted.

**Before you start**

Continue in your `gh900-portfolio` codespace from **Lab: Add a dev container configuration with Node**. If Copilot is not available on your account (check under **Copilot** in your account **Settings**), skip to "Stop the codespace and find it".

## Ask Copilot Chat to explain the workflow (optional)

1. In the codespace terminal, make sure your `main` has the latest files:

   ```bash
   git pull
   ```

   It prints `Already up to date.` or a fast-forward. `.github/workflows/simple.yml` is in the Explorer.
2. Open `.github/workflows/simple.yml` in the editor.
3. Open the Chat view: click the Copilot or chat icon in the title bar, or type `chat` in the Command Palette.
   - If asked to sign in or enable Copilot, follow the prompts with your GitHub account.
   - If the Copilot Chat extension is not installed, the editor offers to install it. You can also find **GitHub Copilot Chat** in the **Extensions** view.
4. Ask:

   ```text
   Explain this workflow file step by step. Which events trigger it, and what runs on the runner?
   ```
5. Check the answer against what you read in **Lab: Add the starter Simple workflow and read its run**: push and pull request to `main`, `workflow_dispatch`, one `build` job on `ubuntu-latest`, a checkout step and two `echo` steps. Copilot can be wrong or incomplete. Treat it as a fast pair programmer who has not seen your requirements, and review and test every suggestion before you rely on it.

You can also ask on github.com: open `simple.yml` in the repository and use the Copilot button in the file view.

## Stop the codespace and find it

6. In the codespace, open the Command Palette and run **Codespaces: Stop Current Codespace**. The editor shows that the codespace has stopped.
7. Go to `https://github.com/codespaces` and find the `gh900-portfolio` codespace. It is no longer shown as active.
   - A stopped codespace no longer uses compute, but it still uses storage until you delete it.
   - Codespaces also stop automatically after a period of inactivity, and stopped codespaces are deleted automatically after a retention period. Check the current defaults in the Codespaces documentation.

**Check your work**

- **Actions > CI** shows runs with a green check mark, and the **build** job prints `Hello, world!`.
- `.devcontainer/devcontainer.json` with the Node feature is committed to `main`.
- `https://github.com/codespaces` showed your codespace as stopped, before you delete it below.

**Clean up**

1. On `https://github.com/codespaces`, next to the `gh900-portfolio` codespace, click the **...** menu, choose **Delete** and confirm. It disappears from the list and stops using storage.
2. Keep the repository, the workflow file and `devcontainer.json`. Later labs use `gh900-portfolio`. To stop future workflow runs, you can turn the workflow off: **Actions > CI > ...** menu **> Disable workflow**.
