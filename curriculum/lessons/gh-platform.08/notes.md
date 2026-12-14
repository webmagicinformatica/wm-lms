# Codespaces and github.dev

You are on a borrowed laptop and you spot a typo in a README. Or a new teammate joins, and installing the right tools takes them most of a day before they can run anything. GitHub offers two browser-based answers: **github.dev** for quick edits and **GitHub Codespaces** for real development work. Both look like Visual Studio Code. The difference is what runs behind them.

## github.dev: press the full stop

On any repository page, press the `.` (full stop) key. The page reopens as github.dev, a VS Code editor running inside your browser tab. You can also change `github.com` to `github.dev` in the address bar.

- It runs entirely in your browser. No virtual machine starts, so it is free and opens in seconds.
- You can edit files, search the repository and commit from the Source Control view. Commits go straight to the repository on GitHub.
- There is **no terminal**. You cannot run a build, install packages or start a web server.
- Only extensions that support running on the web are available.

## Codespaces: a full machine in the cloud

A **codespace** is a development container (a container that holds your tools) running on a virtual machine in the cloud, with your repository already cloned into it. You get a full terminal and VS Code, either in the browser or connected from VS Code on your desktop. Git is preinstalled and already set up to talk to GitHub.

To create one, open the repository, select the green **Code** button, then the **Codespaces** tab, then **Create codespace on main**. To choose the branch, region or machine type, use the **...** menu on that tab and select **New with options**. From a terminal, `gh codespace create` does the same.

### Machine types and free usage

- A **machine type** sets the number of CPU cores, the memory and the storage. You can change it later from github.com/codespaces.
- Personal accounts get a free amount of Codespaces usage each month. Check the current documentation and pricing page for the exact allowance.
- **Compute** counts only while a codespace is running, and bigger machines use the allowance faster.
- **Storage** counts for as long as a codespace exists, even when it is stopped.

## devcontainer.json: a repeatable environment

Without any configuration, a codespace starts from a general-purpose default image. To give everyone the same environment, add a file at `.devcontainer/devcontainer.json` and commit it. Dev containers are an open specification, so the same file also works with the Dev Containers extension in desktop VS Code.

| Key | What it does |
|---|---|
| `image` | The base container image |
| `features` | Extra tools installed on top of the image, such as Node |
| `customizations.vscode.extensions` | VS Code extensions installed for everyone |
| `forwardPorts` | Ports your app listens on, opened to your browser |
| `postCreateCommand` | A command that runs once after the container is created |

After you change the file, open the Command Palette and run **Codespaces: Rebuild Container**.

## Prebuilds

If setting up the container takes a long time, a repository admin can turn on **prebuilds** under the repository's **Settings > Codespaces > Set up prebuild**. GitHub then builds the container ahead of time, so new codespaces start faster. Prebuilds run on GitHub Actions and their storage is billed, so check the current documentation before you enable them.

## Stop, delete and the idle timeout

- A codespace keeps running until you stop it, or until it has been idle for the **idle timeout**: 30 minutes by default. Change it under your personal **Settings > Codespaces > Default idle timeout**.
- Stop it yourself when you finish: go to github.com/codespaces, open the **...** menu next to the codespace and select **Stop codespace**.
- A stopped codespace keeps your uncommitted changes, but it still uses storage. Push your work, then delete codespaces you no longer need.
- Stopped codespaces are deleted automatically after the **retention period**, 30 days by default (**Settings > Codespaces > Default retention period**). Do not rely on it to keep unpushed work.

The same tasks from the GitHub CLI:

```bash
gh codespace list
gh codespace stop -c <codespace-name>
gh codespace delete -c <codespace-name>
```

## Codespaces secrets

Never commit an API key to a repository. Store it as a **Codespaces secret** instead.

- Personal secrets: **Settings > Codespaces > Codespaces secrets > New secret**. You choose which repositories may use each one.
- Repository secrets: the repository's **Settings > Secrets and variables > Codespaces**. Organizations can set them too.
- Inside a codespace, each secret is an **environment variable**. If you add one while a codespace is running, restart the codespace to pick it up.
- Codespaces secrets are separate from GitHub Actions secrets. An Actions secret is not available in a codespace.

## github.dev or Codespaces?

| | github.dev | Codespaces |
|---|---|---|
| Best for | Quick edits | Building, running and testing code |
| Cost | Free, no compute used | Uses your monthly allowance |
| Terminal | No | Yes |
| Start time | Instant | A short wait, shorter with prebuilds |

A simple rule: if you only need to change text, press the full stop. If you need to run anything, open a codespace.

## Worked example

This `devcontainer.json` starts from a plain Ubuntu image, adds Node, installs a Markdown linter extension and forwards port 3000:

```json
{
  "name": "web-dev",
  "image": "mcr.microsoft.com/devcontainers/base:ubuntu",
  "features": {
    "ghcr.io/devcontainers/features/node:1": {}
  },
  "customizations": {
    "vscode": {
      "extensions": ["DavidAnson.vscode-markdownlint"]
    }
  },
  "forwardPorts": [3000]
}
```

Anyone who opens a codespace on this repository gets the same tools and extension.

## Try it

1. Open a test repository you own and press `.`. Edit the README, then commit from the Source Control view. Close the tab.
2. On the repository page, select **Code > Codespaces > Create codespace on main**.
3. In the codespace terminal, run `mkdir -p .devcontainer && code .devcontainer/devcontainer.json`, paste the worked example and save.
4. Open the Command Palette (Ctrl+Shift+P, or Cmd+Shift+P on macOS) and run **Codespaces: Rebuild Container**.
5. After the rebuild, run `node --version`. It should print a version number, and the Extensions view should list markdownlint.
6. Commit and push: `git add .devcontainer && git commit -m "Add dev container" && git push`.
7. Clean up: go to github.com/codespaces, open the **...** menu next to the codespace and select **Delete**. Remove the `.devcontainer` folder from the repository if you do not want to keep it.

## Common mistakes

- Closing the browser tab and assuming the codespace stopped. It keeps running until the idle timeout.
- Leaving stopped codespaces around. They still use storage.
- Expecting a terminal in github.dev.
- Editing `devcontainer.json` and forgetting to rebuild the container.
- Saving a key as an Actions secret and expecting it in a codespace.

## Key terms

- **github.dev**: a free, browser-only editor for a repository, with no terminal.
- **Codespace**: a cloud development container on a virtual machine.
- **devcontainer.json**: the file that defines a dev container.
- **Prebuild**: a container built ahead of time so codespaces start faster.
- **Idle timeout**: how long an inactive codespace runs before it stops.
- **Codespaces secret**: an encrypted value exposed to a codespace as an environment variable.
