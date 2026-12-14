# Modernising and translating code with Copilot

You inherit a service that was written years ago. The people who wrote it have moved on, and now it has to move to a newer framework version, or even to a different language. GitHub Copilot can do much of the typing for this work. The hard part is proving that the new code still behaves exactly like the old code. This lesson gives you a safe, repeatable way to plan that work.

## What modernising means

**Modernising** code means changing how it is written while keeping what it does. Two common forms are:

- **Translating** code from one language to another, for example from JavaScript to Python.
- **Upgrading** a framework or a dependency (a library your code uses) to a newer version.

In both cases, a mistake that changes behaviour is called a **regression**. Copilot writes suggestions quickly, but it does not guarantee that a translation or an upgrade is equivalent to the original. You stay responsible for the result.

## The safe loop

Plan the work as a loop that you repeat for each small piece:

1. **Explain**: have Copilot explain the legacy code, and check the explanation against the code.
2. **Pin**: record current behaviour as tests, with expected values taken from the old code's real output.
3. **Change**: make one small change, such as translating one function or moving one module to the new version.
4. **Verify**: run the same tests against the new code and review the diff.
5. **Commit**: when everything passes, commit, then start again with the next piece.

## Explain the legacy code first

Before you change anything, make sure you understand it. Select a function and use `/explain` in Copilot Chat, or ask chat about a file you add as a reference. Ask follow-up questions about edge cases: what happens with empty input, negative numbers or halves when rounding. Read the explanation next to the code, because an explanation can be wrong too.

## Pin behaviour with tests first

Next, capture what the code does today. Tests that record current behaviour, including odd behaviour, are often called **characterization tests**. They describe what the code does, not what you wish it did.

You can ask Copilot to generate the test structure with `/tests`. Then fill in the expected values from the old code's real output, not from Copilot's guess. The same tests then run against the new code. When they all pass, you have evidence that behaviour did not change.

## Translating between languages

- Ask for **idiomatic** code in the target language (code written the way that language is normally written), not a line-by-line copy of the old style.
- Look closely where languages differ: rounding, dates and time zones, empty or null values, and integer division.
- Translate one function or one module at a time, so a failing test points straight at the code that just changed.
- Keep running the same tests against both versions until they agree.

## Upgrading a framework or dependency

Copilot's model was trained on data up to a **knowledge cut-off** date, so it may not know about changes in the newest version of a library. Give it the facts it needs:

- Add the official **migration guide** or changelog to the context. Paste the relevant section into chat, or save it in a file and reference it with `#file`.
- Move one version step at a time where the guide recommends it, and fix warnings about deprecated features before you go further.
- Agent mode can edit files, run your test command and iterate on failures. You approve each terminal command, and you review the diff before you keep the changes.

Feature details change often, so check the current GitHub Copilot documentation for what each mode supports in your editor.

## Big-bang rewrite vs small steps

| Big-bang rewrite | Small, testable steps |
|---|---|
| One huge prompt converts everything | One function or module per prompt |
| A diff too large to review properly | Small diffs you can read |
| Bugs found late, cause unclear | A failing test points to the cause |
| Hard to undo | Each step is one commit you can revert |

## Worked example: a discount function from JavaScript to Python

A small JavaScript function applies a ten percent member discount and rounds with `Math.round`:

```javascript
function finalPrice(amount, member) {
  if (member) {
    return Math.round(amount * 0.9);
  }
  return amount;
}
```

Before translating, you write a pytest file with expected values taken from running the old code:

```python
import pytest
from pricing import final_price

@pytest.mark.parametrize("amount, member, expected", [
    (100, False, 100),
    (100, True, 90),
    (5, True, 5),
])
def test_matches_old_code(amount, member, expected):
    assert final_price(amount, member) == expected
```

The case with an amount of 5 matters. Ninety percent of 5 is 4.5, and `Math.round` turns that into 5. A quick translation using Python's built-in `round` gives 4, because Python rounds halves to the nearest even number. You can see the difference yourself:

```bash
node -e "console.log(Math.round(5 * 0.9))"
python3 -c "print(round(5 * 0.9))"
```

The first prints `5` and the second prints `4`. The test catches this before any customer does. A translation that keeps the old behaviour for the amounts this function handles:

```python
import math

def final_price(amount, member):
    if member:
        return math.floor(amount * 0.9 + 0.5)
    return amount
```

## Try it

1. Create a folder named `modernise-demo` and open it in VS Code or a Codespace with Copilot signed in.
2. Create `legacy.js` with the JavaScript function above. Select it, open Copilot Chat and run `/explain`. Ask: "What does this return when the discounted amount ends in .5?"
3. Create `test_pricing.py` with the test above. Add one or two more cases, checking each expected value with `node -e`.
4. Ask Copilot Chat to translate `legacy.js` into idiomatic Python in a new file, `pricing.py`.
5. Install pytest and run the tests:

```bash
python3 -m pip install pytest
python3 -m pytest -q
```

   If the translation used `round`, you see one failed test; otherwise all tests pass.
6. If a test fails, show Copilot the failing test and ask for a fix that matches `Math.round`. Run the tests again until they all pass.
7. Clean up: delete the `modernise-demo` folder, and stop the Codespace if you used one.

## Exam tips

- In a modernisation scenario, the first step is to understand the code (for example with `/explain`) and pin its behaviour with tests, not to start rewriting.
- Tests written before the change, with values from the old code, are how you show behaviour stayed the same.
- When a scenario involves a new library or framework version, remember the knowledge cut-off: supply the migration guide or changelog as context.
- Prefer small, testable steps over one large prompt; each step should be reviewable and easy to undo.
- Copilot does not guarantee equivalence; the developer reviews and verifies every change.

## Key terms

- **Legacy code**: existing code that is still in use but hard to change, often with few tests.
- **Modernising**: changing how code is written while keeping what it does.
- **Characterization test**: a test that records what code does today, including odd behaviour.
- **Regression**: a change that breaks behaviour that used to work.
- **Migration guide**: official documentation that explains how to move from one version to the next.
- **Knowledge cut-off**: the date after which a model's training data has no information.
