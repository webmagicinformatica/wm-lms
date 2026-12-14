# Codespaces lifecycle: dev containers, stopping, deleting and cost

You open a codespace to fix one typo, close the browser tab and move on. Weeks later you wonder two things. Is that codespace still costing you anything? Are your files still there? The answers come from the codespace lifecycle: how a codespace is built, when it stops, when it is deleted and what you pay for along the way.

## What a dev container configuration sets up

A codespace is a development environment that runs in a **container**, an isolated Linux environment, on a virtual machine hosted by GitHub. A **dev container configuration** describes that environment. It usually lives at `.devcontainer/devcontainer.json` in your repository.

The configuration can set up:

- **A base image**: the operating system and the starting set of tools.
- **Features**: small packaged installers that add tools such as Node or the GitHub CLI.
- **Editor customizations**: extensions to install and settings for VS Code.
- **Forwarded ports**: ports to open, for example for a local web server.
- **Lifecycle commands**: commands such as `postCreateCommand` that run after the container is created.

Because the file is committed to the repository, everyone who opens a codespace on it gets the same environment. If a repository has no configuration, GitHub uses a default image that includes many common languages and tools.

## Rebuilding after a configuration change

A running codespace does not change by itself when you edit `devcontainer.json`. To apply the change, rebuild the container:

- Open the Command Palette (`Ctrl+Shift+P`, or `Cmd+Shift+P` on a Mac) and run **Codespaces: Rebuild Container**. The editor usually offers a rebuild when it notices the file has changed.
- A rebuild keeps the files under `/workspaces`, which is where your repository lives. Changes you made outside that folder, for example tools you installed by hand, are lost.
- Commit and push the configuration so new codespaces start with it.

## Prebuilds in one sentence

A **prebuild** assembles a codespace for a branch ahead of time, using GitHub Actions, so new codespaces start faster; prebuilds themselves use Actions minutes and storage.

## The lifecycle: running, stopped, deleted

| State | What happens | What you pay for |
|---|---|---|
| Running | You are working; the container uses compute | Compute and storage |
| Stopped | Files and uncommitted changes are kept; you can reopen it | Storage only |
| Deleted | The codespace and its files are gone | Nothing |

A codespace moves through these states like this:

1. **Create**: GitHub builds the container from your configuration and starts it.
2. **Stop**: after a period with no activity, the **idle timeout** stops it. You can also stop it yourself from the codespaces page at `github.com/codespaces`, or with **Codespaces: Stop Current Codespace** in the Command Palette. Closing the browser tab does not stop it straight away; the idle timeout does.
3. **Reopen**: a stopped codespace starts again with your files where you left them.
4. **Delete**: you delete it, or GitHub deletes it automatically after it has been stopped and unused for the **retention period**.

You can set your own default idle timeout and default retention period under **Settings > Codespaces** on your personal account. Organizations can set limits for their codespaces too. The default values and the allowed ranges can change, so check the current documentation. On the codespaces page, the **...** menu next to a codespace also has an option to keep it from automatic deletion.

## What it costs, and who pays

Codespaces bills for two things:

- **Compute**, charged while a codespace is running. Machine types with more cores use it faster.
- **Storage**, charged for as long as the codespace exists, even when it is stopped.

Personal accounts include a free amount of compute and storage each month. The amounts change, so check the current pricing page. When the free amount runs out, you can keep using Codespaces only if you have set up paid usage for your account.

For a repository owned by an organization, the organization pays only if it has enabled Codespaces billing for you. Otherwise the codespace is billed to your personal account. When you create a codespace, GitHub shows who is paying for it.

## Worked example

Here is a small configuration for the `gh900-portfolio` repository. It uses a base Ubuntu image, adds Node through a feature, runs a command after creation and installs the ESLint extension in the editor.

```json
{
  "name": "gh900-portfolio",
  "image": "mcr.microsoft.com/devcontainers/base:ubuntu",

  "features": {
    "ghcr.io/devcontainers/features/node:1": {}
  },

  "postCreateCommand": "node --version",
  "customizations": {
    "vscode": { "extensions": ["dbaeumer.vscode-eslint"] }
  }
}
```

After you add this file in a running codespace, rebuild the container and run `node --version` in the terminal to confirm Node is installed. Then commit and push the file. When you finish, stop the codespace if you will come back to it, or push your work and delete it if you will not.

From a terminal with the GitHub CLI, you can do the same housekeeping. Each command below asks you to pick a codespace when you don't name one:

```bash
gh codespace list
gh codespace stop
gh codespace delete
```

## Try it

This uses part of your free monthly Codespaces usage.

1. On github.com, open `gh900-portfolio` or another repository you own. Select **Code > Codespaces > Create codespace on main**.
2. In the codespace, create the file `.devcontainer/devcontainer.json` with the example above.
3. Run **Codespaces: Rebuild Container** from the Command Palette. When it finishes, run `node --version` in the terminal. You should see a Node version number.
4. Commit and push the file: `git add .devcontainer && git commit -m "Add dev container configuration" && git push`.
5. On github.com, open **Settings > Codespaces** and read your default idle timeout and default retention period.
6. Go to `github.com/codespaces`, open the **...** menu next to your codespace and choose **Stop codespace**.
7. Clean up: from the same menu choose **Delete**. The committed configuration stays in your repository.

## Exam tips

- Stopping ends compute charges, but storage is still charged. Only deleting ends storage charges.
- The configuration lives in `.devcontainer/devcontainer.json`. After you change it, rebuild the container.
- The idle timeout stops a codespace; the retention period deletes a stopped one. Don't swap them.
- An organization pays only when it has enabled Codespaces billing; otherwise the user's personal account pays.
- Prebuilds make creating a codespace faster; they do not make a running codespace cheaper.

## Key terms

- **Codespace**: a cloud development environment that runs in a container on a GitHub-hosted virtual machine.
- **Dev container configuration**: the `devcontainer.json` file that describes the environment.
- **Feature**: a packaged installer that adds a tool to the dev container.
- **Rebuild**: recreating the container so configuration changes take effect.
- **Prebuild**: a codespace assembled ahead of time with GitHub Actions so creation is faster.
- **Idle timeout**: the period of inactivity after which a running codespace stops.
- **Retention period**: how long a stopped, unused codespace is kept before automatic deletion.
- **Compute and storage**: the two things Codespaces bills for.
