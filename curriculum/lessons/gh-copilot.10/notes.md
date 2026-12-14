# Code completions and next edit suggestions

You type a function name, pause, and faded grey text appears with the whole body already written. Most of it is what you wanted, but one line is not. You need a quick way to keep the good part, skip the rest and carry on working.

## What completions are

A **code completion** is a suggestion that GitHub Copilot makes while you type in your editor. Copilot reads the code around your cursor, the file name and language, and other open files. Then it suggests what comes next. A suggestion can finish a line, a block or a whole function.

Think of the autocomplete on a phone keyboard, but for code. It can suggest whole lines, and it can even predict your next edit.

Completions need no chat prompt. Your code, your comments and your names are the prompt.

## How a suggestion appears

The suggestion appears as **ghost text**: faded text after your cursor. It is not part of the file until you accept it. You have three choices:

- Press **Tab** to accept all of it.
- Press **Esc** to dismiss it.
- Keep typing. If what you type no longer matches, the suggestion updates or disappears.

## Accept part of a suggestion, or see alternatives

Often the start of a suggestion is right and the end is not. You don't have to take everything. Accept it **word by word** with the accept-next-word shortcut, and press it again until you have the part you want. Then press Esc or keep typing.

Copilot may also have more than one suggestion for the same spot. You can cycle through the **alternatives** with the next and previous shortcuts. In VS Code, if you hover over the ghost text, a small toolbar shows how many suggestions there are, with arrows to move between them.

If no suggestion appears, you can ask for one with the trigger shortcut.

### Keyboard shortcuts

| Action | VS Code (Windows, Linux) | VS Code (macOS) | JetBrains IDEs |
|---|---|---|---|
| Accept the suggestion | `Tab` | `Tab` | `Tab` |
| Dismiss | `Esc` | `Esc` | `Esc` |
| Accept the next word | `Ctrl+Right Arrow` | `Cmd+Right Arrow` | `Ctrl+Right Arrow` (`Cmd+Right Arrow` on macOS) |
| Next suggestion | `Alt+]` | `Option+]` | `Alt+]` (`Option+]` on macOS) |
| Previous suggestion | `Alt+[` | `Option+[` | `Alt+[` (`Option+[` on macOS) |
| Ask for a suggestion | `Alt+\` | `Option+\` | `Alt+\` (`Option+\` on macOS) |

These are defaults. You can remap them, and they can change between versions. Check your editor's keymap (in VS Code, **File > Preferences > Keyboard Shortcuts**; in JetBrains IDEs, **Settings > Keymap**) and GitHub's documentation page on Copilot keyboard shortcuts.

## Steer completions with comments and signatures

Completions come from context, so you shape them by what you write before the cursor.

- **Comment-driven:** write a comment in plain words that says what the next code should do.
- **Signature-driven:** write a descriptive function name, clear parameter names, type hints and a docstring with one example of input and output.

Specific beats vague. `# parse date` gives Copilot little to work with. `# Parse an ISO 8601 date string and return None if it is invalid` tells it the format and the failure case.

A suggestion is still a draft. Read it, and run it with a test input before you keep it.

## Next edit suggestions

Completions finish what you are typing at the cursor. **Next edit suggestions** do something different. They look at the edit you just made and predict the next change you will need. That change can be somewhere else in the file.

Typical cases:

- You rename a parameter, and the lines that still use the old name need updating.
- You add a field to a class, and the constructor needs it too.
- You fix a mistake that is repeated a few lines further down.

In VS Code, an arrow appears in the **gutter**, the narrow strip beside the line numbers, next to the line Copilot wants to change. Press **Tab** to jump to the edit and see it. Press **Tab** again to accept it, or **Esc** to leave it.

You can turn the feature on or off with the VS Code setting `github.copilot.nextEditSuggestions.enabled`. Whether it is on by default, and which other editors support it, can change. Check the current documentation for your editor.

## Completions vs next edit suggestions

| | Completions | Next edit suggestions |
|---|---|---|
| Where | At the cursor | Anywhere in the file |
| What | Finish what you are typing | Predict your next change |
| How it shows | Ghost text | Arrow in the gutter, then the proposed change |
| Accepting | `Tab` accepts | First `Tab` jumps, second `Tab` accepts |

## Worked example

Start with a comment, an import and a signature with a docstring. Copilot then usually suggests a body close to this:

```python
# Convert a title to a URL slug: lowercase words joined by hyphens
import re

def slugify(title: str) -> str:
    """Return a slug, for example 'Hello World' becomes 'hello-world'."""

    words = re.findall(r"[a-z0-9]+", title.lower())
    return "-".join(words)
```

Accept the body word by word, so you read each part as you take it. Then check it:

```bash
python3 -c "from scratch_slug import slugify; print(slugify('Hello World'))"
```

If the file is saved as `scratch_slug.py`, this prints `hello-world`.

Now rename the parameter `title` to `text` in the signature. The body still uses `title`, so it is now wrong. In VS Code, an arrow appears beside the line that uses the old name. Press Tab to jump to it, then Tab again to accept the change.

Your suggestions may differ, because Copilot output is not the same every time.

## Try it

1. Open any repository in VS Code or a Codespace with Copilot signed in. The Copilot status icon should show it is active. Copilot Free has a monthly limit on completions; check the current documentation.
2. Create a file named `scratch_slug.py`.
3. Type the comment, the import, the signature and the docstring from the worked example. Wait for ghost text.
4. Press `Ctrl+Right Arrow` (`Cmd+Right Arrow` on macOS) a few times to accept part of it, then press Esc.
5. Press `Alt+\` (`Option+\` on macOS) to ask again, and `Alt+]` to see another suggestion. Accept one with Tab.
6. Run the check command and confirm it prints `hello-world`. Fix the body if it does not.
7. Rename the parameter and watch for the gutter arrow. Press Tab, then Tab again.
8. Clean up: delete `scratch_slug.py`. If you used a Codespace, stop it.

## Exam tips

- Tab accepts the whole suggestion, Esc dismisses it, and the accept-next-word shortcut takes only part of it.
- Alt+] and Alt+[ cycle through alternative suggestions; Alt+\ asks for one when none appears.
- A clear comment, descriptive names, type hints and a docstring are the way to steer completions.
- If a question describes a change suggested away from the cursor after you edit something, the answer is next edit suggestions, not ordinary completions.

## Key terms

- **Code completion:** a suggestion Copilot makes as you type, based on the code around your cursor.
- **Ghost text:** faded suggested text that is not part of the file until you accept it.
- **Alternative suggestions:** other suggestions for the same spot that you can cycle through.
- **Next edit suggestions:** predictions of the next change you need, which can be anywhere in the file.
- **Gutter:** the narrow strip beside the line numbers where the next edit arrow appears.
