# Copilot Chat on GitHub.com: repositories, files, issues and pull requests

A colleague asks you to review a pull request in a repository you have never cloned. You could clone it, install its dependencies and open your editor before you read a single line. Or you could ask Copilot about it on the page you are already looking at.

## What it is and why it matters

Copilot Chat on GitHub.com is the same chat assistant you use in your editor, built into the GitHub website. It reads content that is stored on GitHub: repositories, files, issues, pull requests and their discussions.

Nothing runs on your machine, so there is no clone and no local setup. That makes it a good fit for:

- learning an unfamiliar codebase
- triaging issues (reading new reports and deciding what they need)
- reviewing pull requests
- planning a change before you open an editor

Chat on GitHub.com is available on Copilot plans, including Copilot Free with its monthly limits. In an organization, an admin policy decides whether members can use it. Plan details and limits change often, so check the current GitHub Copilot plans page in the documentation.

## How to open it

Where you open chat decides what Copilot looks at first.

| Where you are | How you open chat | What Copilot works from |
|---|---|---|
| Most GitHub pages | The Copilot icon in the top bar | The repository of the page you opened it from |
| A file view | The Copilot icon in the file's header | That file |
| A file or a pull request diff | Select lines, then ask Copilot | Just the selected lines |
| An issue or a pull request | Open chat while viewing it | Its description and comments |
| The full-page view | `github.com/copilot` | Whatever you attach |

To select lines, click one line number and shift-click another. This works in a file view and in the **Files changed** tab of a pull request. The full-page view suits longer conversations that do not start from one page.

Button labels and positions change from time to time. The GitHub Docs article on asking Copilot questions in GitHub shows the current layout.

## Scoping a question

The **scope** of a conversation is what Copilot treats as its context. Opening chat from a page sets that scope for you. You can then adjust it:

- **Attach.** Use the attach button in the chat box to add a repository, a file, an issue, a pull request or a Copilot Space (a shared collection of context, covered when we look at Copilot Spaces).
- **Remove.** Take out references that have nothing to do with the question. Less noise usually gives a more focused answer.
- **Check.** After an answer, look at its references. They show which files, issues or pages Copilot actually used.
- **Reset.** When you move to an unrelated topic, start a new conversation, so old context does not steer the new answer.

For example, you might attach an issue and the file it mentions, then ask whether the file already handles the reported case.

## Asking about issues and pull requests

On an issue or a pull request, Copilot can read the description and the comments. Specific questions work better than "tell me about this". Some prompts that work well:

- "Summarize this issue and list the open questions."
- "Summarize the changes in this pull request and point to the files that carry the main logic."
- With lines selected in the diff: "What happens here when the input is empty?"

Treat every answer as a lead, not a verdict. Copilot can miss context or be wrong, so confirm what it says against the code.

## Chat on GitHub.com or chat in your editor

| Chat in the editor | Chat on GitHub.com |
|---|---|
| Sees your local work, including changes you have not committed or pushed | Sees what is on GitHub |
| Needs the code on your machine | No clone or setup needed |
| Best for writing and changing code | Best for reading, reviewing and planning |

A simple rule: if you need to change many files and run tests, open your editor. If you need to understand something quickly, stay in the browser.

## Worked example: reviewing a pull request

A pull request in the `my-org/octo-app` repository adds a rate limit to a login endpoint, and you have been asked to review it.

1. You open the pull request and ask Copilot to summarize the changes and point to the files that carry the main logic.
2. In the **Files changed** tab, you select the lines that count failed attempts and ask what happens when the limit is reached.
3. Copilot explains the logic and mentions a case the tests do not cover.
4. You check the answer's references, open the test file yourself and leave a review comment asking for that test.

Copilot pointed you to the right place quickly. You still made the judgement.

## Try it

You need a GitHub account with Copilot enabled. Copilot Free is enough.

1. Sign in to github.com and open a repository you own, or a public repository you know well.
2. Select the Copilot icon in the top bar and ask: "What does this repository do, and where is its entry point?" Expand the references on the answer and open one of them.
3. Open a source file. Click one line number, shift-click another, and ask Copilot to explain the selected lines.
4. Open an issue or a pull request in the repository and ask Copilot to summarize it and list any open questions.
5. Start a new conversation. Use the attach button to add two references, for example an issue and a file, and ask a question that needs both.
6. Clean up: you created nothing in the repository. If you like, delete the test conversations from your chat history.

## Exam tips

- Chat on GitHub.com needs no clone or local setup; it answers from content stored on GitHub.
- Where you open chat sets the scope: a repository page, a file, selected lines, an issue or a pull request.
- To ask about specific lines in a pull request, select them in the diff and ask. This is more direct than copying code into a general chat.
- Use the attach button to add repositories, files, issues, pull requests or a Copilot Space, and check the references to see what was used.
- If a member of an organization cannot use Copilot on GitHub.com, check that they have a seat and that the organization policy allows it.

## Key terms

- **Copilot Chat on GitHub.com**: the Copilot chat assistant built into the GitHub website.
- **Scope**: what Copilot treats as the context of a conversation.
- **Reference**: a repository, file, issue, pull request or Space attached to a conversation, or listed on an answer as a source.
- **Diff**: the view of lines added and removed in a pull request, shown in the Files changed tab.
- **Full-page view**: the chat page at `github.com/copilot`, for conversations that do not start from one page.
