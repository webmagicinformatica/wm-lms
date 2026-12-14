# Context crafting: open files, selections, references and workspace search

You ask Copilot Chat why a total is wrong. It answers about a different function, in a file you opened an hour ago. The model did its best with what it could see. The fix is usually not a cleverer sentence. It is better context: the right files, the right lines, and nothing else.

## What context crafting is and why it matters

**Context** is everything Copilot sends to the model along with your words. That includes nearby code, open files, a selection, files you attach and the earlier turns of the conversation. **Context crafting** means choosing that material on purpose.

A model only knows what it is given. Its **context window** (the amount of text it can take in at once) is limited. Irrelevant material can push out useful material, or pull the answer in the wrong direction. So context crafting has two goals:

- **Add** what the answer depends on.
- **Remove** what it does not.

## What Copilot looks at by default

- **Completions** use the code before and after your cursor, the file name and language, and other files open in your editor tabs.
- **Chat in the IDE** usually includes the active file and any code you have selected. In VS Code the active file appears as an attached context item that you can remove.
- **Conversation history**: earlier questions and answers in the same chat are sent again with each new question.

This means your editor layout is part of your prompt. A related file in an open tab helps. A tab left over from yesterday's task is noise.

## Tools for adding context

| Tool | What it adds | Use it when |
|---|---|---|
| Open related files | Neighbouring code for completions | You are writing code that depends on another file |
| Close unrelated tabs | Removes noise | Tabs from an old task are still open |
| Select code | The exact lines you highlighted | You are asking about one function or block |
| `#selection` | The current selection, named in the prompt | You want the prompt to state it explicitly |
| `#file` | A specific file you pick | The answer depends on a file that is not open |
| `#codebase` | Relevant code found by searching the workspace | You do not know which files matter |
| `@workspace` | A chat participant that answers about the whole workspace | You have a repository-wide question |

In VS Code, type `#` in the chat box to see the available references. After `#file`, choose a file from the picker. You can also use the Add Context button, or drag a file into the chat. Other editors support fewer or different references, so check the Copilot documentation for your IDE.

`#codebase` is a reference you add to a prompt. `@workspace` is a participant you address the whole question to. Both search the repository using a code index rather than reading every file.

## Narrow or wide: choosing the scope

| Narrow | Wide |
|---|---|
| Select code, `#selection`, `#file` | `#codebase`, `@workspace` |
| You know where the code is | You do not know where it is |
| Small, focused, predictable | Uses more context, can include files you did not expect |

Start narrow. If your question is about one function, select it. If the answer also depends on another file, add it with `#file`. Go wide only when you do not know where the code lives. "Where is the session token checked?" is a good `@workspace` question. "Why does this loop skip the last item?" is not; select the loop instead.

## Check what was used: the references list

Each chat answer shows the references it drew on, as a collapsible list above the answer. In VS Code it reads "Used n references". Expand it every time the answer matters.

- If the file you expected is **missing**, add it with `#file` and ask again.
- If an **unrelated** file is listed, close it or start a new chat.

The references list is how you confirm what Copilot used, instead of guessing.

## When context goes stale

Long chats carry their old turns with them. If you have changed topic, or the code has changed since the early answers, the old turns can mislead the model. It may describe code that no longer exists. Start a new conversation with the **New Chat** button, or type `/clear`.

## Worked example

You have five tabs open from an old task, nothing selected, and you ask:

```text
Why is the total wrong?
```

Copilot has to guess which total you mean, and the old tabs pull it toward the wrong code.

Now close the old tabs, open `cart.py`, select the `calculate_total` function and ask:

```text
#selection Why does this return the wrong total when the cart is empty?
The discount rules are in #file:pricing.py
```

Before you trust the answer, expand the references list. You should see your selection in `cart.py` and `pricing.py`, and nothing from the old task.

## Try it

Use any repository you can open in VS Code, on your own computer or in a Codespace, with Copilot Chat signed in.

1. Open three or four files from the repository, including one that has nothing to do with the others.
2. Without selecting anything, ask in chat: `What does this function do?` Expand the references list and note what was used.
3. Select one function in the active file and ask the same question again. Compare the answer and the references.
4. Ask a question that depends on a file that is not open. Type `#file`, pick that file, and confirm it appears in the references.
5. Ask a repository-wide question with `@workspace`, for example `@workspace Where are the tests and how are they run?` Open one referenced file to check the answer.
6. Type `/clear` or select New Chat. Ask a follow-up about the earlier answer and notice that Copilot no longer has it.
7. Clean up: close the tabs you opened. If you used a Codespace, stop it. Nothing else was created.

## Exam tips

- A question about the whole repository, where you do not know which files matter, points to `@workspace` or `#codebase`. A question about one function points to selecting it or `#selection`.
- Open related files help completions; unrelated open files add noise. Closing unrelated tabs is a valid answer to "suggestions are off-topic".
- To confirm which files Copilot used, read the references list on the answer.
- If answers drift or describe old code after a long conversation, start a new chat or use `/clear`.
- Prefer the smallest context that answers the question.

## Key terms

- **Context**: everything sent to the model with your prompt: code, files, selection and chat history.
- **Context window**: the limited amount of text a model can take in at once.
- **Chat variable (reference)**: a `#` item such as `#file`, `#selection` or `#codebase` that attaches context to a prompt.
- **Chat participant**: an `@` helper such as `@workspace` that handles the whole question with its own context.
- **References list**: the list on a chat answer showing which files and selections were used.
- **`/clear`**: a chat command that starts a fresh conversation without the old history.
