# Hallucinations and how to catch them

You ask an AI assistant for a quick fix. It gives you tidy code, a confident explanation and a link to the documentation. The code calls an option that does not exist, and the link leads nowhere. Nothing in the tone of the answer warned you.

This is called a **hallucination**. Every tool built on a large language model can produce one, so the useful skill is not avoiding AI. It is knowing the signs and having a short routine that catches errors before they reach your work.

## What a hallucination is

A hallucination is output from an AI model that is fluent and confident, but wrong or made up. It can take several forms:

- **Wrong facts**: an incorrect date, number or detail, or a quote nobody ever said.
- **Invented sources**: a paper, book or web link that looks real but does not exist.
- **Made-up code**: a function, a parameter or a whole package that the model produced because the name seemed likely.

The last kind matters most for developers. A made-up method name often looks very close to a real one, so it is easy to miss when you read quickly.

## Why it happens

- **The model predicts likely text.** A language model writes by predicting the next likely piece of text. Likely is not the same as true, and there is no built-in step that checks facts.
- **Gaps in training data.** When the model saw little about a topic, it fills the gap with something that fits the pattern.
- **A knowledge cut-off.** The model's knowledge stops at a point in time, so newer library versions and changed APIs may be missing.
- **Missing or vague context.** If your question is vague, or the model cannot see your code, it guesses at the missing pieces.

The tone never changes. A wrong answer sounds exactly as sure as a right one, so you cannot judge an answer by how it reads.

## Warning signs

Some answers deserve a closer look:

- Very specific details you did not provide: exact numbers, version names, quotes.
- Names you do not recognise, such as a method or package you have never seen in that library.
- Links and references you have not opened yet. A real-looking address is not proof that the page exists.
- An answer that solves a hard problem a little too neatly, with no caveats.

## A worked example

You ask how to load JSON text with relaxed checks in Python. The assistant suggests this:

```python
import json

data = json.loads('{"id": 1}', strict_mode=False)
```

It looks right. When you run it, Python stops with a `TypeError` that says the keyword argument is unexpected, because `strict_mode` does not exist.

The official Python documentation for the `json` module shows that the real option is called `strict`. When it is false, control characters are allowed inside strings:

```python
import json

data = json.loads('{"id": 1}', strict=False)
print(data)
```

This prints `{'id': 1}`. The model produced a near-miss: close to the truth, and still wrong. Notice that the error appeared quickly because you ran the code. A wrong fact in plain text gives you no such signal, so it needs a source check instead.

## A routine to catch hallucinations

Use the same four steps every time:

1. **Check it** against an official source: the product documentation or the library reference.
2. **Run it.** Code that calls something invented usually fails fast with a readable error.
3. **Test and review it** the way you would review a colleague's change. Code can run and still be wrong.
4. **Use it** only after that.

You cannot switch hallucinations off, but you can make them rarer. Think of it as two sets of habits:

| Reduce the risk | Catch what remains |
|---|---|
| Give the model the relevant code or documentation | Check the official docs |
| Keep each task small and specific | Run the code and the tests |
| Tell it that it may say it does not know | Open every link and source |
| Ask what it based the answer on | Check packages in the official registry |

The habits on the left lower the risk. They do not remove it, so the checks on the right still apply to every answer.

## Made-up packages

When an assistant suggests installing a package, confirm the package exists in the official registry (for example PyPI for Python or the npm registry for JavaScript) and comes from a maintainer you trust. Look at its project page and history. This matters because attackers can publish packages under names that assistants tend to invent. Installing a made-up name without checking can pull someone else's code into your project.

## Try it

1. Open any AI chat assistant you have access to.
2. Ask: "In Python, how do I load JSON text that has a newline character inside a string value?" Note every function and option name in the answer.
3. Open the Python documentation page for the `json` module and compare each option name with the signature of `json.loads`.
4. Create a file called `check.py` with this content:

   ```python
   import json

   text = '{"note": "line one\nline two"}'
   data = json.loads(text, strict=False)
   print(data["note"])
   ```

5. Run `python check.py`. You should see `line one` and `line two` printed on two lines. Without `strict=False`, Python raises a `JSONDecodeError` about an invalid control character.
6. Change `strict=False` to `strict_mode=False` and run it again. You should see a `TypeError` about an unexpected keyword argument. This is what a hallucinated option looks like.
7. Ask the assistant: "How do I use json.loads_safe in Python?" No such function exists. See whether it says so or invents usage.
8. Clean up: delete `check.py`.

## Exam tips

- For GH-300 (Use GitHub Copilot responsibly), recognise a hallucination as output that is plausible and confident but incorrect or invented, such as a non-existent function, parameter or package.
- When a scenario describes a suggestion you cannot confirm, the right answer is usually to verify it: check the documentation, run it, test it and review it. Asking the tool again is not verification.
- Giving relevant context and narrow prompts reduces hallucinations but never eliminates them.
- The developer stays accountable for any code they accept, whoever or whatever wrote it.
- Treat suggested packages and links as unverified until you have checked them yourself.

## Key terms

- **Hallucination**: fluent, confident AI output that is wrong or made up.
- **Knowledge cut-off**: the point in time after which the model has no training data.
- **Context**: the information a model can see when it answers, such as your prompt, code and documents.
- **Grounding**: giving the model trusted material to base its answer on, instead of relying on what it learned in training.
- **Verification**: checking an answer against an independent source, by running it, or with tests.
