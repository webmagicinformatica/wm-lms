# Ask, edit and agent modes

You type the same request into Copilot Chat twice: "add a status field to the Order model". The first time you get an explanation and some code to copy. The second time Copilot edits three files, runs your tests and fixes a failure. The difference is the chat mode. Knowing which mode to pick, and how to review what it does, keeps AI-assisted changes safe.

## What the modes are and why they matter

Copilot Chat in the IDE has a mode picker, usually at the bottom of the chat view. The mode decides how much Copilot may do on its own:

- **Ask mode** answers questions and explains code. It can show code blocks, but it does not change your files.
- **Edit mode** makes changes across several files, but only in the files you add to its working set.
- **Agent mode** takes a goal, works out which files to change, edits them, runs terminal commands and iterates on errors until the task is done or it needs you.

More autonomy means faster progress on bigger tasks, and more to review. Visual Studio Code usually gets new chat features first. Mode names, the modes on offer and extras such as custom modes differ between editors and versions, so check your editor's Copilot documentation.

## How each mode works

### Ask mode

Use ask mode to understand code, compare approaches or plan a change. Copilot uses the context you give it (open files, selections, references such as `#file`) and replies in the chat. If it shows code, you decide whether to copy or apply it. Nothing in your workspace changes on its own.

### Edit mode

In edit mode you choose the files. You add them to the working set, describe the change, and Copilot proposes edits in those files only. The edits appear as diffs in the editor. Edit mode does not run terminal commands. It suits changes where you already know the scope.

### Agent mode

In agent mode you describe the outcome, not the steps. Copilot:

1. makes a plan from your goal;
2. searches the workspace and edits the files it thinks are involved;
3. proposes terminal commands, such as running the tests;
4. reads the output and, if something fails, edits again and repeats.

A useful picture: agent mode is a capable intern with terminal access. It is fast, but you approve each command and you review the work. Agent mode can also call tools, including tools from MCP (Model Context Protocol) servers.

Each chat request may count against your plan's premium requests, depending on the model. Check the current documentation for your plan.

## Approving terminal commands and tool calls

Before agent mode runs a terminal command or a tool, it shows you exactly what it wants to run and waits for you to allow it. Read every command first: it runs in your environment with your permissions.

Your editor may offer settings that auto-approve some commands or tools. The agent then runs them without asking, so use these settings with care, and avoid them where secrets or production access are within reach.

## Reviewing, keeping and undoing changes

Edit and agent modes do not save their work silently. Changed files are listed in the chat, and each change appears as a diff in the editor. For each change you choose **Keep** or **Undo**, per change, per file or for everything at once.

Review the result as you would review a colleague's pull request:

- Read the diff, not just the chat summary.
- Run the tests and linters yourself.
- Undo anything you do not understand or did not ask for.

You stay accountable for every line, whichever mode wrote it.

## Checkpoints and when to start over

Checkpoints let you restore the workspace to how it was before a chat request. The exact controls depend on your editor version; Git commits on a branch are a dependable backup either way.

Start over when the agent goes in circles, undoing and redoing the same change, or when a long conversation drifts from your goal. Restore a checkpoint or undo the changes, open a new chat and give a clearer, smaller prompt. A fresh start often beats a long chain of corrections.

## Worked example: one task in three modes

Task: add a `status` field to an `Order` model, update the API schema and keep the tests passing.

| Mode | What you do | What Copilot does |
|---|---|---|
| Ask | Ask which files need to change | Lists the files and shows code; you apply it yourself |
| Edit | Add the model, schema and test file to the working set | Proposes diffs in those three files only |
| Agent | State the goal | Finds the files, edits them, asks to run the tests, sees a failure, fixes it |

In agent mode the agent proposes this command and waits:

```bash
python -m pytest -q
```

You allow it. The first run reports one failure because the schema is missing the new field. The agent edits the schema file and asks again before the second run.

## Try it

You need an editor with Copilot signed in (VS Code or a Codespace) and a small project of your own with tests. Check which modes your plan includes.

1. Create a throwaway branch: `git switch -c try-chat-modes`.
2. Open the Chat view and choose **Ask** in the mode picker. Ask which files you would change to add a field to one of your models. Run `git status` and confirm nothing changed.
3. Switch to **Edit**. Add two related files to the working set and ask for the change. **Undo** one change and **Keep** the other.
4. Switch to **Agent**. Ask it to add a small helper function with a unit test and run the tests. Read each command before you allow it.
5. Review the changed files and keep or undo each one.
6. Clean up: commit what is left on the throwaway branch, go back to your previous branch and delete it. If `git commit` reports nothing to commit, carry on.

```bash
git add -A
git commit -m "Try chat modes"
git switch -
git branch -D try-chat-modes
```

## Exam tips

- Ask mode never changes files; edit mode changes only the files in the working set; agent mode finds files, runs commands and iterates.
- If a scenario needs terminal commands, running tests or fixing errors across files you have not identified, the answer is usually agent mode.
- Agent mode asks for approval before terminal commands and tool calls; approving does not move accountability away from you.
- Keep, Undo and checkpoints are how you accept or reverse changes.
- Mode names and features vary by IDE; VS Code usually gets them first.

## Key terms

- **Mode picker**: the chat control that switches between ask, edit and agent modes.
- **Working set**: the files you add for edit mode to change.
- **Tool call**: an action the agent takes through a tool, such as running a command.
- **Checkpoint**: a point you can restore the workspace to, from before a chat request.
- **Keep / Undo**: controls for accepting or reverting each proposed change.
