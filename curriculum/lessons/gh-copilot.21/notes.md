# Small helpers: commit messages, issue drafts and Copilot in GitHub Mobile

You have just fixed a bug. The fix took an hour. The commit message took five seconds, so it says `fix stuff`. A month later, nobody, including you, knows what that commit was for.

Copilot can draft the small pieces of text around your code. These helpers are quick, but they share one rule: each one gives you a **draft**, and you decide what is saved.

## What these helpers are

- **Generated commit messages** in VS Code and GitHub Desktop, written from the changes you are about to commit.
- **Issue drafts** from Copilot Chat on GitHub.com, written from a plain description of the work.
- **Copilot Chat in GitHub Mobile**, for questions about code while you are away from your desk.

Which plans and editors include each helper changes over time. Check the current GitHub Copilot documentation for your plan.

## Generated commit messages

### In VS Code

1. Open the **Source Control** view.
2. Stage the changes you want to commit. Staging means choosing which changes go into the next commit.
3. Select the **sparkle icon** in the commit message box.
4. Copilot reads the diff (the line-by-line list of changes) and writes a summary line, sometimes with a short body.
5. Read it, edit it, then commit.

VS Code also lets you add instructions for commit message generation in its settings, for example to follow your team's message format. Setting names change, so check the VS Code Copilot documentation for the current one.

### In GitHub Desktop

Sign in with a GitHub account that has Copilot access. Next to the commit summary field there is a Copilot button. It fills in the summary and description from your changes, and you edit them before you commit.

### The limit

Copilot sees **what** changed. It cannot see **why** you changed it, which ticket asked for it, or what you tried first. The "why" is usually the most useful part of a commit message, so that is the part you add.

## Drafting issues with Copilot

On GitHub.com, open Copilot Chat and describe the work in plain words, including which repository it belongs to. Copilot drafts the issue with a title and a body. It can follow the repository's issue templates, and you can ask for several issues from one list of tasks.

The draft is shown for you to review. You can edit any part of it, and the issue is only created when you confirm. Before you confirm, check:

- the steps to reproduce and any versions are real, not invented;
- the acceptance criteria (the conditions that tell you the work is done) are the ones you actually want;
- nothing sensitive, such as secrets or customer data, was pasted into the prompt or the draft.

## Copilot Chat in GitHub Mobile

GitHub Mobile is the GitHub app for iOS and Android, and it includes Copilot Chat. You can ask general coding questions, or open a repository, file, issue or pull request and ask about it.

It suits reading and triage. Triage means sorting new work by urgency. For example, you can ask for a summary of a pull request before you review it, or ask how a function works while you wait for a train. It is not the place for large code changes, and its answers need the same checking as any other chat answer.

## Review generated text before you save

| Helper | What to check |
|---|---|
| Commit message | Covers the whole change, says why, links the right issue |
| Issue draft | Facts, steps and acceptance criteria are real; no sensitive data |
| Mobile chat answer | Matches the actual code before you act on it |

You stay accountable for every word you save, exactly as you do for generated code.

## Worked example

You change a function so it compares dates instead of full date and time values. Items due today were being marked overdue too early. You stage the change and select the sparkle icon. Copilot drafts:

```text
Update is_overdue function
```

That is accurate, but it does not help a teammate reading the history. You rewrite it:

```text
Fix overdue check for items due today

Compare dates instead of datetimes, so an item due today
is no longer marked overdue before the day ends.

Closes #42
```

The summary now names the problem, the body says why, and `Closes #42` links the issue so GitHub closes it when the commit reaches the default branch.

## Try it

1. On GitHub.com, create a new private repository named `copilot-helpers-test` and select **Add a README file**.
2. Open it in a Codespace: **Code > Codespaces > Create codespace on main**. Codespaces usage counts against your monthly free allowance; check the current pricing page.
3. Add one line to `README.md` and save. In the **Source Control** view, stage the file, select the sparkle icon and read the draft. Edit it to say why, then select **Commit** and **Sync Changes**.
4. On GitHub.com, open Copilot Chat from the Copilot icon at the top of the page. Ask: `Create an issue in <your-username>/copilot-helpers-test to add a contributing guide, with acceptance criteria.` Review the draft, change one line, then create it.
5. Optional: in GitHub Mobile, open Copilot Chat and ask what the repository contains.
6. Clean up: close the issue, delete the Codespace from **github.com/codespaces** (the **...** menu, then **Delete**), and delete the repository from **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- Commit message generation works from the changes you are about to commit. In VS Code it is the sparkle icon in the Source Control view; GitHub Desktop has a Copilot button by the summary field.
- An issue drafted in Copilot Chat on GitHub.com is a draft. Nothing is created until you review it and confirm.
- GitHub Mobile includes Copilot Chat for questions about repositories, files, issues and pull requests.
- Generated text, like generated code, is your responsibility. Expect questions that test review before saving.

## Key terms

- **Diff**: the list of lines added, removed or changed.
- **Staged changes**: the changes you have chosen for the next commit.
- **Issue draft**: Copilot's proposed issue title and body, shown for review before creation.
- **Acceptance criteria**: the conditions that show the work is done.
- **Triage**: sorting new work by urgency.
