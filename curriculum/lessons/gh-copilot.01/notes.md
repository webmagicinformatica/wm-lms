# GitHub Copilot: what it does, plans and responsible use

You write a comment that describes a function, start typing its first line, and grey text appears in your editor with a complete body. It looks right, and it even runs. Should you accept it?

## What Copilot is and why it matters

GitHub Copilot is an AI coding assistant. It is built into code editors and into github.com. A helpful way to picture it is a fast pair programmer sitting next to you.

- It has read a great deal of code, so it can predict what usually comes next, in many languages and frameworks.
- It has **not** seen your requirements, your team's rules or the bug report you are fixing.
- It only sees the context you give it: the open file, nearby code, your comments and your questions.

So Copilot proposes, and you decide. Every suggestion is a draft until you have read it and tested it.

## Main features

| Feature | Where | What it does |
|---|---|---|
| Code completion | Supported editors, such as Visual Studio Code, Visual Studio and JetBrains IDEs | Shows a suggestion in grey text as you type. Press Tab to accept it. |
| Copilot Chat | Your editor and github.com | Answers questions in plain language, such as "explain this file" or "why does this test fail". |
| Agent mode | Your editor | Edits several files and proposes commands to run, which you approve. |
| Copilot coding agent | github.com | Takes an issue assigned to it, works on a branch and opens a pull request for you to review. |
| Pull request summaries | github.com | Writes a summary of the changes for the pull request description, which saves reviewers time. |

Whatever the feature, the output is the same kind of thing: a proposal that a person reviews. Copilot features and the list of supported editors change often, so check the current GitHub Copilot documentation.

## Plans and what organizations control

Copilot has plans for individuals and plans for organizations.

- **Individual plans:** Copilot Free, Copilot Pro and Copilot Pro+. Free gives you a limited amount of code completions and chat each month. The paid plans raise those limits and add features.
- **Organization plans:** Copilot Business and Copilot Enterprise. The organization buys seats and decides which members get one.

On organization plans, admins also control how Copilot is used:

- **Policies** decide which Copilot features members may use, for example Chat on github.com, agent features and the filter for public code.
- **Content exclusions** stop Copilot from using chosen files or folders as context. Copilot does not use excluded content to inform its suggestions, and code completion is not offered in those files.

Plans, limits and prices change often. Check the current Copilot plans page rather than relying on numbers you remember.

## The filter for public code

Copilot has a duplicate-detection filter, shown in settings as **Suggestions matching public code**.

- **Blocked:** Copilot checks suggestions against public code on GitHub and hides any that match.
- **Allowed:** matching suggestions can appear. Where code referencing is available, Copilot shows where similar public code appears, so you can check its license.

On individual plans you choose this setting yourself. In an organization, an admin sets it as a policy.

## Using suggestions responsibly

- **Review** every suggestion as if a new teammate wrote it. Check names, edge cases and error handling.
- **Test** it. Run your existing tests and add new ones for your own rules.
- **Let your normal checks run** on the pull request, such as code review, workflows and code scanning.
- **Keep secrets out of prompts.** Never paste passwords, keys or tokens into Chat.
- **Own the result.** The code you merge is your code, and you are responsible for it.

## Worked example: a completion, then a test

In Python, you import the regular expression module, write a comment that describes the function and type its first line. Copilot suggests the body. Then you add two quick tests.

```python
import re

# Return True if value is a hex colour like "#1a2b3c"
def is_hex_colour(value):
    return re.fullmatch(r"#[0-9a-fA-F]{6}", value) is not None

assert is_hex_colour("#1a2b3c")
assert not is_hex_colour("#1a2b3")
```

The suggested pattern matches a hash sign followed by exactly six hexadecimal characters. A full six-digit colour passes, and a five-digit one fails, as expected.

But what about the short form `#abc`? This suggestion rejects it. Whether that is a bug depends on your requirements, which Copilot never saw. That is exactly why you test against your own rules.

## Worked example: Chat explains a workflow

Chat is just as useful for reading code. Open a workflow file like this one on github.com, open Copilot Chat and ask it to explain the file.

```yaml
name: CI
on:
  push:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: echo "Running tests"
```

Copilot describes the trigger, the job and each step in plain words. Then you check that explanation against the file itself, line by line.

## Try it

1. Sign in to github.com and open your Copilot settings (profile picture, then **Settings**, then **Copilot**). If Copilot is not set up, start Copilot Free. If the menu differs, follow the current Copilot documentation.
2. On the same page, find **Suggestions matching public code** and note whether it is Blocked or Allowed.
3. Open a repository you own that has a file in `.github/workflows`. Open the file, open Copilot Chat from the Copilot icon and ask: "Explain this workflow file." Compare the answer with the file.
4. Open a codespace on that repository, or Visual Studio Code with the GitHub Copilot extension signed in. Create `colour.py`, type the import, the comment and the `def` line from the example, wait for a suggestion and press Tab. Your suggestion may differ.
5. Add the two `assert` lines and run `python3 colour.py`. No output means both tests passed.
6. Add `assert is_hex_colour("#abc")` and run it again. If you see an `AssertionError`, the suggestion rejects the short form. Decide whether your requirements allow it.
7. Clean up: delete `colour.py` without committing it, and stop and delete the codespace if you created one.

## Exam tips

- Expect questions where a suggestion "works": the right answer is still to review it and test it, because you are responsible for the code.
- Know the split: Free, Pro and Pro+ are for individuals; Business and Enterprise add organization control with seats, policies and content exclusions.
- The duplicate-detection filter blocks suggestions that match public code on GitHub.
- Copilot Chat works in the editor and on github.com; the coding agent turns an assigned issue into a pull request.

## Key terms

- **Code completion:** suggestions shown in grey text as you type, accepted with Tab.
- **Copilot Chat:** a chat interface for asking about code in your editor or on github.com.
- **Agent mode:** an editor mode where Copilot edits several files and proposes commands.
- **Copilot coding agent:** works on an assigned issue and opens a pull request.
- **Policy:** an organization setting that controls which Copilot features members may use.
- **Content exclusion:** files or folders Copilot must not use as context.
- **Suggestions matching public code:** the setting for the duplicate-detection filter.
