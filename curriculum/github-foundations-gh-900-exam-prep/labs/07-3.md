# Lab: Add a dev container configuration with Node

**Goal**

You make your codespace's environment explicit and repeatable. From the Command Palette you add a dev container configuration with the Node.js feature, rebuild the container, check that Node is there and commit `devcontainer.json` to `main`. Anyone who opens a codespace on this repository then gets the same setup.

**Where and cost**

- **Environment:** your `gh900-portfolio` codespace.
- **Time:** about 12 minutes.
- **Cost:** uses part of your free monthly Codespaces compute. Keep the default machine type.

**Before you start**

Continue in your `gh900-portfolio` codespace from **Lab: Edit in github.dev and open a codespace**. If it is stopped, open `https://github.com/codespaces` and select it.

## Add the configuration

1. Open the Command Palette and run **Codespaces: Add Dev Container Configuration Files...**.
2. Choose **Create a new configuration...**. If the codespace offers **Modify your active configuration...** instead, choose that and skip to step 5.
3. Choose a base template: **Ubuntu**. If it is not in the short list, choose **Show All Definitions...** and type `Ubuntu`.
4. If asked for an image version, accept the default.
5. A list of **features** appears. Features are add-ons that install a tool into the container. Type `node`, tick **Node.js (via nvm), yarn and pnpm** (feature id `ghcr.io/devcontainers/features/node`) and click **OK**.
6. When asked about the feature's options, choose **Keep Defaults**.
7. The codespace creates `.devcontainer/devcontainer.json` and opens it. It looks similar to this; comments and the image tag may differ:

   ```json
   {
     "name": "Ubuntu",
     "image": "mcr.microsoft.com/devcontainers/base:ubuntu",
     "features": {
       "ghcr.io/devcontainers/features/node:1": {}
     }
   }
   ```

**Fallback:** if the Command Palette flow looks different, create the folder `.devcontainer` and the file `devcontainer.json` in the Explorer, paste the JSON above, and continue with step 8.

## Rebuild and check

8. Rebuild the container so the codespace uses the new configuration:
   - If a notification says the configuration has changed and offers **Rebuild Now**, click it.
   - Otherwise run **Codespaces: Rebuild Container** from the Command Palette and choose **Rebuild** (not **Full Rebuild**).
   - The browser reconnects. Files in `/workspaces`, including the new uncommitted file, are kept.
9. In the terminal, run:

   ```bash
   node --version
   cat .devcontainer/devcontainer.json
   ```

   You see a Node.js version line, then your configuration file.

   If the rebuild fails, the codespace starts in a **recovery container** and tells you so. Compare your file with the example, fix any typing error, and rebuild again.

## Commit and push

10. Commit and push the configuration to `main`:

    ```bash
    git add .devcontainer/devcontainer.json
    git commit -m "Add dev container configuration with Node"
    git push
    ```

    `git commit` reports `1 file changed` and `create mode` for `.devcontainer/devcontainer.json`. `git push` ends with `main -> main`. Codespaces sets your Git name and email from your GitHub account.

    Or use the **Source Control** view: type the same message, click **Commit**, then **Sync Changes**.
11. On github.com, refresh the repository page. The `.devcontainer` folder is listed on `main`.

**Check your work**

On the **Code** tab of `main`, `.devcontainer/devcontainer.json` exists and contains the `ghcr.io/devcontainers/features/node` feature, and the history shows **Add dev container configuration with Node**.

**Clean up**

Keep the codespace and `devcontainer.json`: the next lab uses the codespace for Copilot and then deletes it. If you take a break, stop it with the Command Palette > `Codespaces: Stop Current Codespace`.
