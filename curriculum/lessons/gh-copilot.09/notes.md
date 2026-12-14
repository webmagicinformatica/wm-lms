# Why suggestions vary and fail: context limits, training cut-off and non-determinism

You ask Copilot for a small function, and it calls a method your library removed in its last major version. A colleague asks the same question and gets different code. Neither result is random bad luck. Each poor suggestion has a cause. Once you can name the cause, you know which fix to try, and when to stop prompting and write the code yourself.

## Four reasons suggestions go wrong

| Cause | What you see | First fix |
|---|---|---|
| Limited context | Code ignores a helper or type defined elsewhere | Open or reference the right file, select the code you mean |
| Training cut-off | Old or deprecated APIs, missing new features | State the version, add docs, try another model |
| Non-determinism | A different answer each time you ask | Be specific, compare alternatives, test what you keep |
| Uneven coverage | Weak suggestions in rare languages or internal frameworks | Show an example of the pattern you want |

## Limited context: what the model cannot see

The model only knows what Copilot sends with the request. For a code completion, Copilot gathers:

- the code before and after your cursor
- the file name and language
- snippets from your open tabs

The **context window**, the amount of text a model can take in at once, has a fixed size, so not everything fits. Code in closed files and code far from the cursor is often left out.

Chat has the same limit. In a long conversation, earlier messages may be summarised or dropped, so an answer can lose track of what you said at the start.

The fix is to give Copilot the right context:

- open the related file, and close files that have nothing to do with the task
- select the code you mean before you ask
- reference a file directly in chat
- if a chat has drifted, start a new one

## Knowledge cut-off and new library versions

A model learns from data collected up to a certain date, its **training cut-off**. Anything released after that date is missing, and APIs that changed recently may appear in their old form, because the model saw far more of the old code.

A concrete example: version 2 of Pydantic, a Python data library, replaced the `dict()` method with `model_dump()` and deprecated the old name. A model that learned mostly from older code may still suggest `dict()`. You can steer it by stating the version and the method in a comment, right where Copilot reads it:

```python
# This project uses Pydantic v2.
# Use model_dump(), not the deprecated dict().
from pydantic import BaseModel

class Item(BaseModel):
    name: str
    price: float

def to_payload(item: Item) -> dict:
    return item.model_dump()
```

With the comment and the model definition next to the cursor, Copilot has the version, the method name and the shape of the data, so the suggested function uses `item.model_dump()`.

Other fixes for an outdated suggestion:

- paste a short extract from the library's release notes or docs into chat
- pick a different model from the model picker; models have different training cut-offs, and which models you can choose depends on your plan and your organization's policies (check the current Copilot documentation)

## Non-deterministic output

A language model writes by picking each next token from a set of likely options. Because of that, the same prompt can produce a different answer each time. Small changes matter too: a different open tab or one extra line above the cursor changes the prompt, and so changes the result.

Use this to your advantage:

- for a completion, look at the alternative suggestions (hover over the ghost text to see the toolbar; check your editor's docs for the keyboard shortcuts)
- in chat, ask again or rephrase
- never assume that a result you got once will repeat; keep tests for the code you accept

If every attempt looks different, the prompt is probably too vague. Add the goal, the inputs and the constraints.

## Language and framework coverage

Copilot tends to give stronger suggestions in languages and frameworks that appear often in public code, and weaker ones in rare languages or in internal frameworks the model has never seen. When coverage is thin, show Copilot an example of the pattern you want, in the file or in chat.

## Diagnosing a poor suggestion

Work through three questions in order:

1. **Is context missing?** If the code ignores a helper you wrote in another file, open that file or reference it, then try again.
2. **Is the API outdated?** If it uses a method your library no longer has, state the version, add the relevant docs, or try another model.
3. **Is it inconsistent?** If every attempt looks different, add the goal, inputs and constraints, and compare alternatives.

If it is still wrong after a couple of focused attempts, stop prompting and write the code yourself.

## When to write the code yourself

Writing it yourself is a real option, not a failure. It is often the right call for:

- security-critical code, where you need to understand every line
- logic you cannot verify with tests
- new designs that follow your organization's own rules, with no examples for the model to draw on
- small changes that are faster to type than to describe

Whatever you choose, you stay accountable for the code you commit.

## Try it

1. In any editor with Copilot enabled, create a scratch file called `scratch_dates.py`.
2. Type `# Return the number of days between two dates` and, on the next line, `def days_between(`. Wait for the suggestion, then hover over it and look at the alternatives.
3. Delete the suggestion and type the same lines again. Note whether the result changes.
4. Open Copilot Chat, ask for the same function, then start a new chat and ask again. Compare the two answers.
5. Add a constraint comment: `# Use datetime.date, return an int, raise ValueError if end is before start`. Ask again and compare how consistent the results are now.
6. Clean up: delete `scratch_dates.py` without committing it.

## Exam tips

- If a scenario shows deprecated or missing APIs for a new library version, think training cut-off, not a bug in your code or a policy setting.
- If Copilot ignores code in another file, the likely cause is context: that file was not open, selected or referenced.
- Different answers to the same prompt are expected behaviour. The fix is a more specific prompt and tests, not a support ticket.
- Expect suggestion quality to vary by language; well-represented languages usually get stronger suggestions.
- Responsible use: the developer stays accountable, and writing code yourself is a valid answer when output cannot be verified.

## Key terms

- **Context window**: the fixed amount of text a model can take in for one request.
- **Training cut-off**: the date after which the model has no training data.
- **Non-deterministic output**: the same input can produce different outputs on different runs.
- **Coverage**: how well a language or framework is represented in the model's training data.
- **Deprecated API**: a function or method that still exists but is marked for removal in favour of a newer one.
