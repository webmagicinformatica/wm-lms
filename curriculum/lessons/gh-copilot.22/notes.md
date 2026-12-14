# Prompting Copilot well: goal, context, constraints and examples

You type `write username validation` into Copilot Chat. The answer looks reasonable at first. Then you notice problems: it allows spaces, it imports a package you don't use, and it returns an error message instead of `True` or `False`. Copilot did what you asked. You just didn't ask for much.

## Why specific prompts matter

Copilot only knows what you tell it and the context it can see. When a prompt is vague, Copilot fills the gaps with likely guesses, and those guesses may not match your project. A specific prompt leaves less to guess. The answer moves closer to what you wanted. Your review also gets faster, because you know exactly what to check.

## The parts of a specific prompt

A specific prompt states four things.

| Part | What it says | Example |
|---|---|---|
| Goal | What to build or change, in one sentence | "Write a function that checks a username" |
| Inputs | What the code receives, with names and types | "takes `name` as a `str`" |
| Outputs | What it returns or produces | "returns a `bool`" |
| Constraints | The rules the code must follow | "standard library only", "3 to 20 characters" |

Constraints are the part people most often leave out. Typical constraints are the language version, the libraries you allow, how to handle errors, and your naming style.

## Zero-shot, one-shot and few-shot prompts

The words "shot" and "example" mean the same thing here.

- **Zero-shot**: instructions only, with no examples. This works well when the task is common and the rules are clear.
- **One-shot**: instructions plus a single example of the input and the output you expect.
- **Few-shot**: instructions plus several examples.

Examples help most when the format matters: test data, log parsing, or a naming pattern your team uses. Two or three good examples often say more than a paragraph of rules.

## Break a large task into steps

Specific prompts also need to be small. If you ask for a whole signup feature in one prompt, you get a lot of code that is hard to review. Break the work into steps instead:

1. The data model.
2. The validation.
3. The route that uses them.
4. The tests.

Review and run each step before you ask for the next one. A mistake is then caught while it is still small.

## Names, comments and docstrings are prompts

Prompts are not only for chat. For code completions, your function name, type hints, comments and docstrings are the prompt. A name like `is_valid_username` says far more than a name like `check`. A docstring is the text in triple quotes at the top of a Python function that describes what it does.

```python
import re
def is_valid_username(name: str) -> bool:
    """Return True if name is 3 to 20 characters long,
    starts with a lowercase letter, and contains only
    lowercase letters, digits and underscores."""

    return re.fullmatch(r"[a-z][a-z0-9_]{2,19}", name) is not None
```

The name and the type hints give the input and the output. The docstring gives the rules. With that much in place, a completion like the regular expression check on the last line is a likely suggestion. You still review it, and you test it with the examples you have.

## Iterate: follow-up or new chat

Your first answer is rarely the final one, so you iterate.

| | Follow-up | New chat |
|---|---|---|
| When | Same task, refining the answer | A different task |
| Context | Keeps the conversation so far as context | Starts with a clean history |
| Signal | "Now also reject reserved names such as admin" | Earlier wrong answers keep pulling the replies off course |

In VS Code, the new chat button or the `/clear` command gives you a clean start.

## Worked example: one weak prompt, three rewrites

**Weak prompt.** You might get any language, any rules and any return type.

```text
write username validation
```

**Rewrite 1: goal, input and output.** The shape of the answer is now fixed.

```text
Write a Python function is_valid_username(name: str) -> bool.
```

**Rewrite 2: add the constraints.**

```text
Write a Python function is_valid_username(name: str) -> bool.
Rules: 3 to 20 characters, starts with a lowercase letter,
only lowercase letters, digits and underscores.
Use the standard library only.
```

**Rewrite 3: add examples (few-shot).**

```text
Write a Python function is_valid_username(name: str) -> bool.
Rules: 3 to 20 characters, starts with a lowercase letter,
only lowercase letters, digits and underscores.
Use the standard library only.
Examples:
- "alice_01" -> True
- "1alice" -> False (starts with a digit)
- "al" -> False (too short)
```

Each version leaves less to guess, and each answer is easier to check.

## Try it

You need an editor with Copilot and Copilot Chat, such as VS Code or a Codespace.

1. Create a file named `scratch_prompts.py`.
2. Open Copilot Chat and send the weak prompt `write username validation`. Note the language, the rules and the return type you get.
3. Start a new chat and send Rewrite 1. Compare the answer with the first one.
4. Start a new chat and send Rewrite 2, then another with Rewrite 3. Note which rules each answer now follows.
5. In the same chat, send a follow-up: `Now also reject reserved names such as admin.` Check that the answer builds on the previous one.
6. In `scratch_prompts.py`, type the `import re` line, the function signature and the docstring from the example above. Wait for the grey suggestion (ghost text), read it, and press Tab only if it matches the rules.
7. Add these lines at the end of the file and run `python scratch_prompts.py`:

```python
print(is_valid_username("alice_01"))
print(is_valid_username("1alice"))
print(is_valid_username("al"))
```

If the function follows the rules, you see `True`, then `False`, then `False`.

8. Clean up: delete `scratch_prompts.py` and start a new chat so the old conversation is not used as context.

## Exam tips

- When a scenario says the output has the wrong format or style, look for the option that adds examples (one-shot or few-shot), not the one that repeats the prompt.
- Know the terms: zero-shot is instructions only, one-shot adds one example, few-shot adds several.
- A large, vague request is best handled by breaking it into smaller steps you review one at a time.
- For code completions, descriptive names, comments and docstrings act as the prompt.
- Refine the same task with a follow-up. Start a new chat when the task changes or old answers keep pulling replies off course.

## Key terms

- **Prompt**: the instructions and context you give Copilot.
- **Constraint**: a rule the answer must follow, such as allowed libraries or a length limit.
- **Zero-shot / one-shot / few-shot**: a prompt with no examples, one example, or several examples.
- **Docstring**: the descriptive text in triple quotes at the top of a Python function.
- **Follow-up**: a message in the same chat that refines the previous answer, using the conversation as context.
