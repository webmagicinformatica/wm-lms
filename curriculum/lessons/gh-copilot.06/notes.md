# Chat under the hood: workspace context, indexing and references

You ask Copilot Chat where your app checks passwords, and it names a file you have never opened. A minute later a colleague asks the same question and gets a slightly different answer. This is not magic. Chat searched your repository, picked some code and built a prompt from it. Once you know how that works, you can tell when an answer is grounded in your code and when it is a guess.

## What it is and why it matters

A large language model only sees the text in its prompt. That prompt has a size limit called the **context window**. Most repositories are far bigger than that, so Copilot Chat cannot send your whole codebase. For repository-wide questions, it **searches** for the most relevant code and adds only those snippets to the prompt.

This matters for two reasons:

- The quality of an answer depends on what the search found. If the right file was not found, that part of the answer is not based on your code.
- You can check what was used. Every answer lists its **references**.

## How chat finds relevant code

In VS Code you can ask a repository-wide question in two ways:

- the `@workspace` chat participant, for example `@workspace where is the login form validated?`
- the `#codebase` reference added to a prompt, for example `Which files read the DATABASE_URL setting? #codebase`

Recent VS Code versions lean towards `#codebase`, and in agent mode Copilot can search the codebase on its own when it decides it needs more context. Other editors offer similar features, sometimes with different names. Check the current feature matrix in the GitHub Copilot documentation.

Behind either one, the steps are broadly the same:

1. Copilot works out what to look for: key terms, likely file names and symbols such as function and class names.
2. It searches a code index. The search can combine semantic search, which matches meaning, with ordinary text search.
3. The best results are trimmed to fit the context window.
4. Those snippets go into the prompt together with your question, your current file or selection, and any custom instructions files.
5. The model writes the answer, and chat shows it with the references it used.

## Remote, local and basic indexes

An **index** is a prepared map of your code that makes search fast.

| Index | Built where | Used when | Notes |
|---|---|---|---|
| Remote index | By GitHub | The repository is hosted on GitHub | Scales to large codebases; reflects code you have pushed |
| Local index | On your machine | No remote index is available | Has size limits; check the docs |
| Basic search | On your machine | Neither index is available | Simpler and less precise |

On GitHub.com, Copilot Chat can index a repository for you when you ask about it. The exact size limits, and where your editor shows which index is in use, change between versions, so check the current documentation.

One practical point: a remote index reflects the code on GitHub. If you have just written a file and not pushed it yet, point chat at it directly with `#file` instead of relying on search.

## The references list

Under each chat answer, VS Code shows a collapsed line such as **Used 3 references**. Expand it to see:

- the files the answer drew on, sometimes with line ranges
- instructions files that were applied, such as `.github/copilot-instructions.md`

Click an entry to open it. Chat on GitHub.com shows references too. If the file you expected is missing, attach it with `#file`, or select the code, and ask again.

## Tool calls in agent mode

In agent mode, Copilot does more than answer. It calls **tools**: codebase search, reading files, editing files, running terminal commands, and tools from any MCP servers you have added. Each tool call appears in the chat as a step, so you can follow what it looked at and what it changed.

Before a terminal command or another sensitive tool runs, you get an **approval prompt** that shows what will run. You can allow it, or decline and give different directions. Whatever a tool returns, such as test output or an error message, goes back into the context for the next step. Editors offer settings to approve some tools automatically. Use them only for tools and commands you trust, because you stay responsible for what runs.

## Why answers differ between runs

The same question can give different answers. The main reasons:

- **Sampling**: the model picks each next word with some randomness, so wording and even approach can change.
- **Different snippets**: search results change as files change or the index updates.
- **Different context**: open files, your selection, chat history and instructions files all feed the prompt.
- **Different model**: switching models in the model picker changes the answer.

This is expected behaviour, not a fault. When an answer matters, check its references and test the code.

## Worked example

You work in a repository called `octo-app` that is hosted on GitHub. In VS Code you ask:

```text
@workspace Where do we send the password reset email?
```

The answer names a function and shows a references list like this:

```text
Used 3 references
  src/auth/reset.py
  src/email/sender.py
  .github/copilot-instructions.md
```

You open `src/auth/reset.py` and confirm the function exists. But your team keeps email templates in a `templates/email/` folder, and no template is listed. So the part of the answer about templates is a guess. You attach the template file with `#file` and ask again, and this time the answer uses it.

## Try it

1. Open a repository you own in VS Code or in a Codespace, with Copilot signed in.
2. Open the Chat view in ask mode and type: `@workspace What does this project do, and where is its entry point?` (or use `#codebase` if your version prefers it).
3. Expand the references list under the answer and open two of the files. Check that the answer matches what you see.
4. Start a new chat and ask the same question. Compare the wording and the references.
5. Switch to agent mode and ask: `List the files in the root folder using the terminal.` Read the approval prompt, then allow or decline the command.
6. Clean up: if agent mode changed any files, discard those changes in the Source Control view, and stop the Codespace if you used one.

## Exam tips

- When a scenario asks how chat can answer about code you have not opened, the answer is search over an index (`@workspace` or `#codebase`), not sending the whole repository.
- Know when each index is used: a remote index for repositories hosted on GitHub, a local index when no remote index is available, and basic search as the fallback.
- To find out which files an answer relied on, look at the references list on that answer.
- In agent mode, terminal commands wait for your approval, and tool results feed back into the context. You remain accountable for what runs.
- Different answers to the same prompt are expected: sampling, retrieved snippets, context and model choice all vary.

## Key terms

- **Context window**: the size limit on the text a model can take in one request.
- **@workspace**: a chat participant in VS Code for questions about the whole repository.
- **#codebase**: a chat reference that tells Copilot to search the codebase for relevant code.
- **Index**: a prepared map of your code that makes search fast; remote (built by GitHub) or local (built on your machine).
- **Semantic search**: search that matches meaning rather than exact words.
- **References list**: the list under a chat answer of the files and instructions it used.
- **Tool call**: an action agent mode takes, such as reading a file or running a command.
- **Approval prompt**: the request to allow or decline a command before it runs.
