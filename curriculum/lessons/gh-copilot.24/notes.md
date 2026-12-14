# Custom instructions and prompt files

You ask Copilot Chat for a unit test. It uses a different test framework from the one your team uses, so you correct it. The next day you correct it again. A new colleague hits the same problem a week later.

Custom instructions and prompt files fix this. You write the rules and the common tasks once, commit them to the repository, and every chat starts from them.

## What they are and why they matter

Think of a style guide handed to every new team member on day one. Custom instructions are that guide, written for Copilot.

There are two different tools here:

- **Custom instructions** are rules that Copilot adds to your requests **automatically**. You never paste them in.
- **Prompt files** are saved tasks that you run **on demand**, when you choose.

Both are plain Markdown files. Because they live in the repository, they are reviewed and versioned like any other code.

One limit to remember: custom instructions shape Copilot Chat, Copilot code review and agents, but they are **not used for inline code completions** (the ghost text as you type).

## Repository-wide instructions

Repository-wide rules go in one file: `.github/copilot-instructions.md`, at the root of your repository. Write short rules in natural language. Headings and bullets help you organise them.

```markdown
## Code style
- Add type hints to every function signature.
- Use snake_case for functions and variables.

## Tests
- Write tests with pytest in the tests folder.
- Cover one error case for every new function.
```

The same file is read by Copilot Chat in supported editors and on GitHub.com, by Copilot code review and by the Copilot coding agent. The list of supported editors and features changes, so check the current GitHub documentation.

How do you know the file was used? Expand the **references** list under a chat answer. When the instructions were applied, the file is listed there. If it is missing, check that instruction files are enabled in your editor's Copilot settings.

## Path-specific instructions

Some rules only make sense for part of the codebase, such as tests or database code. For those, add files that end in `.instructions.md` inside the `.github/instructions` folder. Each one starts with a short front matter header. The `applyTo` field holds a glob pattern that says which files the rules cover.

```markdown
---
applyTo: "tests/**/*.py"
---

- Use pytest fixtures for shared setup.
- Name each test after the behaviour it checks.
```

When you work on a matching file, Copilot uses these rules as well as the repository-wide file. Support differs by surface, so check the documentation for your editor.

## Personal and organization instructions

Instructions can also come from you and from your organization.

- **Personal instructions** are set in Copilot Chat on GitHub.com and apply to your own conversations there. Some editors also support personal instruction files in your user profile; check your editor's documentation.
- **Organization instructions** can be added by organization owners on Copilot Business or Copilot Enterprise. They apply to members' requests on the surfaces that support them.

When several sets apply, Copilot receives all of them. If they conflict, **personal** instructions take priority, then **repository**, then **organization**. It is better to avoid conflicts in the first place.

## AGENTS.md and agent instructions

`AGENTS.md` is an open format that several AI coding agents read, including the Copilot coding agent. Some editors can also use it in agent mode. You can place more than one `AGENTS.md` in a repository; the nearest one to the files being changed takes precedence. Use it for things an agent needs to know, such as how to build the project and run the tests.

## Prompt files for repeatable tasks

Instructions are always on. A prompt file is a saved task. It lives in `.github/prompts` and its name ends in `.prompt.md`.

```markdown
---
description: Add an API endpoint with tests
---

Add the endpoint the user describes.
- Create the route and its request and response schemas.
- Write pytest tests, including one error case.
- Follow the structure in [routes](../../app/routes/).
```

The header holds a short description. Below it you write the task the way you would write any good prompt: the goal, the steps and the constraints. A Markdown link points Copilot at existing code to follow, so you do not repeat that context every time. Prompt files can have other optional header fields; check your editor's documentation for the current list.

To run it, type `/` and the file name in chat, for example `/new-endpoint`, then add any details. Prompt files work in VS Code and some other editors; check the documentation for yours.

## What makes a good instruction

Good instructions are **short, specific and testable**. Testable means you can read an answer and check whether the rule was followed.

| Weak | Better |
|---|---|
| "Write good code" | "Add type hints to every function" |
| "Follow the wiki style guide" | "Use snake_case for names" |
| "Be thorough with tests" | "Cover one error case per function" |

Pointing to an outside document rarely works, because Copilot may not read it. Write the actual rule instead. Requests about tone or answer length are also less reliable than rules about the code.

## Summary table

| Type | Where it lives | When it applies |
|---|---|---|
| Repository | `.github/copilot-instructions.md` | Every supported request in the repository |
| Path-specific | `.github/instructions/*.instructions.md` | Requests about files that match `applyTo` |
| Personal | Copilot Chat on GitHub.com | Your own conversations |
| Organization | Organization Copilot settings | Members' requests on supported surfaces |
| Agent | `AGENTS.md`, anywhere in the repository | Agents that read the format |
| Prompt file | `.github/prompts/*.prompt.md` | Only when you run it |

## Try it

You need a repository you own and an editor with Copilot Chat, for example a Codespace (it uses your free monthly hours) or VS Code.

1. Create a new test repository and open it in a Codespace or VS Code.
2. In chat, ask: `Write a unit test for a function that adds two numbers.` Note which framework the answer uses.
3. Create `.github/copilot-instructions.md` with the code style and test rules shown above.
4. Start a new chat and ask the same question. Expand the references list and confirm the instructions file is listed.
5. Create `.github/prompts/review-checklist.prompt.md` with a short task, such as "List any function in the open file without type hints or tests".
6. In chat, type `/review-checklist` and run it.
7. Clean up: delete the two files or the whole test repository, and stop the Codespace if you used one.

## Exam tips

- Repository-wide instructions live in `.github/copilot-instructions.md`. Expect questions that offer other plausible paths.
- Path-specific files end in `.instructions.md`, sit in `.github/instructions` and use `applyTo` to choose files.
- A rule that must apply every time belongs in instructions; a task you run sometimes belongs in a prompt file, run with `/` and its name.
- If instructions conflict: personal, then repository, then organization. All of them are still sent.
- To confirm an instructions file was used, look for it in the answer's references list.

## Key terms

- **Custom instructions**: Markdown rules Copilot adds to requests automatically.
- **Path-specific instructions**: instruction files that apply only to files matching an `applyTo` glob.
- **Prompt file**: a saved, reusable task in a `.prompt.md` file, run from chat.
- **AGENTS.md**: an open format for instructions that AI coding agents read.
- **Front matter**: the header between `---` lines at the top of a file.
- **References list**: the list under a chat answer showing what context Copilot used.
