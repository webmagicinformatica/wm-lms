# Agents and tool calling

You ask an AI coding assistant to fix a failing test. A minute later it has run the tests, opened two files, changed one line and run the tests again. It looks as if the model did all of that by itself. It did not. A program around the model did the work, one tool call at a time. This page explains what an agent is, what tool calling means and how the agent loop runs.

## What an agent is

A large language model (LLM) on its own does one thing: it reads text in and writes text out. It cannot open a file, run a command or call a web service.

An **agent** wraps that model in a program. It has three parts:

- **A model that decides.** The model still chooses what to do next.
- **Tools it can ask to use.** A tool is any action the program offers, such as reading a file, searching code, running a terminal command or calling a web service.
- **A loop.** The program runs the model step after step until the goal is met or something stops it.

Model, tools and a loop: that is an agent.

## How tool calling works

Tool calling (also called function calling) is how the model uses a tool. The key point is the split of work: **the model asks, and the host acts.** The host application is the program around the model, for example an editor's assistant or a command line tool.

1. The host tells the model which tools exist. Each tool has a name, a short description and a schema (a description of the allowed parameters).
2. When the model wants a tool, it does not run anything. It writes a structured request: the tool's name and the arguments to pass.
3. The host reads that request and runs the tool for real.
4. The tool returns a result, such as the output of a command or the contents of a file.
5. The host adds the result to the conversation and calls the model again. Now the model can see what happened and choose its next step.

## The agent loop

Put several tool calls in a row and you get the agent loop.

| Step | What happens |
|---|---|
| Plan | The model decides the next step toward the goal |
| Act | It requests a tool call |
| Observe | It reads the result the host sends back |
| Repeat or stop | It plans again, or it stops |

The loop stops when:

- the goal is met and the model writes a final answer;
- the model needs your input;
- the host reaches a step limit it has set;
- you stop it.

Each step adds text to the model's context, so each step uses tokens and time. A long task can fill the context window, and an agent that is stuck can keep looping. That is why hosts set step limits.

## What a tool looks like to the model

Here is a tool definition and a tool call in a generic JSON form. Each provider uses its own exact format, so check your provider's documentation, but the shape is the same: a definition going in, and a tool name with arguments coming out.

```json
{
  "name": "run_command",
  "description": "Run a shell command and return its output",
  "parameters": {
    "type": "object",
    "properties": { "command": { "type": "string" } },
    "required": ["command"]
  }
}
```

When the model wants to run the tests, it replies with a call like this:

```json
{ "name": "run_command", "arguments": { "command": "pytest -q" } }
```

The host runs `pytest -q`, captures the output and sends it back to the model as the tool result.

## Worked example: fixing a failing test

The goal is "make the tests pass". Here is one possible run:

1. **Run tests.** The model asks to run the test command. The result shows one failure.
2. **Read file.** The error points at a function, so the model asks to read that file.
3. **Edit file.** It finds the mistake and asks for a one-line edit. If your tool asks first, you approve the change here.
4. **Run tests again.** This time they pass.
5. **Report.** The model stops calling tools and writes a short summary of what it changed.

Every step was a tool call, and every result fed the next decision.

## Keeping agents safe

Because an agent can act, it needs guardrails:

- **Approve commands and edits.** Many hosts ask you before they run a command or change a file. Read the command before you approve it.
- **Limit the tools.** An agent that only needs to read code should not be able to delete files or push to a server.
- **Treat tool output as untrusted.** A file, a web page or an issue can contain hidden instructions. The model reads tool results as part of its context, so those instructions can steer it. This is prompt injection.
- **Set a step limit.** It caps cost and stops an agent that is stuck.
- **Review the result.** You are still accountable for what the agent produced, so review it before you keep it.

## Try it

You need an editor with an AI assistant that offers an agent mode (many coding assistants do; check your tool's documentation) and Python installed.

1. Create an empty folder called `agent-scratch` and open it in your editor.
2. Switch the assistant to its agent mode.
3. Ask: "Create a Python file called hello.py that prints today's date, then run it and show me the output."
4. Watch each step. Note which tool it requests (create a file, run a command) and the arguments. When it asks to run a command, read the command before you approve it.
5. Look at how the command output comes back and how the model uses it in its final answer. If Python is missing, watch how the agent reacts to the error result.
6. Ask it to print the date in a different format and watch the loop run again.
7. Clean up: delete the `agent-scratch` folder.

## Exam tips

- The model never runs a tool itself. It requests a call; the host application (for example the editor) runs it and returns the result.
- A scenario with a multi-step task that edits several files, runs terminal commands and retries after errors describes an agent loop, not a single chat answer.
- Approval prompts for terminal commands and tool calls are a human-in-the-loop control. Approving does not move accountability: you still review and own the changes.
- Content an agent reads through tools, such as files or issues, can carry prompt injection. Treat it as untrusted.

## Key terms

- **Agent**: a program that runs a model in a loop and lets it request tools to reach a goal.
- **Tool**: an action the host offers the model, such as reading a file or running a command.
- **Tool calling (function calling)**: the model writes a structured request with a tool name and arguments; the host runs it.
- **Host application**: the program around the model that runs tools and passes results back.
- **Tool definition**: a tool's name, description and parameter schema, given to the model.
- **Agent loop**: plan, act, observe, then repeat or stop.
- **Step limit**: the maximum number of loop steps the host allows.
- **Prompt injection**: hidden instructions in content the model reads that try to change its behaviour.
