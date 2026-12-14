# Copilot Chat in the IDE: chat view, inline chat and quick chat

You are halfway through a function and a question comes up. Should you open a side panel, ask right there in the editor, or pop up a small box for a fast answer? Copilot Chat in your editor offers all three. Each one fits a different kind of work. Picking the right one keeps you focused and keeps your context clean.

## What Copilot Chat is

Copilot Chat lets you ask an AI model about your code in plain language. It can explain code, propose changes and answer general programming questions. In VS Code you can reach it in three ways: the **chat view**, **inline chat** and **quick chat**. Other editors, such as JetBrains IDEs and Visual Studio, also have a chat window and inline chat. The names, menus and shortcuts differ, so check the GitHub Copilot documentation for your editor.

## The three chat surfaces

| Surface | Where it opens | Best for | Default VS Code shortcut (Windows/Linux, macOS) |
|---|---|---|---|
| Chat view | A panel in the side bar | Longer conversations, follow-ups, history | `Ctrl+Alt+I`, `Ctrl+Cmd+I` |
| Inline chat | In the editor, at the cursor or selection | One focused change, shown in place | `Ctrl+I`, `Cmd+I` |
| Quick chat | A small box near the top of the window | A fast question without changing your layout | `Ctrl+Shift+Alt+L`, `Shift+Option+Cmd+L` |

Shortcuts can change between releases. Check **Keyboard Shortcuts** in VS Code, or search the Command Palette for "chat".

## The chat view

Open the chat view when a question needs some back and forth. It sits in the side bar, so your code stays visible next to it.

- **Conversation:** each message builds on the ones before it. You can ask a follow-up such as "now add type hints", and Copilot knows what "now" refers to.
- **History:** past conversations are kept in a history list. You can return to an earlier chat later.
- **Mode and model:** the chat view is where you choose a chat mode and a model. These choices matter most for bigger tasks. They are covered when we look at ask, edit and agent modes.

## Inline chat

Inline chat is for one local change. Select some code, or just place your cursor, and press `Ctrl+I` (`Cmd+I` on macOS). Type what you want.

- Copilot shows its proposal as a **diff** (a view of what would be added and removed) right in the file.
- You read it, then **accept** it, **discard** it, or type a follow-up to refine it.
- The change appears exactly where it will land, so you stay in your flow.
- In the VS Code terminal, the same shortcut opens inline chat to help you with a command.

## Quick chat

Quick chat is for a question you want answered without changing your layout. It opens as a small box near the top of the window, a bit like the Command Palette. Ask something like "what does this regular expression match", read the answer and press `Escape` to close it. If the answer turns into a longer discussion, open the same conversation in the chat view and keep going.

## Moving code from an answer into your files

Chat answers often include code blocks. Hover over a block and you will see actions:

- **Apply in Editor:** merges the block into the active file and shows the result as a change to review.
- **Insert at Cursor:** drops the block exactly where your cursor is.
- **Copy:** puts the block on the clipboard.
- **Insert into Terminal:** for shell commands, sends the block to the terminal so you can check it before you run it.

Whichever you choose, nothing should reach your file unseen. Read the change, run your tests, and only then keep it.

## Starting a new chat to reset context

Everything earlier in a conversation is part of the context Copilot uses.

- **Keep the same chat** while you are on the same task. Earlier messages help Copilot refine the work.
- **Start a new chat** when you switch to a different task or file. Old messages can pull answers in the wrong direction.

To start fresh, use the **New Chat** button (the plus sign at the top of the chat view), or type `/clear` in the chat input. Your old conversation stays in the history if you need it.

## Worked example

Here is a small function that averages a list. It fails with a `ZeroDivisionError` when the list is empty.

```python
def average(values):
    return sum(values) / len(values)
```

1. Select the function and press `Ctrl+I` (`Cmd+I` on macOS).
2. Type: `handle an empty list`.
3. Copilot shows a diff similar to this:

```python
def average(values: list[float]) -> float:
    if not values:
        return 0.0
    return sum(values) / len(values)
```

4. Decide whether returning `0.0` is right for your code. You might prefer to raise a `ValueError`. If so, type that as a follow-up instead of accepting.
5. Accept the version you agree with and run your tests.

Inline chat fits here because the change is small, local and easy to review in place. If you then wanted to discuss how averages should be reported across the whole project, the chat view would be the better place.

## Try it

You need VS Code with the GitHub Copilot extension signed in, or a Codespace (Copilot is preinstalled there).

1. Create a scratch file `chat_demo.py` and paste the `average` function from the worked example.
2. Select the function, open inline chat and ask it to handle an empty list. Review the diff, then discard it.
3. Open inline chat again and ask it to raise a `ValueError` for an empty list. Accept this version.
4. Open quick chat and ask: "What does the regular expression `^\d{3}-\d{4}$` match?" Press `Escape` to close it.
5. Open the chat view and ask for a pytest test for `average`. Hover over the code block and use **Insert at Cursor** in a new file. Read it before you save it.
6. Ask a follow-up in the same chat, then start a new chat with the plus button and find the old one in the history.
7. Clean up: delete `chat_demo.py` and any test file you created. If you used a Codespace, stop it.

## Exam tips

- Match the surface to the scenario: a change at the cursor shown in place points to **inline chat**; a multi-turn discussion points to the **chat view**; a fast question without leaving your layout points to **quick chat**.
- Earlier messages in a chat are part of the context. When answers drift after a task change, the fix is a **new chat** or `/clear`.
- Know the code block actions: **Apply in Editor**, **Insert at Cursor**, **Copy** and **Insert into Terminal**.
- Inline chat proposals appear as a diff you accept or discard. You stay responsible for reviewing them.

## Key terms

- **Chat view:** the Copilot Chat panel in the side bar, for conversations with follow-ups and history.
- **Inline chat:** chat opened in the editor at the cursor or selection, showing changes as a diff.
- **Quick chat:** a small chat box near the top of the window for fast questions.
- **Diff:** a view of lines added and removed by a proposed change.
- **Context:** the information Copilot uses to answer, including earlier messages in the same chat.
- **/clear:** a chat command that starts a new conversation.
