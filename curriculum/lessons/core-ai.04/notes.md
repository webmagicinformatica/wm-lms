# Training vs inference

You explain your team's naming rule to an AI chat assistant, and it follows the rule perfectly. The next morning you open a new chat, and the rule is gone. So did the model learn anything from you? To answer that, you need to separate two phases in a model's life: **training** and **inference**.

This distinction answers one of the most common questions about AI tools: "Does the model learn from my chats?" It also explains why a model can seem to remember, why it can be out of date, and why data privacy is a policy question, not just a technical one.

## Two phases in a model's life

- **Training** is the phase where a model learns. It sees a very large amount of example text and code and slowly adjusts itself to predict what comes next.
- **Weights** are what training produces: a very large set of numbers inside the model that store what it learned. When training ends, the weights are saved and fixed.
- **Inference** is the phase where you use the finished model. You send a prompt, and the model uses its fixed weights to produce an answer.

The key point: inference reads the weights, but it does not change them. Answering your question does not teach the model anything.

## How training works

Training is slow and expensive. It needs large amounts of data, a lot of computing power and a long time, so a provider does it once per model version. The result is a saved set of weights. That model version does not change until the provider trains or adjusts a new one and releases it.

Because a model only knows what was in its training data, it has a **knowledge cut-off**. It does not know about events, libraries or versions that appeared after its training data was collected, unless you put those facts into the prompt.

## How inference works

Inference happens every time anyone sends a request. Your prompt goes in, the same fixed weights process it, and an answer comes out. Afterwards the weights are exactly as they were before. Many people can use the same model at the same time, and none of them change it.

## Why a chat seems to remember

If the model doesn't learn during a chat, why did it follow your rule? Because the chat app keeps the history of the conversation. Each time you send a message, the app sends the whole conversation so far, inside the model's **context window**, along with your new question. The model reads your rule again on every turn.

```text
Turn 1 sent to the model:  [your rule] + [question 1]
Turn 2 sent to the model:  [your rule] + [question 1] + [answer 1] + [question 2]
New chat sent to the model: [question 1]   (the rule is not there)
```

It looks like memory, but it is context. When you start a new chat, the history is empty. The rule was never in the weights, so the model has nothing to recall. If you want a rule applied every time, you put it into the prompt every time, for example with saved instructions that the tool adds to each request for you. Some tools also have "memory" features that store notes and add them to future prompts; that is still context, not training.

## Can your data still end up in training?

Inference doesn't train the model, but that doesn't mean your data can never be used for training later. That is a separate decision made by the provider.

- **Data policy:** a provider may store prompts and use them to train future model versions. Whether it does is set by its data policy, not by how inference works.
- **Plan and terms:** policies often differ between individual and business plans. Business and enterprise terms commonly say customer data is not used for training, but always read the current terms.
- **Settings:** many tools let you allow or stop the use of your data for product improvement. Check this before you share sensitive work.
- **Fine-tuning:** extra training on a smaller, focused dataset. It produces a new model version. It is a deliberate step, not something a chat does by accident.

Also keep **retention** and **training** apart. A provider may keep your prompts for a period (for example, to operate the service) without using them for training. Retention periods vary by product and plan, so check the provider's documentation.

| | Training | Inference |
|---|---|---|
| What it does | Learns from data | Uses what was learned |
| Effect on weights | Changes them | Leaves them unchanged |
| How often | Once per model version | On every request |
| Who runs it | The provider | Whoever sends a prompt |

## Worked example

Asha pastes a buggy function into an AI chat and asks for a fix. Here is what happens:

1. The app builds a prompt from her message and the chat history and sends it to the model.
2. The model runs inference: its fixed weights process the prompt and produce a fixed version of the function.
3. The weights are unchanged. A colleague who asks about the same function in another chat gets no benefit from Asha's conversation.
4. Whether Asha's prompt is stored, and whether it could ever be used to train a future model, depends on the provider's policy, her plan and her settings.

## Try it

1. Open any AI chat tool you already have access to.
2. Type: "In my project, every function name starts with `wm_`. Write a Python function that adds two numbers." Note that the function name follows the rule.
3. In the same chat, ask for a function that multiplies two numbers. The rule is still followed, because the history is sent again.
4. Start a new chat and ask only for the multiply function. The rule is gone, because the new context is empty.
5. Open the tool's settings or privacy page. Find what it says about storing prompts, how long they are kept and whether they are used for training.
6. Clean up: delete the two test conversations if the tool lets you.

## Exam tips

- Using a model is inference, and inference does not change the weights. If a question asks whether a prompt "teaches" the model in the moment, the answer is no.
- Whether prompts or code are used to train future models is a provider policy question. For GitHub Copilot, GitHub states that Business and Enterprise customer code is not used to train its models; confirm current details in the GitHub Copilot Trust Center.
- Keep retention and training apart. Data can be kept for a period without being used for training, and retention can differ by surface and plan, so check the current documentation.
- For individual Copilot users, look for the product-improvement data option in your personal Copilot settings on github.com.
- A chat that "remembers" is using context sent with each request, not updated weights. Outdated suggestions point to the knowledge cut-off; the fix is to give newer context.

## Key terms

- **Training:** the phase where a model learns from data and its weights are set.
- **Weights:** the stored numbers that hold what a model learned.
- **Inference:** using a trained model to produce an answer; the weights are not changed.
- **Context window:** the text the model can read in one request, including chat history.
- **Knowledge cut-off:** the point after which the training data has no information.
- **Fine-tuning:** extra training on a focused dataset that produces a new model version.
- **Retention:** how long a provider keeps your prompts and responses.
