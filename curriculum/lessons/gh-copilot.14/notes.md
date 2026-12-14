# Extending agent mode with MCP servers and tools

You are working in agent mode and you ask Copilot which issues are still open in your repository. The agent can read your files and run commands in the terminal, but it has no way to see your issues. To reach systems outside your editor, agent mode needs extra tools. MCP servers provide those tools.

## What an MCP server adds

MCP, the Model Context Protocol, is an open standard for connecting AI applications to outside systems. An MCP server describes a set of **tools**. Each tool has a name, a description and the inputs it expects. When you send a request in agent mode, the agent reads the tool descriptions and decides when a tool fits your request.

- Tools from MCP servers are used in **agent mode**. Ask mode answers questions without calling them.
- A server can be **local** (a process on your own machine, for example in a container) or **remote** (a service you connect to over HTTP).
- The agent can only call tools that are turned on, and by default your editor asks you before a tool runs.

## The GitHub MCP server

GitHub publishes its own MCP server. Its tools work with GitHub through the GitHub API, using your GitHub identity. Its tools cover areas such as:

- repositories and files
- issues and pull requests
- code search
- GitHub Actions workflows and runs

You can use it as a **remote server hosted by GitHub**, where you sign in with your GitHub account, or run it **locally**, for example in a container with a personal access token. The server can also run in a **read-only mode** and with only the **toolsets** (groups of tools) you choose. The project's README on GitHub lists the current tools and options, so check it before you rely on a specific tool name.

## Adding a server in VS Code

In VS Code, one way to add a server for a workspace is a file at `.vscode/mcp.json`. This file adds the remote GitHub MCP server:

```json
{
  "servers": {
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp/"
    }
  }
}
```

After you save the file, VS Code shows a **Start** action above the server entry. The first time the server starts, VS Code asks you to sign in with GitHub, so the server acts with your permissions. You can also add servers from the Command Palette with **MCP: Add Server**.

Other editors that support agent mode, such as JetBrains IDEs and Visual Studio, configure MCP servers in their own settings. The file names and menus differ, so check the GitHub Copilot documentation for your editor.

## Choosing which tools the agent may call

A server can expose many tools, and you rarely need all of them. Fewer tools also make it easier for the agent to pick the right one, and editors limit how many tools one request can use (check the current documentation for the limit).

| Control | Where | What it does |
|---|---|---|
| Tools picker | Chat input, in agent mode | Turn a whole server off, or untick single tools |
| Tool reference | Your prompt, with `#` and the tool name | Points the agent to one tool |
| Confirmation | Shown before a tool runs | Allow once, allow for longer, or cancel |
| Server options | Server configuration | For the GitHub MCP server: read-only mode and chosen toolsets |

Keep confirmations on for any tool that writes, changes or deletes data. Allowing a tool for every future session is a choice to make only for tools you trust.

## Organization policy

On Copilot Business and Copilot Enterprise, the organization or enterprise also has a say. A policy decides whether members can use MCP servers in Copilot at all. If that policy is off, MCP servers do not work for those members, whatever their own config file says. Admins may also be able to limit which servers are allowed. These options change, so check the current documentation.

So there are two layers: you choose servers, tools and confirmations in your editor, and the organization sets the outer limit.

## Risks: untrusted servers and tool output

- **Untrusted servers.** Treat an MCP server like any other software you install. A local server runs on your machine with your permissions. Only add servers from sources you trust.
- **Prompt injection through tool output.** An issue, a pull request comment or a web page can contain hidden instructions. When a tool returns that text, the agent reads it as part of its context and may try to follow it.
- **Too much access.** Give the server the least access it needs. Use a token with narrow scopes, or read-only mode, and keep secrets out of config files that you commit.

After the agent reads outside content, review what it proposes to do next before you approve it.

## Worked example

1. In the Chat view you switch to agent mode and ask: "Which open issues in this repository are labelled bug?"
2. The agent sees that a GitHub tool for listing issues fits, and prepares a tool call with the owner, the repository and the label.
3. VS Code shows a confirmation with the tool name and its inputs. You check them and allow it.
4. The server calls the GitHub API with your sign-in and returns the issues. The agent answers, and the chat shows which tool it used.

## Try it

You need VS Code or a Codespace, signed in to a Copilot plan that includes agent mode, and a repository you own with at least one open issue.

1. Open the repository and create the file `.vscode/mcp.json` with the content shown above.
2. Select **Start** above the `github` entry and complete the GitHub sign-in when asked.
3. Open the Chat view and choose **Agent** in the mode list.
4. Select the tools icon in the chat input. Find the GitHub server and untick tools you do not need, such as tools that create or delete things.
5. Ask: "List the open issues in this repository." Read the confirmation, check the inputs, then allow it.
6. Check the answer and the tool the chat says it used.
7. Clean up: run **MCP: List Servers** from the Command Palette, stop the `github` server and delete `.vscode/mcp.json`. If you do not want to keep the sign-in, review the authorized apps under **Settings > Applications** on GitHub and revoke it.

## Exam tips

- MCP tools are called in **agent mode**. If a question asks how to let Copilot work with issues or another outside system from the IDE, think MCP server plus agent mode.
- In VS Code, a workspace MCP configuration lives in `.vscode/mcp.json`. Servers and single tools are turned on or off in the tools picker.
- On Business and Enterprise plans, an organization policy controls MCP use. If it is off, local configuration does not help.
- Tool output can carry prompt injection. Safeguards are trusted servers, least access, read-only options and confirmations before tools run.
- The GitHub MCP server can be remote (hosted by GitHub, sign in with GitHub) or local, and can be limited to read-only mode and chosen toolsets.

## Key terms

- **MCP (Model Context Protocol):** an open standard for connecting AI applications to outside tools and data.
- **MCP server:** a program or service that describes tools an agent can call.
- **Tool:** one action a server offers, with a name, a description and inputs.
- **Toolset:** a group of related tools on the GitHub MCP server that you can turn on or off together.
- **Tools picker:** the control in the chat input where you turn servers and single tools on or off.
- **Prompt injection:** hidden instructions in content the model reads, written to change what it does.
