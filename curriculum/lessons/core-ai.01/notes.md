# AI vs ML vs deep learning vs generative AI

Your phone unlocks when it sees your face. Your email hides spam. A code editor suggests the next few lines as you type. People call all of these "AI", but they are different kinds of systems. They are built differently and they fail in different ways.

Four labels cover almost every product you will meet: **artificial intelligence**, **machine learning**, **deep learning** and **generative AI**. Each one sits inside the one before it. When you know which label fits a tool, you know how it was built, what it is good at and how it can go wrong. That is the first step in using any AI tool responsibly.

## How the four labels fit together

Think of four boxes, one inside the next.

| Label | What it means | Typical example |
|---|---|---|
| Artificial intelligence (AI) | Any computer system that does a task we normally link with human thinking | A help bot that follows fixed if-then rules |
| Machine learning (ML) | A part of AI where the system learns patterns from data instead of following hand-written rules | A spam filter trained on emails people marked as spam or not spam |
| Deep learning | A part of ML that uses neural networks with many layers | Face unlock, speech recognition |
| Generative AI | Deep learning models that create new content: text, code, images or audio | A chat assistant or an AI coding assistant |

Every generative AI model is also a deep learning model, a machine learning model and an AI system. The reverse is not true.

## Artificial intelligence: the widest circle

AI is the broadest term. It covers any system that decides, recognises, plans or translates in a way we would normally link with human thinking.

That includes very simple systems. A help bot that walks you through a fixed decision tree is AI, even though it never learns anything. These **rule-based systems** are predictable and easy to explain. Their weakness is that a person has to write every rule, so they fail on cases nobody thought of.

## Machine learning: learning from data

Machine learning solves that problem in a different way. Instead of writing rules, you give the system many examples, and it learns the patterns from the data.

There are three common styles:

- **Supervised learning**: the examples come with the right answer (a label), such as "spam" or "not spam".
- **Unsupervised learning**: there are no labels; the model finds groups or patterns on its own.
- **Reinforcement learning**: the model learns by trial and error, guided by rewards.

A machine learning model is only as good as its data. Gaps or bias in the training data show up in its output.

## Deep learning: many-layer neural networks

Deep learning is a part of machine learning. It uses **neural networks**: layers of simple mathematical units, stacked many layers deep. Deep networks are good at messy, raw input such as images, speech and free text, which is why face unlock and speech recognition usually rely on them.

## Generative AI and large language models

Generative AI is built on deep learning. Its models **create new content** instead of only labelling what they are given.

A **large language model (LLM)** is a generative model trained on very large amounts of text, and often source code as well. Chat assistants and AI coding assistants are built on LLMs. When a coding assistant suggests a function, it is generating new text, not looking up a stored answer.

## Predictive vs generative

A quick test is to look at the output.

| Predictive machine learning | Generative AI |
|---|---|
| Returns a label, a score or a number | Returns new content |
| Example: fraud or not fraud | Example: a draft function |
| Can be checked against known answers | No single correct output; needs human review |

## Worked example: placing four products

Always choose the **most specific label that is true**, because it tells you the most.

1. **A website help bot with a fixed menu of rules**: AI. It does not learn from data.
2. **A fraud checker trained on past transactions that outputs fraud or not fraud**: machine learning. It may be a simple model with no deep network at all.
3. **Face unlock on a phone**: deep learning. It works from raw camera images.
4. **A coding assistant that writes new lines from your comment**: generative AI, built on an LLM.

## Why the category matters

The label tells you how a tool can fail:

- **Rule-based systems** miss cases nobody wrote a rule for.
- **Machine learning models** can repeat the gaps and bias in their training data.
- **Generative models** can produce fluent, confident output that is simply wrong. You check generated code the same way you would check a colleague's work.

## Try it

You need only a notebook or a text file.

1. List three tools you used this week that are described as "AI".
2. For each one, ask: does it follow fixed rules, or did it learn from data?
3. Ask: does it work on raw input such as images, sound or free text?
4. Ask: does it return a label or score, or new content?
5. Write down the most specific label for each tool and one way it could go wrong.

## Exam tips

- Questions on responsible use often assume you know that an AI coding assistant is **generative AI built on an LLM**. Its output is generated, not retrieved, so it can be wrong.
- When asked for the best category, pick the **most specific** one that is true. A fraud scorer is machine learning, not generative AI.
- Separate **predictive** output (a label or score) from **generative** output (new content). The second always needs human review.
- Remember that **bias in training data** can show up in a model's output. This is a common responsible-AI theme.

## Key terms

- **Artificial intelligence (AI)**: any system that does a task we normally link with human thinking.
- **Rule-based system**: AI that follows if-then rules written by people.
- **Machine learning (ML)**: AI that learns patterns from data.
- **Training data**: the examples a model learns from.
- **Neural network**: layers of simple mathematical units that learn from data.
- **Deep learning**: machine learning with many-layer neural networks.
- **Generative AI**: models that create new text, code, images or audio.
- **Large language model (LLM)**: a generative model trained on large amounts of text and code.
- **Predictive model**: a model that returns a label, score or number.
