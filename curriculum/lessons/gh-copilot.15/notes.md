# Copilot in the terminal: GitHub Copilot CLI

You know roughly what you want. Maybe you need to find every file over 100 MB in a folder, or undo your last commit but keep the changes. Or a colleague sent you a long `find` command and you want to know what it does before you run it. You could search the web. You can also ask Copilot without leaving the terminal. GitHub Copilot CLI is the tool for that.

## What GitHub Copilot CLI is

GitHub Copilot CLI is a command-line program that brings Copilot chat and agent features into your terminal. CLI means command-line interface. You start it by typing `copilot` inside a project folder. Then you talk to it in plain language. It can:

- suggest a shell command for a task you describe
- explain a command you paste in
- answer questions about your code and your tools
- read and edit files and run commands, working as an agent

It works much like agent mode in your editor. It plans, calls tools, reads the results and decides the next step. The difference is that its tools are your real shell and your real files. That is why approval matters so much here.

## Install and sign in

You install Copilot CLI with npm. It needs a recent version of Node.js. Check the official GitHub Copilot CLI documentation for the minimum version and for other install options.

```bash
npm install -g @github/copilot
```

Then move into a project folder and start it:

```bash
cd my-project
copilot
```

The first time you start it in a folder, it asks whether you trust the files in that folder. Trust only folders you own. Avoid starting it in your home directory, because Copilot could then read and change everything below it.

If you are not signed in, type `/login` in the session and finish the sign-in in your browser. For scripts and other non-interactive use, you can use a fine-grained personal access token with the **Copilot Requests** permission instead. Set it in the `GH_TOKEN` or `GITHUB_TOKEN` environment variable. Never commit that token to a repository.

Inside a session, slash commands control the tool. `/login` signs you in, `/model` lets you choose a model, and `/help` lists the rest.

## Ask for a command, or have one explained

You do not need special syntax. Describe the task:

- "Find all files over 100 MB in this folder."
- "Undo my last commit but keep the changes."
- "Explain what `find . -type f -size +100M` does."

For a task, Copilot proposes the command it wants to run. For a question, it simply answers. You can follow up in the same session, just as you would in chat.

## Approving actions before they run

When Copilot wants to run a command or change a file, it shows you exactly what it wants to do and waits. You have three kinds of answer. The exact wording may differ between versions.

| Your choice | What happens |
|---|---|
| Yes | The action runs once |
| Yes, and approve for the rest of the session | Copilot stops asking for that tool until the session ends |
| No, and tell Copilot what to do differently | Nothing runs, and you give new directions |

Read every proposed command before you approve it. Approving "for the rest of the session" is convenient, but it also means you will not see the next command of that kind before it runs.

### Programmatic mode

You can also pass a single prompt with `-p`. Copilot runs the task and exits. Nobody is there to approve, so you grant tools up front with flags such as `--allow-tool` and `--deny-tool`:

```bash
copilot -p "Summarise the changes in the last commit" --allow-tool 'shell(git)'
```

This allows `git` commands only. Copilot prints its answer and returns you to your shell. Keep grants narrow. A flag such as `--allow-all-tools` lets Copilot run anything without asking. Use it only inside an isolated environment, such as a throwaway container or virtual machine.

## How it relates to the older gh copilot extension

Before Copilot CLI, there was a `gh copilot` extension for the GitHub CLI (`gh`). It is deprecated, and GitHub Copilot CLI replaced it. You will still meet it in older tutorials, and possibly in exam questions.

| Older `gh copilot` extension | GitHub Copilot CLI |
|---|---|
| An add-on to the GitHub CLI | A standalone `copilot` program |
| Two commands: `suggest` and `explain` | Chat, suggest, explain, edit files, run commands |
| One command at a time | Multi-step agent work with your approval |
| Deprecated | The current tool |

When a question mentions `suggest` or `explain`, think of them as things you now ask Copilot CLI to do in plain language.

## Plans and policies

- **Plan.** You need an active Copilot plan. Which plans include Copilot CLI can change, so check the current documentation.
- **Organization policy.** With Copilot Business or Copilot Enterprise, an organization admin must enable the Copilot CLI policy. If it is off, members cannot use Copilot CLI, even when they are signed in.
- **Premium requests.** Each prompt uses premium requests, multiplied by the model you choose. Check the docs for how they are counted for your plan.
- **Models.** You can switch models with `/model`, but only between models your plan and your organization allow.

## Worked example

You are in a Git repository and committed too early. You start `copilot` and type: "Undo my last commit but keep the changes."

1. Copilot proposes `git reset --soft HEAD~1` and asks for approval.
2. You are not sure what `--soft` means, so you choose **No** and ask: "Explain this command first."
3. Copilot explains that it moves the branch back one commit and keeps your changes staged.
4. You ask it to go ahead, and this time you approve **once**.
5. You run `git status` yourself and see your changes still staged.

You got the right command and an explanation, and nothing ran without your decision.

## Try it

1. Install Copilot CLI: `npm install -g @github/copilot`.
2. Create an empty practice folder: `mkdir copilot-cli-try && cd copilot-cli-try && git init`.
3. Run `copilot` and confirm you trust this folder.
4. If prompted, type `/login` and complete the sign-in in your browser.
5. Ask: "Create a file called notes.txt with one line of text, then list the files here." Read each proposed action and approve it once.
6. Ask: "Explain what `find . -type f -size +100M` does." Compare the answer with your own reading.
7. Exit the session. `/help` shows the exit command for your version.
8. Clean up: delete the folder with `cd .. && rm -rf copilot-cli-try`. If you do not want to keep Copilot CLI, run `npm uninstall -g @github/copilot`.

## Exam tips

- GitHub Copilot CLI is the current terminal tool. The `gh copilot` extension, with its `suggest` and `explain` commands, is deprecated.
- Copilot asks for approval before it runs a command or changes a file. In programmatic mode (`-p`), you grant tools up front with `--allow-tool`.
- For Business and Enterprise members, an admin must enable the Copilot CLI policy. If a signed-in user cannot use it, check that policy first.
- Prompts in Copilot CLI use premium requests, and model multipliers apply.
- The trusted-folder prompt limits what Copilot can read and change. Do not trust your home directory.

## Key terms

- **GitHub Copilot CLI**: a standalone command-line program, started with `copilot`, that brings Copilot chat and agent features to the terminal.
- **Tool approval**: the prompt that asks you to allow or refuse a command or file change before it happens.
- **Programmatic mode**: running a single prompt with `-p`, with tools granted through flags.
- **Trusted folder**: a folder you confirm Copilot may read and work in.
- **`gh copilot` extension**: the older, deprecated GitHub CLI add-on with `suggest` and `explain` commands.
- **Premium requests**: the usage allowance consumed by prompts, multiplied by the chosen model.
