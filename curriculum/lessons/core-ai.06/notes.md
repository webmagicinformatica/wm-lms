# Prompt basics: the four-part prompt

You ask an AI assistant to "write a function to check usernames". It answers in seconds. The code runs, but it allows spaces, it imports a library you don't have, and it comes wrapped in three paragraphs of explanation you didn't need. The model did what you asked. The problem is what you didn't say.

A **prompt** is the text you send to a generative AI model: your question or instruction, plus anything you include with it. Apart from any context the tool adds for you, that text is all the model has to work with. A simple way to check that you have said enough is to look for four parts: **role**, **task**, **context** and **format**.

## Why structure matters

- The model predicts a likely answer from the words it receives. Vague words lead to an answer that is likely, but generic.
- It cannot ask what you meant unless you invite it to. It fills the gaps with common defaults, such as a popular library or a long explanation.
- A structured prompt also helps you. You know what a good answer should look like before it arrives, so it is faster to review.

## The four parts

| Part | The question it answers | Example |
|---|---|---|
| Role | Who should answer, and for whom? | "You are a senior Python developer who writes clear, tested code." |
| Task | What exactly should be done? | "Write a function that checks whether a username is valid." |
| Context | What does the model need to know that it can't guess? | Rules, versions, limits, audience, what you already tried |
| Format | What should the answer look like? | "Return only the function, then three example calls." |

### Role

The role sets the perspective: who is answering and, if it helps, who the answer is for ("explain this to a new team member"). It shapes the vocabulary and the level of detail. It does not add knowledge the model lacks, so a role on its own never fixes a missing task or missing context.

### Task

The task is what should be done, with one clear verb: write, explain, summarise, compare, fix or review. If you have several tasks, number them or split them into separate prompts.

### Context

Context is the facts the model can't guess: business rules, the environment, versions, limits, the audience, sample input and what you have already tried. It is the part people most often leave out. Coding assistants may gather some context for you, such as the file you have open, but they can't know your business rules unless you state them.

Context is also where people overshare. Don't put secrets, passwords, keys or personal data into a prompt.

### Format

Format is the shape of the answer: a bulleted list, a table, code only, a word limit, a programming language or a set of headings. A clear format makes the answer easier to check and easier to use. If the content of an answer is right but its shape is wrong, the format part is the one to change.

## Key options and limits

- **Order is flexible.** Many people put the role first and the format last, but the model reads the whole prompt.
- **Not every prompt needs all four parts.** A quick question may only need a task. Use the four parts as a checklist when an answer disappoints.
- **Specific beats long.** One precise constraint ("standard library only") does more than a paragraph of background.
- **Iterate one part at a time.** If the answer is close, send a follow-up that changes one part, such as the format, instead of starting again.
- **A good prompt does not make the answer correct.** Models can still be wrong. You still review and test what comes back.

## Worked example

The weak prompt:

```text
Write a function to check usernames.
```

The same request as a four-part prompt:

```text
Role: You are a senior Python developer who writes clear, tested code.
Task: Write a function that checks whether a username is valid.
Context: A valid username is 3 to 20 characters long and contains only letters, digits and underscores. The code runs on Python 3 and must use only the standard library.
Format: Return only the function, with type hints and a docstring, followed by three example calls and the result each should give.
```

What changes:

| Weak prompt | Four-part prompt |
|---|---|
| The model guesses the rules | The rules are stated |
| Any library may appear | Standard library only |
| Code wrapped in a long explanation | Code and examples only |
| Hard to check | You check the answer against each rule you wrote |

The four-part version is not much longer. It simply removes the guessing.

## Try it

1. Open an AI chat assistant you already have access to.
2. Send the weak prompt above. Note what the model assumed: the length rule, the allowed characters, any libraries, the amount of explanation.
3. Start a new chat so the first answer does not influence the second, and send the four-part prompt.
4. Compare the two answers. Did the second one follow every rule? Did it match the format you asked for?
5. Send one follow-up that changes only the format, for example: "Now give the test cases as a table with the columns username, expected result and reason."
6. If you have Python available, run the function with a few usernames of your own, including one that is too short and one with a space. Don't trust it until it passes.
7. Clean up: if your tool keeps chat history and you don't want these conversations saved, delete them.

## Exam tips

- In a scenario where the answer is generic or ignores a rule, the fix is usually more context or a clearer task, not a different tool.
- If the content is right but the shape is wrong (paragraphs when you needed a table), the missing part is the format.
- A role alone does not fix a prompt. If an option only adds "You are an expert", check whether the task or context is still missing.
- Prefer the option that is specific over the one that is merely longer.
- No prompt removes the need to review and test the output.

## Key terms

- **Prompt**: the text you send to a generative AI model, including any instructions and material you attach.
- **Role**: the perspective and audience you ask the model to write for.
- **Task**: the specific action you want, stated with a clear verb.
- **Context**: the facts, rules and constraints the model cannot guess.
- **Format**: the shape of the answer, such as a list, a table, code only or a length limit.
- **Iteration**: improving an answer with follow-up prompts that change one part at a time.
