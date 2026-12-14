# Tokens and context windows

You give an AI assistant a clear rule at the start of a chat: use snake case for every name. It follows the rule for a while. Twenty messages later, it starts writing camel case as if you never asked. Nothing is broken. Two ideas explain what happened: **tokens** and the **context window**. Once you understand them, you can estimate how much text fits, and you can keep the important things in view.

## What a token is

Language models do not read whole words or single letters. They read **tokens**, which are small pieces of text. A token can be:

- a whole common word
- part of a longer or unusual word
- a punctuation mark or a symbol

A component called a **tokenizer** splits text into tokens. Each model family has its own tokenizer, so the same sentence can produce a different number of tokens in different models.

The model reads your input as tokens and writes its answer one token at a time. Many AI services also measure usage limits and pricing in tokens. For current figures, check the current pricing page of the service you use.

## Estimating tokens

For English text, these rules of thumb are close enough for planning:

| Measure | Rough equivalent |
|---|---|
| 1 token | about 4 characters |
| 1 token | about three quarters of an English word |
| 100 tokens | about 75 words |
| 1,500 words | about 2,000 tokens |

The estimate is less reliable for some kinds of text. Code, numbers, unusual words and many non-English languages usually take **more** tokens per word. Treat the rule as an estimate, not a count. For an exact count, use the tokenizer tool or token counter that your AI provider documents.

## The context window

The **context window** is the maximum number of tokens a model can work with in a single request. Think of it as the model's desk: only what is on the desk gets read.

Everything in one request has to fit in that window:

- instructions the application adds for the model
- the conversation so far
- any files, code or documents you attach, or that the tool gathers for you
- your new question
- the answer the model writes

The last point is easy to miss. The answer uses tokens from the same window, so a very full window leaves less room for a long reply.

Window sizes differ between models and change over time. Check the documentation for the model you use rather than relying on a fixed number.

## Why a chat "forgets"

The model does not remember anything between messages. Here is what happens each time you press send:

1. The chat application builds a new request.
2. It includes your new message and sends the earlier conversation again.
3. The model reads the whole request fresh, writes an answer and keeps nothing afterwards.

Chatting does not change the model itself. As the conversation grows, it eventually stops fitting in the window. The application then has to **drop the oldest messages** or **replace them with a shorter summary**. Either way, the rule you gave at the start may no longer reach the model. That is what "forgetting" means here.

There is a second effect. Even when everything still fits, a long and crowded context can make it harder for the model to focus on the one detail that matters.

## Worked example

Say you paste a design document of 1,500 words into a chat. Using the rules of thumb:

- by words: 1,500 divided by 0.75 is about 2,000 tokens
- by characters: if the document has about 8,000 characters, 8,000 divided by 4 is about 2,000 tokens

That is the document alone. The chat history, the application's instructions, your question and the answer all come on top. You can make the same estimate with a few lines of Python:

```python
text = open("notes.txt").read()

words = len(text.split())
chars = len(text)

print("by words:", round(words / 0.75))
print("by chars:", round(chars / 4))
```

The script reads a file, counts words by splitting on spaces, counts characters with `len`, and prints two estimates. The two numbers are usually close for plain English and further apart for code.

## Working well within the window

More context is not always better. Compare the two approaches:

| Paste everything | Pick what is relevant |
|---|---|
| Buries the key facts | Keeps key facts in view |
| Uses more tokens | Leaves room for the answer |
| One endless chat | A new chat per task |

In practice:

- Give the files or passages that relate to the question, not the whole project.
- Restate any rule that must hold for the whole conversation, or put it in the tool's custom instructions feature if it has one.
- When you switch tasks, start a new chat and carry over a short summary.
- Ask for a concise answer when the window is already full.

## Try it

1. Create a file called `notes.txt` and paste in a few paragraphs of any English text you are allowed to share.
2. In the same folder, save the script above as `estimate_tokens.py`.
3. Run it:

   ```bash
   python3 estimate_tokens.py
   ```

   You should see two lines, `by words:` and `by chars:`, each followed by a number. For plain English the two numbers should be close.
4. Paste a block of code into `notes.txt` instead and run the script again. Notice that the two estimates move further apart.
5. If your AI provider documents a tokenizer tool or token counter, paste the same text there and compare its exact count with your estimates.
6. Clean up: delete both files.

   ```bash
   rm notes.txt estimate_tokens.py
   ```

## Exam tips

- When a scenario says an assistant "forgot" an earlier instruction or ignored a file, think of the context window first, not of training.
- The model does not learn from your chat. Each request is built fresh from what the tool sends, including the earlier conversation.
- Focused, relevant context beats more context. Closing unrelated files, selecting the code you mean or starting a new chat are typical right answers.
- Expect concepts, not numbers. Window sizes vary by model and change, so exam questions test the idea rather than a size.

## Key terms

- **Token**: a small piece of text, such as a word, part of a word or a symbol, that a model reads and writes.
- **Tokenizer**: the component that splits text into tokens; each model family has its own.
- **Context window**: the maximum number of tokens a model can work with in one request, including its answer.
- **Conversation history**: the earlier messages the chat application sends again with each new request.
- **Trimming or summarising**: what an application does with old messages when the conversation no longer fits in the window.
