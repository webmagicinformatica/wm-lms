# Models, premium requests and multipliers

You ask Copilot Chat a hard question about a slow database query. Under the chat box you notice a menu that lists several models. Which one should you pick, and does the choice cost anything? Two ideas answer that question: **premium requests** and **model multipliers**.

## What it is and why it matters

Copilot does not run on a single model. It can send your request to several large language models (LLMs) from different providers. Some models are fast and light. Others reason more deeply but cost more to run.

GitHub balances this with a simple accounting system:

- each paid plan includes a **monthly allowance** of premium requests;
- each model has a **multiplier** that decides how much of that allowance one prompt uses.

When you understand this, you can pick the right model for each task, and you can predict when your allowance will run out.

## The default model and the model picker

- **Copilot Chat** has a model picker near the chat input. If you never change it, Copilot uses a default model.
- **The coding agent**: where your plan and your administrator allow it, you can also choose a model when you start a task for the Copilot coding agent.
- **Code completions**, the grey ghost text in your editor, use their own model. On paid plans, completions do not use premium requests.
- Some editors also offer an automatic option that picks a model for you. Check the documentation for how it is counted.

The list of models, and which plans can use each one, changes often. Treat the picker itself and the official GitHub Copilot documentation as the current source of truth.

## How premium requests and multipliers work

A **premium request** is the unit GitHub uses to count your use of certain features and models. Examples include chat, agent mode, Copilot code review and the coding agent.

1. Your plan includes a monthly allowance of premium requests. The size differs by plan, so check the current plans page for the numbers.
2. You send a prompt to the model selected in the picker.
3. The model's multiplier decides how many premium requests that one prompt uses.
4. That amount counts down against your allowance.

| Kind of model | Multiplier | Effect on your allowance |
|---|---|---|
| Included models on paid plans | 0 | Uses nothing |
| Standard premium model | 1 | One request per prompt |
| Lighter premium model | Less than 1 | Less than one request per prompt |
| Most capable models | More than 1 | Several requests per prompt |

The exact multiplier for each model changes over time. Look it up in the model multipliers table in the GitHub Copilot documentation.

You can watch your usage in two places: the Copilot status menu in your editor, and the billing section of your account settings on GitHub.com.

## Worked example

The numbers below are made up to show the arithmetic. They are not real allowances or real multipliers.

```text
# Illustrative numbers only
Left this month: 30

10 prompts, included model   x0 = 0

5 prompts, model at x1       x1 = 5
2 prompts, model at x5       x5 = 10

Used: 15    Left: 15
```

You sent seventeen prompts and used fifteen premium requests. The two hardest prompts used twice as much as all the other prompts together. That is a good trade when the question deserves a stronger model, and a waste when it does not.

## When the allowance runs out

- The allowance **resets** at the start of each month. Unused premium requests do **not** carry over.
- On a **paid plan**, you can keep working with the included models. Premium models stop until the reset, unless paying for extra premium requests has been allowed.
- For your **own account**, you allow extra paid requests by setting a budget. In an **organization**, an administrator decides through policy and budgets.
- On **Copilot Free**, you have monthly limits and no option to pay for extra requests. When you reach a limit, you wait for the reset or move to a paid plan. Check the plans page for the current limits.

## What administrators control

- Organization administrators can **enable or disable individual models** in the Copilot policies.
- If the **enterprise** sets a model policy, its organizations follow it. If the enterprise leaves the choice open, each organization owner decides.
- Members see **only the enabled models** in their picker. A model missing from your list is often a policy choice, not a bug.
- Administrators also decide whether **paid premium requests** beyond the allowance are allowed, and set **budgets** so spending stays predictable.

## Matching the model to the task

| Task | Good starting choice |
|---|---|
| Renaming, a short explanation, boilerplate, a small edit | A fast included model |
| A tricky bug across several files, a design question, a long agent task | A more capable model, worth its multiplier |

A good habit: start with the included model, and switch only when the answer is not good enough. Remember that a bigger model does not fix missing context. If an answer is wrong because Copilot could not see the right files, add context before you change the model.

## Try it

1. Open any repository in VS Code or in a Codespace, with Copilot signed in.
2. Open the Chat view and select the model picker near the chat input. Note the default model and the other models your plan offers.
3. If the picker shows a multiplier next to each model, note them. If not, find the model multipliers table in the GitHub Copilot documentation.
4. Ask a short question, for example how a function in the open file works, using the default model.
5. Select the Copilot status icon in the status bar and look at your premium request usage.
6. On GitHub.com, open your account settings and find premium request usage in the billing section. Compare it with what the editor shows.
7. Clean up: if you started a Codespace for this, stop it.

## Exam tips

- Premium requests used = number of prompts x the model's multiplier. Included models have a multiplier of zero on paid plans.
- Code completions do not use premium requests on paid plans. Chat, agent mode, code review and the coding agent do.
- The allowance is monthly, resets, and does not carry over. When it runs out on a paid plan, the included models still work; premium models need paid usage allowed by a budget or policy.
- If a member cannot see a model, think policy first: organization or enterprise administrators enable and disable models, and an enterprise policy, when set, applies to its organizations.
- For scenario questions, match the model to the task: quick edits with an included model, deep reasoning with a more capable one.

## Key terms

- **Model picker**: the menu in Copilot Chat where you choose which model answers.
- **Default model**: the model Copilot uses when you do not choose one.
- **Premium request**: the unit used to count use of certain Copilot features and models.
- **Multiplier**: the number that decides how many premium requests one prompt to a model uses.
- **Monthly allowance**: the premium requests your plan includes each month.
- **Included model**: a model with a multiplier of zero on paid plans.
- **Budget**: a spending limit that allows, and caps, paid premium requests beyond the allowance.
