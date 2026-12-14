# How an LLM writes answers: next-token prediction

You ask an AI assistant a question, and it replies in clear, confident sentences. Often the answer is right. Sometimes it suggests a function that sounds perfect but does not exist. Both results come from the same process. Once you see how a large language model writes, you can tell when to trust it and when to check.

## What it is and why it matters

A **large language model (LLM)** is a model trained on a very large amount of text and code. It has one core skill: given some text, it predicts what comes next. Chat assistants, code completion tools and agents all build on this skill.

This matters because the model's goal is to produce text that is *likely*, not text that is *checked*. Likely text is usually fluent and often correct. But nothing in the core process guarantees that it is correct. This explains why an assistant can be confidently wrong, and why you stay responsible for reviewing what it gives you.

## How it works

### Tokens

Models do not read whole words or single characters. They read **tokens**, which are small pieces of text. A token is often a short word, part of a longer word, or a symbol such as `(` or `=`. The set of all tokens a model knows is its **vocabulary**.

### The prediction loop

When you send a prompt, this is what happens:

1. Your prompt goes into the model, together with any extra context the tool adds (for example nearby code or earlier messages).
2. The model scores every token in its vocabulary and turns the scores into **probabilities**. Likely tokens get high values. Unlikely tokens get low values.
3. One token is chosen from those probabilities. This step is called **sampling**.
4. The chosen token is appended to the text. The longer text goes back into the model to predict the next token.
5. The loop repeats until the model produces a special **stop token** or reaches a length limit.

A long answer, such as a paragraph or a whole function, is simply many of these small predictions in a row. Producing output this way is called **inference**. The model's learned parameters do not change while it answers.

### Where its knowledge comes from

During **training**, the model read a very large amount of text and code. It adjusted itself again and again to predict the next token better. Many models are then tuned further so they follow instructions and behave like helpful assistants. Two things follow from this:

- The model only knows patterns that were in its training data, up to a **training cut-off** date, plus whatever is in the prompt.
- When it answers, it does not look up facts in a database. It produces text that fits the patterns it learned. Some tools add search or file retrieval to put sources into the prompt, but the writing step is still next-token prediction.

## Why the same prompt can give different answers

If the model always picked the single most likely token, its output would be very repetitive. So most tools **sample**, which adds controlled randomness. A setting called **temperature** controls how much.

| Temperature | Behaviour | Typical use |
|---|---|---|
| Low | Stays close to the most likely tokens; more predictable | Code, factual answers |
| Higher | Picks less likely tokens more often; more varied | Brainstorming, creative text |

Every token depends on the tokens before it. So one different choice early on can lead to a completely different answer. That is why asking the same question twice may not give the same result. This is expected behaviour, not a fault. Many assistants do not let you change the temperature directly; check your tool's documentation.

## Fluent is not the same as correct

| Fluent | Correct |
|---|---|
| About how the text reads | About whether the content is true |
| Comes from learned grammar, style and the shape of code | Comes from checking against a source |
| Built into how the model works | Your job to verify |

Likely patterns often match the truth, which is why these tools are useful. But when the truth is rare, recent or missing from the training data, a plausible-sounding answer can win. The topic of hallucinations goes deeper into how to spot this.

## Worked example: a code completion

You type a function signature and a docstring in an editor that has a code assistant:

```python
def is_even(n: int) -> bool:
    """Return True if n is even."""

    return n % 2 == 0
```

The first two lines are your prompt. The model reads them as context. Code like this is very common in training data, so the most likely next tokens are `return`, `n`, the `%` sign, `2`, `==` and `0`. The completion is correct, but it was not calculated or looked up. It was predicted, because that sequence is what usually follows this kind of docstring.

Now ask the same assistant about a library function. A name that *sounds* right for that library is also a likely sequence of tokens, even if no such function was ever written. The model has no built-in step that checks whether the name exists. That check is yours: run the code, read the documentation, write a test.

## Try it

You need any AI chat assistant you already have access to; a free tier is enough. You also need Python 3 for one step.

1. Open your assistant and start a new chat. Ask: `Write a one-line Python function that checks whether a number is even.` Note the answer.
2. Start a second new chat and ask exactly the same question. Compare the two answers. Differences in wording or naming come from sampling.
3. In either chat, ask: `What does the Python list method shuffle() do?` Notice whether the assistant corrects the question or describes a method.
4. Check the facts yourself. In a terminal, run:

   ```bash
   python3 -c "print(hasattr(list, 'shuffle'))"
   ```

   On Windows, use `python` if `python3` is not found. It prints `False`: Python lists have no `shuffle` method. To shuffle a list you use the `shuffle` function from the standard `random` module, as the official Python documentation describes.
5. Clean up: delete the two chats from your assistant's history if it keeps them and you do not want them saved.

## Exam tips

- When a scenario describes a confident but wrong answer, the reason is that the model predicts likely text. It does not retrieve verified facts.
- If the same prompt gives different output, the expected explanation is sampling (non-deterministic output), not a broken tool.
- A model knows nothing after its training cut-off unless that information is put into the prompt as context.
- Answering is inference: your prompt does not retrain the model while it answers.
- Fluent output still needs review. The person who accepts AI-generated code is accountable for it.

## Key terms

- **Large language model (LLM)**: a model trained on large amounts of text and code to predict the next token.
- **Token**: a small piece of text the model reads and writes, such as a short word, part of a word or a symbol.
- **Vocabulary**: the full set of tokens a model can produce.
- **Next-token prediction**: scoring every possible next token and choosing one, over and over.
- **Sampling**: choosing a token from the probabilities, with some controlled randomness.
- **Temperature**: a setting that controls how random sampling is.
- **Stop token**: a special token that ends the answer.
- **Training cut-off**: the point after which the model has seen no training data.
- **Inference**: using a trained model to produce output; the model does not learn while doing it.
