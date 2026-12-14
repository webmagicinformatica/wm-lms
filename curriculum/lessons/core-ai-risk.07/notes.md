# Checking AI's work before you use it

You ask an AI assistant for help and get a tidy answer back. It might be a function, a summary of a long document, or a figure with a source attached. It reads well, and it sounds confident. The question is whether you can use it as it is.

This lesson gives you two things. The first is a short checklist that you can repeat on any AI output, code or text. The second is a way to decide how much checking a task needs.

## Why fluent is not the same as correct

A language model writes by predicting likely text, one piece at a time. It does not look facts up and confirm them before it answers. That has two consequences:

- **Confidence is not evidence.** A wrong answer comes out in the same fluent, confident tone as a right one. The style of an answer tells you nothing about whether it is true.
- **The typical errors are invented details.** These are often called hallucinations. Examples are a statistic with no source, a link that goes nowhere, or a function or package name that does not exist.

Invented package names are also a security risk. An attacker can publish a real package under a name that AI tools tend to invent. Anyone who installs that package without checking it then runs the attacker's code.

Whatever tool you use, the person who uses the output is accountable for it. The AI is not.

## The five checks

Run these checks in order every time. They take seconds for a small answer and a few minutes for a large one.

| Check | Question to ask | What to do |
|---|---|---|
| Purpose | Does it answer what I actually asked, for my situation? | Read your request again next to the answer. Reject an answer to a nearby question. |
| Facts | Can I confirm each claim? | Pick out every name, number, date, link and citation. Confirm each one in a primary source, such as the official documentation. |
| Works | Does it run and give the right result? | For code, run it, add tests and run your linter (a tool that flags likely mistakes and style problems). For a calculation, do it again yourself or with a tool you trust. |
| Safe | Is it secure, private, fair and free to use? | Look for hard-coded secrets, private data, unfair assumptions about people, and text or code that may carry someone else's licence. |
| Explain | Could I defend every line to a colleague? | If not, you do not understand it well enough to use it yet. |

## Checking a single fact

People skip the facts check more often than the others. For each claim, follow these steps:

1. Find the primary source. This is the official documentation, the original data, or the law or standard itself.
2. If the source says the same thing, keep the claim.
3. If the source says something different, or you cannot find a source at all, fix the claim or remove it.

Do not ask the same AI whether it is sure. It may simply agree with itself. It may also apologise and invent a new answer. Neither is an independent check, so check outside the tool. A link in the answer is not proof either. Open the link and confirm that it says what the answer claims.

## Worked example: a leap year function

You ask for a Python function that says whether a year is a leap year. You get this one line:

```python
def is_leap_year(year):
    return year % 4 == 0
```

It looks reasonable. Now add three quick tests with answers you already know. 2024 is a leap year, 2000 is a leap year, and 1900 is not.

```python
assert is_leap_year(2024)
assert is_leap_year(2000)
assert not is_leap_year(1900)  # fails
```

When you run it, the last test raises an `AssertionError`. The leap year rule has an exception: century years are leap years only if they divide evenly by 400. The suggestion missed that exception. The fixed version adds it:

```python
def is_leap_year(year):
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)
```

With this version, all three tests pass. A few quick tests caught a bug that reading alone would likely have missed.

## Match the effort to the stakes

You do not need the same effort for everything. The stakes are how much harm a mistake could cause.

| | Low stakes | High stakes |
|---|---|---|
| Examples | A brainstorm, notes to yourself | Production code, text a customer reads, anything legal, medical or financial |
| Checking | A quick read | Verify every fact and run tests |
| Who checks | You decide alone | You, a second reviewer, and automated checks such as tests and security scanning |

For high-stakes work, a second person and automated checks catch what one tired reader misses.

## Try it

You need Python 3 on your computer, or any online Python environment, and any AI assistant.

1. Ask your AI assistant: "Write a Python function `is_leap_year(year)` that returns True for leap years."
2. Create a file called `leap_check.py`. Paste the assistant's function at the top, then add these tests under it. The function shown here is the correct version, so you can compare it with what you received.

```python
# leap_check.py
# Replace this function with the one your AI assistant gave you.
def is_leap_year(year):
    return year % 4 == 0 and (year % 100 != 0 or year % 400 == 0)

assert is_leap_year(2024)
assert is_leap_year(2000)
assert not is_leap_year(1900)
assert not is_leap_year(2023)
print("All checks passed")
```

3. Run the file:

```bash
python3 leap_check.py
```

If the function is correct, you see `All checks passed`. If it is not, Python stops with an `AssertionError` that points to the line of the failing test.

4. Now go through the other four checks for the same answer: purpose, facts, safe and explain. Write one sentence for each.
5. Pick one factual claim from any AI answer you received recently. Confirm it in a primary source, then keep it, fix it or remove it.
6. Clean up: delete `leap_check.py`.

## Exam tips

- Responsible-use questions often turn on accountability. The developer who accepts AI output owns it, not the tool and not its vendor.
- Prefer answers that verify independently: tests, primary documentation, human review and security scanning. Wrong options often rely on the AI's confident tone, on asking the same AI to confirm, or on trusting a link without opening it.
- In "what should you do before you merge or ship" scenarios, treat generated code like any other code. Review it, test it and scan it.
- Watch for the stakes in a scenario. Production code and customer-facing, legal, medical or financial content call for the full checks and a second reviewer.

## Key terms

- **Hallucination**: an invented detail in AI output, such as a fake statistic, link, function or package name.
- **Primary source**: the original authority for a fact, such as official documentation, the original data or the standard itself.
- **Independent check**: verification from outside the tool that produced the answer.
- **Linter**: a tool that flags likely mistakes and style problems in code.
- **Stakes**: how much harm a mistake could cause. The stakes decide how deeply you check.
- **Accountability**: responsibility for the result. It stays with the person who uses the output.
