# Use cases across the development lifecycle

Picture your first week on a new team. There is a repository you have never seen, a build that fails with a long stack trace, and a ticket for a report with a tricky date filter. GitHub Copilot can help with all of it, but not with one button. Each kind of task has a feature that fits it best.

## What this is and why it matters

Copilot is a set of features, not one. You get code completions as you type, chat inside your editor, and modes that can change several files for you. When you pick the right feature, you save time and get better results. Exam questions often describe a task and ask which Copilot feature helps most.

## Pick the feature by the size of the job

A **slash command** is a short chat command that starts with `/`, such as `/explain`. A **chat participant** starts with `@`, such as `@workspace`, and points your question at a particular source of context.

| Feature | Fits best when |
|---|---|
| Code completions | The code is small and local, and you can describe it in a comment or a function signature |
| Next edit suggestions | You make the same kind of edit in several places in a file |
| Inline chat | You want a change at the cursor or to a selection, shown as a diff |
| Chat view | You have a question, need an explanation or want a longer conversation |
| Edit and agent modes | The change spans several files; agent mode can also run commands after you approve them |

Ask two questions first: how big is the change, and do you need an answer or an edit? Command names and availability differ between editors and plans, so check the GitHub Copilot documentation for your editor.

## Learning an unfamiliar codebase or language

Ask the chat view what the project does and how it is organised. Add `@workspace` (or `#codebase`) so Copilot searches the whole repository. Select a function you do not understand and use `/explain`. This works for an unfamiliar language too, and you can ask follow-up questions in plain words, such as "What does this decorator do?"

## Boilerplate, scaffolding and repetitive edits

**Boilerplate** is code that looks almost the same every time, such as data classes, argument parsing or simple handlers. A clear comment or function signature is often enough for a completion to fill it in. In VS Code, `/new` can **scaffold** a starter project, which means it creates the first files and folders. When you repeat a small edit through a file, next edit suggestions predict where you will change code next, so you can move through the edits with Tab.

## Refactoring for readability

**Refactoring** changes the structure of code without changing what it does. Inline chat fits well here: select a long function, ask for smaller helper functions with clear names, and review the diff before you accept it. Run your tests afterwards to confirm the behaviour did not change.

## Documentation and docstrings

A **docstring** is the documentation string at the start of a function or class. Use `/doc` or a short chat request to draft docstrings, comments and README sections. Read each one against the code. A docstring that describes the wrong behaviour is worse than none.

## Debugging from an error message or stack trace

Give Copilot the evidence. Paste the full error message and **stack trace** (the list of function calls that led to the error) into chat, with the code it points to. Use `/fix` on selected code to get a proposed change. In VS Code, `@terminal` can explain a command that just failed in the terminal. Treat any fix as a guess until a test confirms it.

## Sample data, regular expressions and SQL

Copilot is good at small generated pieces:

- **Sample data**: ask for fake records, for example users with `example.com` email addresses. Never paste real customer data into a prompt.
- **Regular expressions**: describe the pattern in plain words, then test it with valid and invalid inputs.
- **SQL**: describe your tables and ask for a **parameterised query**, so user input is passed separately and never pasted into the query string.

```python
import sqlite3

conn = sqlite3.connect(":memory:")
conn.execute("CREATE TABLE tasks (id INTEGER PRIMARY KEY, title TEXT, owner TEXT)")
conn.execute("INSERT INTO tasks (title, owner) VALUES (?, ?)", ("Write docs", "asha"))

owner = "asha"
rows = conn.execute("SELECT id, title FROM tasks WHERE owner = ?", (owner,)).fetchall()
print(rows)
```

Running it prints one row: `[(1, 'Write docs')]`. The `?` placeholders keep data and SQL apart.

## Where Copilot helps least

- **New or rare libraries**: versions released after the model's training data may get outdated suggestions.
- **Private business rules**: rules that live in people's heads or in systems Copilot cannot see.
- **Design decisions**: chat can draft options to compare, but you weigh the trade-offs and own the result.
- **Security-critical code or regulated data**: review harder, test more, or write it yourself.

As a rule, Copilot helps most with common, well-known patterns in small tasks you can check quickly.

## Worked example: a regular expression from a comment

You type a comment, and a completion offers a pattern like the one below. This is a typical suggestion, not a guaranteed one.

```python
import re

# Match an ISO date like 2026-03-14 and capture year, month and day
ISO_DATE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")

print(ISO_DATE.match("2026-03-14").groups())
print(ISO_DATE.match("2026-13-99") is not None)
```

The first output line is `('2026', '03', '14')`, so a normal date works. The second line prints `True`: month 13, day 99 also matches, because the pattern checks only the shape of the text, not whether the date is real. Ask chat for invalid test inputs, then decide whether a regex is the right tool at all. For validation, a date parser such as `datetime.date.fromisoformat()` is the better choice, because it raises `ValueError` for an impossible date.

## Try it

1. Open a small project you own in VS Code with Copilot signed in, or in a Codespace.
2. Select one function, type `/explain` in chat and ask one follow-up question.
3. Create `scratch_regex.py`, type the comment from the worked example and accept a suggestion. Add the two `print` lines and run `python scratch_regex.py`.
4. Ask chat for five invalid date strings and check which ones your pattern accepts.
5. Ask chat for five fake user records as JSON with `example.com` email addresses.
6. Select a function, use `/doc` and compare the docstring with what the code does.
7. Clean up: delete `scratch_regex.py`, discard edits you do not want (`git restore .` discards all unstaged changes), and stop the Codespace if you used one.

## Exam tips

- "Understand unfamiliar code" points to `/explain` and the chat view; repository-wide questions point to `@workspace`.
- In debugging scenarios, the best prompt includes the full error message and stack trace, not just "it does not work".
- Repeated small edits suggest completions and next edit suggestions; changes across many files suggest edit or agent mode.
- Generated sample data should be fake, and generated SQL should use parameters.
- When a scenario involves very new libraries, private business rules or design decisions, expect the answer that keeps a human in charge.

## Key terms

- **Boilerplate**: repetitive code that looks almost the same every time.
- **Scaffold**: create the first files and folders of a project.
- **Refactoring**: changing structure without changing behaviour.
- **Docstring**: the documentation string at the start of a function or class.
- **Stack trace**: the list of calls that led to an error.
- **Parameterised query**: SQL with placeholders, where values are passed separately.
