# Slash commands, chat participants and chat variables

You select a function, ask Copilot Chat "why does this fail?", and the answer talks about a file you were not even looking at. The question was reasonable. Copilot read the wrong context. Copilot Chat gives you three short pieces of syntax to steer it: slash commands, chat participants and chat variables. Each one starts with its own symbol, and you can combine them in a single prompt.

## Three symbols, three jobs

| Symbol | Name | What it controls | Example |
|---|---|---|---|
| `/` | Slash command | The task | `/explain` |
| `@` | Chat participant | Who answers | `@workspace` |
| `#` | Chat variable (also called a context reference) | What Copilot reads | `#selection` |

A simple way to remember them: **slash for the task, at for who, hash for what**.

## Slash commands: name the task

A slash command is a shortcut for a common task, so you don't have to describe it in full. The ones you will use most:

- `/explain`: describes what the selected code, or the active file, does.
- `/fix`: proposes a fix for a problem in the selected code.
- `/tests`: writes unit tests for the selected code.
- `/doc`: adds documentation comments, such as docstrings in Python.
- `/new`: scaffolds a new project or a set of files from a description.
- `/clear`: starts a fresh chat session, so the old conversation no longer acts as context.
- `/help`: shows help on using Copilot Chat.

Two of these are easy to mix up. `/new` creates new files or a new project. `/clear` creates a new conversation. If an answer seems stuck on something you said earlier, `/clear` is the one you want.

Type a single `/` in the chat box to see the full list. The list depends on your editor, the chat mode you are in and any extensions you have installed.

## Chat participants: choose who answers

A chat participant is a specialist that handles your question with its own knowledge and tools. In VS Code the built-in ones are:

- `@workspace`: answers questions about the code in your open project. It searches your files to find the relevant ones.
- `@terminal`: helps with the integrated terminal and shell commands.
- `@vscode`: answers questions about the editor itself, such as which setting turns a feature off.
- `@github`: brings in GitHub-specific skills, such as questions about repositories, issues and pull requests.

You address one participant per prompt, and it goes at the start. Extensions can add participants of their own.

## Chat variables: choose what Copilot reads

Chat variables attach a precise piece of context to your prompt:

- `#file`: attaches a file you pick by name, even if it isn't open.
- `#selection`: sends only the code you have highlighted.
- `#codebase`: searches the whole codebase for relevant code and adds what it finds as context.
- `#editor`: the visible part of the active file.
- `#terminalLastCommand` and `#terminalSelection`: the last command you ran in the terminal and its output, or the terminal text you selected.

Type `#` in the chat box to see what is available. You can also use the **Add Context** button or drag a file into the chat.

`#codebase` and `@workspace` sound alike. The difference is that a participant takes over the whole prompt, while a variable only adds context to it.

## Combining them in one prompt

The order is: participant first, then the slash command, then your own words with any `#` references.

```text
@workspace /explain how is a request authenticated?
```

```text
/tests #selection #file:conftest.py
Use pytest. Cover empty input and an invalid date.
```

## Check the references list

When an answer arrives, Copilot shows a collapsed list of the references it used above the reply (for example "Used 3 references"). Expand it. If a file you expected is not listed, Copilot did not read it, so attach it with `#file` and ask again. This is the fastest way to tell a context problem from a prompt problem.

## Differences between editors

Not every editor has every shortcut.

- `@vscode` and `@terminal` belong to VS Code.
- Visual Studio, JetBrains IDEs, Xcode and Eclipse each have their own set of commands, participants and references, and some names differ.
- New chat features often arrive in VS Code first.

Before you rely on a shortcut in another editor, check the GitHub Copilot Chat cheat sheet in the GitHub documentation and select your IDE.

## Worked example: building one prompt

You have selected a small Python function, `parse_date`, and you want tests for it.

1. `/tests` on its own works, but Copilot has to guess the scope.
2. `/tests #selection` ties the request to exactly the function you highlighted.
3. `/tests #selection #file:conftest.py` adds your shared test fixtures file, so the new tests reuse what the project already has.
4. Adding plain-language constraints, "Use pytest. Cover empty input and an invalid date.", tells Copilot the framework and the cases you care about.

Then expand the references list and confirm that both the selection and the fixtures file appear.

## Try it

Use any small Python repository you own, in VS Code or a GitHub Codespace with Copilot enabled.

1. Open a Python file and select one function.
2. In the Chat view, type `/` and read the list of commands your editor offers.
3. Run `/explain #selection` and expand the references list on the answer.
4. Run `/tests #selection` and add one sentence naming your test framework and one edge case.
5. Ask `@vscode how do I turn off inline suggestions for Markdown?` and compare it with the same question without `@vscode`.
6. Ask `@terminal how do I list the five largest files in this folder?`
7. Type `/clear` and confirm that the conversation starts fresh.
8. Clean up: delete any test files you created and do not want to keep (or run `git checkout -- .` to discard unstaged changes), and stop the Codespace if you used one.

## Exam tips

- Match the symbol to the job: `/` is the task, `@` is who answers, `#` is the context Copilot reads.
- For a question about the whole repository, think `@workspace` (or `#codebase`). For a question about a few lines, think `#selection` or `#file`.
- `/clear` resets the conversation; `/new` scaffolds a project or files. Scenarios about stale or confused answers point to `/clear`.
- A question about editor settings or features points to `@vscode`; shell commands point to `@terminal`. Both are VS Code participants.
- To check what context an answer used, look at its references list.

## Key terms

- **Slash command**: a `/` shortcut that names a common task, such as `/explain` or `/tests`.
- **Chat participant**: an `@` specialist that handles the whole prompt, such as `@workspace`.
- **Chat variable (context reference)**: a `#` item that attaches specific context, such as `#file` or `#selection`.
- **References list**: the expandable list on a chat answer showing the files and context Copilot used.
- **Copilot Chat cheat sheet**: the GitHub documentation page that lists the commands, participants and references for each IDE.
