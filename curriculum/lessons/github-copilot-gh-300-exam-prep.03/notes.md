# Domain-by-domain review: the facts that decide GH-300 questions

You read a GH-300 question and two answers both look reasonable. One says agent mode, the other says edit mode. One says content exclusion, the other says the public code filter. Most of the time, a single fact decides which answer is right. This review collects those facts, one domain at a time, so you can check what you know before you sit a mock exam.

## How to use this review

The exam has six domains. The weights below are from the Microsoft Learn GH-300 study guide as last reviewed for this material. Confirm the current skills-measured page before your exam, because domains and weights can change.

| Domain | Weight |
|---|---|
| Use GitHub Copilot responsibly | 15-20% |
| Use GitHub Copilot features | 25-30% |
| Understand GitHub Copilot data and architecture | 10-15% |
| Apply prompt engineering and context crafting | 10-15% |
| Improve developer productivity with GitHub Copilot | 10-15% |
| Configure privacy, content exclusions, and safeguards | 10-15% |

For each domain, read the facts and ask yourself: could I explain this to a colleague without notes?

## Use Copilot responsibly

- The developer stays **accountable** for every line Copilot suggests.
- Review a suggestion like a pull request from a colleague. Run tests, linters and code scanning before it reaches `main`.
- Know the common risks by example: hard-coded secrets, SQL built from strings, missing input validation, outdated APIs, bias in names or test data, and suggestions that match public code.
- Never paste secrets, regulated data or code you cannot verify into chat.
- **Prompt injection**: instructions hidden in a file or an issue can hijack the model, which matters most in agent workflows.

## Use Copilot features

Sort each feature by the surface where it runs.

| In the IDE | On GitHub.com |
|---|---|
| Completions and next edit suggestions | Chat about repositories, files, issues and pull requests |
| Chat view, inline chat and quick chat | Pull request summaries |
| Ask, edit and agent modes | Copilot code review |
| MCP servers add tools to agent mode | Coding agent works from an assigned issue |

- **Ask mode** answers without changing files. **Edit mode** changes the files you choose. **Agent mode** plans, edits, runs commands and iterates, and you approve each terminal command and tool call.
- A Copilot code review never counts as a required approval.
- The **coding agent** runs on GitHub Actions, opens a draft pull request, and cannot approve its own work. Workflows on its pull requests need approval.
- **Copilot Spaces** give chat shared context and replaced knowledge bases.
- Plans: Copilot Free and Pro for individuals, Business and Enterprise for organizations. Features and limits change often, so check the current plans page.

## Understand data and architecture

One completion follows this path:

1. Copilot gathers context: code before and after the cursor, the file name and language, and open tabs.
2. It builds a prompt. Nearby code matters most.
3. The prompt goes to the Copilot service, encrypted.
4. Filters check for harmful content, strings that look like secrets, and matches with public code.
5. What passes appears as ghost text.

Other facts that decide questions:

- Output is **non-deterministic**: the same prompt can give different answers.
- The model has a **knowledge cut-off**, so it may not know a new library version.
- Code from Business and Enterprise customers is not used to train models.
- Retention differs by surface and by plan. For exact periods, the GitHub Copilot Trust Center is the source of truth.
- Paid plans include premium requests, and each model has a multiplier. Check the current documentation for allowances and multipliers.

## Apply prompt engineering and context crafting

- A strong prompt states the goal, the context, the constraints and, where it helps, an example.
- **Zero-shot** means no examples; **few-shot** means several.
- Break a large task into steps. Names, comments and docstrings act as prompts for completions.
- Close unrelated tabs. Select code and use `#selection` for a focused question; use `@workspace` when the answer could be anywhere in the repository. Check the references list to see what was used.
- Repository-wide rules live in `.github/copilot-instructions.md`. Path-specific `.instructions.md` files apply rules to matching files. `.prompt.md` prompt files hold repeatable tasks.
- Good instructions are short, specific and testable.

## Improve developer productivity

- Match the task to the feature: `/explain` for unfamiliar code, chat with the stack trace for a bug, inline chat for a local refactor.
- When Copilot writes tests, read every assertion. A generated test can pass for the wrong reason, for example by asserting the buggy behaviour. Ask for edge cases, and mocks for external services.
- Copilot review does not replace code scanning or secret scanning. Copilot Autofix for code scanning alerts is a separate GitHub Advanced Security feature.
- In the usage metrics dashboard and the metrics API, acceptance rate shows usage, not productivity. Pair it with team outcomes and developer surveys.

## Configure privacy, content exclusions and safeguards

| Content exclusion | Public code filter |
|---|---|
| Hides chosen files from Copilot | Checks suggestions against public code |
| Business and Enterprise only | Personal or organization setting |
| Repository, organization or enterprise level | Block, or allow with code referencing |
| Not every feature or IDE applies it | IP indemnity conditions include setting it to block |

- Excluded files get no completions and are not used as context. Changes can take a while to reach the IDE. Check the docs for features and IDEs that do not apply exclusions.
- **Code referencing** shows the licence and repository of a matching suggestion.
- GitHub's IP indemnity for Business and Enterprise has conditions; check the current product terms.
- When an enterprise sets a policy, it overrides the organization setting.
- Audit logs record settings and seat changes, not prompts.
- Common reasons for no suggestions: no seat, policy disabled, excluded file, signed out, rate limits, or proxy and certificate settings.

## Worked example

Scenario: a branch rule needs one approving review. Copilot reviews the pull request and finds no issues. Can it merge?

The deciding fact is from the features domain: a Copilot code review never counts as a required approval. A person still has to approve. The tempting wrong answer is that a clean Copilot review is enough, which confuses a second pair of eyes with a sign-off.

## Try it

1. Open the GH-300 study guide on Microsoft Learn and compare its domains and weights with the table above.
2. For each domain, write one sentence from memory that states its deciding fact. Then check it against these notes.
3. Open the GitHub Docs page on content exclusions and note which features and IDEs currently do not apply them.
4. Open the GitHub Copilot Trust Center and find how retention differs between IDE completions and chat.
5. Open the GitHub Docs page on premium requests and read how model multipliers work.

## Exam tips

- When a scenario involves multi-file changes and terminal commands, think agent mode; when you choose the files and no commands run, think edit mode.
- "Hide this file from Copilot" points to content exclusion. "Avoid suggestions copied from public code" points to the public code filter.
- If an answer says a Copilot review or the coding agent can approve work, it is almost always wrong.
- For exact numbers such as retention periods or premium request allowances, the exam tests the idea; check the docs rather than memorising figures that change.
- An enterprise policy that is set overrides the organization setting.

## Key terms

- **Accountability**: the developer owns every line, whoever or whatever wrote it.
- **Surface**: where a feature runs, such as the IDE, GitHub.com, the CLI or GitHub Mobile.
- **Premium request**: a request that counts against a plan's monthly allowance, scaled by the model's multiplier.
- **Content exclusion**: a setting that stops Copilot reading chosen files.
- **Code referencing**: details of the public code a suggestion matches, including its licence.
- **Custom instructions**: rules in files such as `.github/copilot-instructions.md` that chat follows.
- **Prompt file**: a `.prompt.md` file holding a repeatable task.
