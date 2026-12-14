# Exam drill: fix five weak Copilot prompts

A common GH-300 question looks like this. A developer typed a short prompt into Copilot Chat and got a poor answer. Four rewrites are listed below it. You have to pick the best one. This drill gives you a routine for those questions, then walks through five scenarios.

## The four gaps

Most weak prompts fail because Copilot is missing one piece of information. We'll call that missing piece a **gap**. There are four common gaps.

| Gap | What is missing | Typical fix |
|---|---|---|
| Goal | What is wrong, or what a finished answer looks like | State the expected behaviour |
| Context | The code, the error message or the file that matters | Select code, use `#selection` or `#file`, paste the exact error |
| Constraints | Rules the answer must follow: test framework, naming style, what must not change | List the rules in the prompt, or in the repository instructions file |
| Example | One input and the output you expect | Add an input and output pair (a one-shot or few-shot prompt) |

A prompt can have more than one gap.

## A routine for prompt questions

Use the same short routine each time:

1. Read the weak prompt. Ask: what did Copilot need that it did not get?
2. Name the gap in one word: goal, context, constraint or example. Sometimes there are two.
3. Test each rewrite against that gap. Does it add the missing information, or does it only add words?
4. Pick the rewrite that fills the gap with real details from the scenario and changes nothing else about the task.

This routine also stops you from picking the option that only sounds the most professional.

## Scenario one: "Fix this" (missing goal)

A developer selects a function and types `fix this`. The function runs, but it returns duplicate to-do items when two items share a title. Copilot can't tell what is broken, so it may tidy the code and leave the bug.

```text
This function returns duplicate to-do items when two share a title.
Return each id once, and keep the return type the same.
```

## Scenario two: "Why does create return 422?" (missing context)

The developer asks why the create route returns a 422 error, which is the status FastAPI uses for request validation errors. A dozen unrelated tabs are open and nothing is attached. Copilot has to guess which route and which schema.

The better prompt selects the route, refers to it with `#selection`, attaches the schema file with `#file` (in VS Code you type `#file` and choose from the list) and pastes the exact error message. Closing the unrelated tabs helps too, because open files are part of the context Copilot gathers.

```text
Why does #selection return a 422 error?
The request schema is in #file:app/schemas.py.
Error message: (paste the exact error here)
```

## Scenario three: "Write tests" (missing constraints)

The prompt says `write tests for the to-do service`. Copilot writes them with `unittest`, but the team uses pytest and fixtures. The answer is reasonable but does not follow the team's rules.

```text
Write pytest tests for create_todo in #file:app/services.py.
Use fixtures and make no network calls.
Cover an empty title and a duplicate id.
```

If a rule applies to every request, such as always using pytest, put it in `.github/copilot-instructions.md` instead of repeating it in each prompt.

## Scenario four: "Parse due dates" (missing example)

The prompt says `write a function that parses due dates from user input`. Copilot has to guess the input formats and how to handle bad input. One example removes the guesswork.

```text
Write parse_due_date(text: str) -> date.
Example: "2030-01-15" returns date(2030, 1, 15).
An empty string raises ValueError.
```

## Scenario five: "Add validation" (more than one gap)

With the create route selected, a developer types `add validation`. The goal is vague and there are no constraints. Here are four rewrites:

- Please add good, thorough validation everywhere
- Validate #selection: title required, else return 422
- Use @workspace to add all the validation needed
- Act as an expert and add the best validation

The second rewrite is best. It points at the selection, states the rule and says what to return. The others add words or widen the scope but add no facts.

## Rewrites that only look better

Exam rewrites are written to tempt you, and the longest option is not always the best one. Reject a rewrite when it:

- **adds words but no new facts**, for example "be thorough" or "write clean code";
- **adds only politeness or a role**, such as "act as an expert". This may change the style of the answer, but on its own it fills no gap;
- **widens the scope**: `@workspace` is for repository-wide questions, so using it for a question about one selected function brings in more of the repository, not the context that matters;
- **changes the task**, for example by asking for a different framework.

## Try it

Use your fork of the course sample app. Use ask mode so Copilot answers without changing files.

1. Open your fork in a Codespace and open the Chat view in ask mode.
2. Select any function in `app/services.py` and send `fix this`. Save the answer.
3. Start a new chat. Send a rewrite that states the goal, for example what the function should return. Compare the two answers.
4. In a new chat, send `write tests for the to-do service`. Then send the scenario three rewrite and compare which framework each answer uses.
5. In a new chat, send the scenario four weak prompt, then the rewrite with an example. Note how the second answer handles an empty string.
6. For each pair, write down which gap the rewrite filled.
7. Clean up: if you applied any code by mistake, run `git restore .` in the terminal to discard changes to tracked files and delete any new files. Then stop the Codespace.

## Exam tips

- Name the gap before you read the options. Then look for the option that fills that gap with specific details from the scenario.
- The longest or most formal rewrite is often a distractor. Check whether it adds facts or only words.
- For a question about one function or block, `#selection` or `#file` usually beats `@workspace`.
- When a scenario says a rule applies to every request, the answer often points to `.github/copilot-instructions.md` rather than a longer prompt.
- When the output format is ambiguous, look for the rewrite with an input and output example.

## Key terms

- **Gap**: a piece of information Copilot needed for a good answer but did not get.
- **Goal**: what is wrong, or what a finished answer should look like.
- **Context**: the code, files and error messages Copilot can use to answer.
- **Constraint**: a rule the answer must follow, such as a framework or naming style.
- **One-shot and few-shot prompts**: prompts that include one or several input and output examples.
- **Chat references**: `#selection`, `#file` and similar items that attach specific context to a chat prompt.
