# From keystroke to suggestion: how Copilot builds and filters a prompt

You type a function signature, pause for a moment, and grey text appears with the rest of the function. It feels instant, but several steps happen in between. When you know those steps, you get better suggestions. You can also explain why a suggestion missed, and you can answer a common exam question: what leaves your editor, and what happens to it on the way?

## The idea: Copilot only knows what it gathers

Think of a new contractor. They only know what is on the desk you show them. If the drawings are not on the desk, they guess.

Copilot works the same way. For a code completion it does not read your whole disk or your whole repository. It works from the **context** that the Copilot extension in your editor gathers at the moment you type.

## The pipeline, step by step

| Stage | What happens |
|---|---|
| 1. Context gathering | The editor extension collects code and details around your cursor |
| 2. Prompt construction | The context is ranked and trimmed to fit what the model can read |
| 3. Transmission | The prompt goes over an encrypted connection to the Copilot service |
| 4. Input checks | The service checks the prompt |
| 5. Model response | A large language model predicts the code that most likely comes next |
| 6. Output checks | The suggestion is filtered and cleaned up |
| 7. Display | Your editor shows the suggestion as ghost text |

### 1. Context gathering

When you pause typing, the extension collects:

- **Code before the cursor** (sometimes called the prefix).
- **Code after the cursor** (the suffix). The suggestion has to fit between the two.
- **The file name and language**, which tell the model what kind of code to write.
- **Snippets from files open in your editor tabs**, which can hold related types, helpers and patterns.

Files covered by content exclusion settings are left out. They are not used as context.

### 2. Prompt construction

A model can only read a limited amount of text at once, called its context window. The extension cannot send everything. It ranks what it gathered and trims it to fit. **Code near the cursor comes first**, because it predicts the next line best. Snippets from open tabs that look relevant are added if there is room. The rest is dropped.

This is why closing unrelated tabs and opening related files often improves suggestions.

### 3. Encrypted transmission

The prompt travels over an encrypted connection (HTTPS) to the Copilot service that GitHub runs. What is kept, and for how long, depends on the feature and the plan. That is covered under what Copilot sends, keeps and trains on. The GitHub Copilot Trust Center is the source of truth.

### 4 and 6. Filters on the way in and out

The service checks both the prompt and the suggestion. GitHub describes several kinds of filter:

- **Harmful content and misuse**: offensive content and attempts to misuse the service.
- **Secrets-like strings and insecure patterns**: for example hard-coded passwords or keys, and some common insecure coding patterns.
- **Public code matching**: if your setting blocks suggestions that match public code on GitHub, a matching suggestion is not shown. If matches are allowed, no blocking happens at this step.

Filters reduce risk. They do not replace your review. You still read, test and own every line you accept.

### 5. The model response

A large language model predicts the most likely code to come next, based only on the prompt. It may return more than one candidate, which is why some editors let you cycle through alternatives.

### 7. Post-processing and ghost text

The suggestion is cleaned up and sent back to your editor. The editor shows it as **ghost text**, grey text at the cursor. Press Tab to accept it, or keep typing to ignore it.

## How a chat request differs

A chat request follows the same basic path, with an encrypted connection, filters and a model. But it carries more.

| | Code completion | Chat request |
|---|---|---|
| Starts | When you pause typing | When you send a question |
| Intent | Inferred from the code | Stated in your own words |
| Context | Gathered automatically | Plus selections, referenced files and the conversation so far |
| Result | Ghost text | An answer, proposed edits and, in agent mode, tool calls |

In agent mode, Copilot can call tools such as running a terminal command. You approve those steps before they run.

## Worked example

Here is a small Python file. The first two lines already exist:

```python
import re

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def is_valid_email(address: str) -> bool:
    """Return True if address looks like an email address."""
    return bool(EMAIL_PATTERN.match(address))
```

You type the signature and the docstring. Those lines sit right before the cursor, so they lead the prompt. The import and `EMAIL_PATTERN` are nearby, so they are in the prompt too. Copilot suggests the `return` line as ghost text, and it **reuses** `EMAIL_PATTERN` because the model saw it.

Now imagine the pattern lived in another file that was not open. The model would not see it. The suggestion would likely write a new pattern instead.

## Try it

1. Open VS Code or a Codespace with Copilot enabled and signed in.
2. Create a scratch file named `scratch_email.py`.
3. Type the `import re` line and the `EMAIL_PATTERN` line from the example.
4. Type the function signature and the docstring, then pause. Check whether the ghost text uses `EMAIL_PATTERN`. Press Tab to accept it.
5. Delete the function, then delete the `EMAIL_PATTERN` line. Type the signature and docstring again and compare the suggestion.
6. Open **View > Output** and choose the GitHub Copilot entry in the drop-down (names can vary by version). Look at the log lines as you type.
7. Clean up: close the file and delete `scratch_email.py`.

## Exam tips

- For completions, context comes from code before and after the cursor, the file name and language, and open tabs. It does not come from a scan of the whole repository.
- Nearby code carries the most weight. Opening related files and closing unrelated ones improves relevance.
- Prompts travel encrypted to the Copilot service. Filters run on both the prompt and the suggestion.
- The public code matching filter only removes suggestions when the setting is set to block matches.
- Chat differs from completions: it adds your stated intent, references and history, and in agent mode it can call tools that you approve.

## Key terms

- **Context**: the code and details Copilot gathers to build a prompt.
- **Prompt**: the ranked, trimmed text sent to the model.
- **Context window**: the limit on how much text a model can read at once.
- **Ghost text**: a grey inline suggestion you accept with Tab.
- **Public code matching filter**: a setting that can block suggestions matching public code on GitHub.
- **Content exclusion**: a setting that stops chosen files from being used by Copilot.
