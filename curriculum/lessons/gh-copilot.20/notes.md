# Copilot Spaces: shared context for your team

A new engineer joins your team. In the first week they ask the same questions everyone asks: where does the billing logic live, why are failed payments retried, and which document explains the design? Each of them opens Copilot Chat, pastes different files and gets slightly different answers.

Copilot Spaces solve this. You collect the right material once, and everyone who uses the Space gets answers based on that same material.

## What a Space is

A **Copilot Space** is a named collection of context that you build on GitHub. It holds two things:

- **Sources**: the material Copilot should draw on when it answers.
- **Instructions**: free text that tells Copilot how to behave in this Space, for example who the audience is and what rules to follow.

When you chat inside a Space, Copilot uses its instructions and sources as context. This is called **grounding**: the answer is based on material you chose, not only on what the model learned in training.

You build the Space once. After that, anyone you share it with gets the same context, without pasting files into every new chat.

## What you can add

| Source | What it is good for |
|---|---|
| Repositories | Broad questions about a codebase |
| Individual files | Precise context, such as an architecture document or one module |
| Issues and pull requests | The reasons behind decisions and work in progress |
| Free text | Team conventions, a glossary, notes that live in no file |

The exact list of source types and the labels in the interface change over time, so check the Copilot Spaces documentation for the current options.

A useful rule from context crafting applies here: **a narrow source usually beats a broad one**. A few precise files give Copilot clearer context than a large repository it has to search.

## How a question is answered

1. You ask a question in the Space's chat.
2. Copilot reads the Space's instructions, so it knows the audience, the tone and your rules.
3. It looks through the sources for the parts that are relevant to your question.
4. The answer comes back with references to the sources it used.

Always open those references. A grounded answer is more likely to be right, but it can still be wrong, and you remain the person who checks it.

## Sharing a Space

- **Owner**: a Space can belong to you personally or to an organization, so the whole team can find it.
- **Access**: when you share it, you decide who can only view it and who can edit its sources and instructions. Check the documentation for the current roles and for how repository permissions apply to the people you share with.
- **Freshness**: sources you add from GitHub follow the latest version of those files, so the Space does not go stale when someone pushes a change. Free text you write yourself stays as you wrote it, so update it when decisions change.
- **Safety**: treat free text like any shared document. Keep secrets, credentials and personal data out of it, because everyone with access can read it.

GitHub also documents a way to use Spaces from your editor through the GitHub MCP server. Check the docs for the current setup and for which plans include Spaces.

## Spaces and knowledge bases

Older study material mentions **knowledge bases**. They were collections of Markdown documents from repositories that you could pick as a reference in Copilot Chat on GitHub.com. Copilot Spaces replaced them.

| Knowledge bases | Copilot Spaces |
|---|---|
| Markdown documents only | Code, files, issues, pull requests and text |
| Picked as a chat reference | Its own chat and instructions |
| Replaced | The current way to share curated context |

If a question asks how to give a team shared, curated context for chat, the answer is a Space.

## Worked example: an onboarding Space

Picture an onboarding Space for a billing service in the organization `my-org`. Its sources are:

- the repository `my-org/octo-app`
- the file `docs/architecture.md`
- an open issue about payment retries
- a free-text note listing team decisions

Its instructions, typed into the Space's instructions field, look like this:

```text
You help new engineers on the billing team.
Explain things in plain language.

Answer from the attached sources first.
Name the file or issue behind each answer.
If the sources do not cover it, say so.
```

The first part sets the role and the audience. The second part sets the rules: prefer the sources, cite them, and admit when they do not cover something.

Now a new engineer asks: "Why are failed payments retried?" Copilot answers from the issue and the architecture document and links both. The engineer opens the links and checks the reasoning for themselves.

## Try it

You need a GitHub account with access to Copilot Spaces (check the docs for current plan availability) and a repository you own.

1. On GitHub.com, open Copilot and go to **Spaces**.
2. Create a new Space. Name it `onboarding-test` and keep yourself as the owner.
3. In the instructions field, paste the instructions from the worked example and adjust the team name.
4. Add sources: one of your repositories, then one or two specific files from it, such as a README or a design document.
5. Add a short free-text note, for example "We write tests for every new function."
6. Ask a question a newcomer would ask, such as "Where should I start reading this code?" Open each reference in the answer.
7. Remove the whole repository source, keep only the files, and ask again. Compare the two answers.
8. Clean up: if you no longer need it, delete the Space from its settings.

## Exam tips

- When a scenario needs **shared, curated, reusable context** for a team's chat questions, choose **Copilot Spaces**. Knowledge bases are the older feature that Spaces replaced.
- A Space combines **sources** (repositories, files, issues, pull requests, free text) with **instructions** that guide how Copilot answers.
- For context crafting, prefer **precise sources** over whole repositories, and confirm what was used by checking the **references** on the answer.
- A Space's instructions apply when you chat in that Space. Repository custom instructions apply to chat in that repository. Do not mix the two up.
- A grounded answer still needs review; you stay accountable for what you do with it.

## Key terms

- **Copilot Space**: a named collection of sources and instructions that Copilot Chat answers from.
- **Source**: a repository, file, issue, pull request or text note added to a Space.
- **Instructions**: free text in a Space that sets the audience, tone and rules for answers.
- **Grounding**: basing an answer on chosen material rather than only on the model's training.
- **Knowledge base**: the older feature for searchable Markdown collections, replaced by Spaces.
