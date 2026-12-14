# Pull request summaries and Copilot code review

You have finished a change and opened a pull request. Two small jobs remain: write a clear description, and get someone to look at the code before a teammate does. GitHub Copilot can help with both on GitHub.com. It can draft the pull request description from your changes, and it can review the code and leave comments. It does not replace your judgement, and it does not replace a human approval.

## What it is and why it matters

- **Pull request summary**: Copilot reads the diff (the lines your branch adds and removes) and drafts a description of what changed.
- **Copilot code review**: Copilot reads the changes and posts review comments on specific lines, often with a suggested change you can apply.

Together they give you faster feedback, clearer descriptions and fewer small issues left for human reviewers. Human reviewers can then spend their time on design and intent. A useful way to think about Copilot code review: it is **a second pair of eyes, not a sign-off**.

Which plans include each feature, and how reviews count against premium requests, change over time. Check the current GitHub Copilot documentation and plan comparison page before you rely on either.

## Generating a pull request summary

1. Open a new pull request, or edit the description of an existing one.
2. In the toolbar of the description box, choose the **Copilot** button, then **Summary**.
3. Copilot inserts an overview of the change and a list of the main edits.
4. Read it, edit it, then create or update the pull request.

Treat the summary as a draft. It describes *what* the code does, not *why* you made the change. Add the reason, the linked issue and anything reviewers should test by hand.

## Requesting a Copilot review

Open the **Reviewers** menu in the pull request sidebar and select **Copilot**, the same way you add a teammate. Copilot reads the changes and posts a review.

- The review is always a **Comment** review. Copilot never approves and never requests changes.
- Comments point at specific lines and often include a suggested change.
- After you push more commits, you can request Copilot again from the Reviewers list so it reviews the new code.
- You can rate comments with a thumbs up or thumbs down to give GitHub feedback.

## Reading and applying suggestions

| Action | When to use it |
|---|---|
| **Commit suggestion** | You agree with one suggestion; it becomes a commit on your branch |
| **Add suggestion to batch** | You want several suggestions in one commit |
| Reply to the comment | You need to ask or explain something |
| Resolve the conversation | You disagree or it does not apply; leave a short reason first |

Judge each comment as you would a colleague's. Copilot can be wrong, can miss context that lives outside the diff, and can flag something your code already handles elsewhere.

## Automatic reviews

Requesting Copilot by hand on every pull request is easy to forget. A **branch ruleset** can do it for you:

1. In the repository, go to **Settings > Rules > Rulesets > New ruleset > New branch ruleset**.
2. Give it a name, set enforcement to **Active** and choose the target branches, for example the default branch.
3. Under the branch rules, turn on **Automatically request Copilot code review**.
4. Choose its options, such as reviewing new pushes and reviewing draft pull requests, then save.

Organizations can apply the same rule through organization rulesets. Depending on your plan, a personal setting can also request reviews automatically on pull requests you open. Each review can use premium requests, so check the current documentation for how your plan counts them.

## Customising reviews with instruction files

Copilot code review reads repository custom instructions:

- `.github/copilot-instructions.md` for rules that apply to the whole repository.
- Files ending in `.instructions.md` in `.github/instructions/`, with an `applyTo` pattern in the front matter, for rules that apply only to some paths.

```markdown
# Code review guidance

When reviewing pull requests:
- Flag SQL built with string formatting or f-strings.
- New public functions need type hints and a docstring.
- A bug fix should include a test that fails without the fix.
```

A path-specific file looks like this:

```markdown
---
applyTo: "**/*.py"
---
Check that new functions have type hints.
```

Short, specific, testable rules work best. Commit the files to your default branch so new pull requests pick them up.

## A Copilot review is not an approval

- It does **not** count toward a required number of approvals in a branch rule. A person with write access still has to approve.
- Its comments never request changes, so they do **not** block merging on their own.
- You stay accountable for everything you merge, including code Copilot suggested.

## Worked example

A function returns one page of a list:

```python
def page_slice(items, page, size):
    start = (page - 1) * size
    return items[start:start + size]
```

Copilot comments that a page of zero or less gives a negative start index, so Python slicing quietly returns the wrong items, or none. Its suggested change adds a check:

```python
def page_slice(items, page, size):
    if page < 1 or size < 1:
        raise ValueError("page and size must be 1 or more")
    start = (page - 1) * size
    return items[start:start + size]
```

You agree, choose **Commit suggestion**, and the fix lands on your branch as a new commit. If the caller already validated the page number, you could reply with that reason and resolve the conversation instead.

## Try it

You need a Copilot plan that includes code review and pull request summaries; check the plan comparison page first.

1. In a repository you own, create a branch and change one small function.
2. Open a pull request and generate the description with **Copilot > Summary**. Edit it to add why you made the change.
3. In **Reviewers**, select **Copilot** and wait for its review.
4. Apply one suggestion with **Commit suggestion**, or reply and resolve it with a reason.
5. Clean up: close the pull request without merging and delete the branch.

## Exam tips

- A Copilot review is a **Comment** review: it never approves, never requests changes and never satisfies a required approval.
- Automatic Copilot reviews are set with a **branch ruleset** rule, at repository or organization level.
- To change what Copilot checks in reviews, use `.github/copilot-instructions.md` or path-specific `.instructions.md` files.
- Pull request summaries are generated from the diff; you review and edit them before saving.
- After new pushes, request Copilot again from the Reviewers list unless a ruleset reviews new pushes for you.

## Key terms

- **Diff**: the set of lines a branch adds and removes compared with its base.
- **Pull request summary**: a description Copilot drafts from the diff.
- **Comment review**: a review that neither approves nor requests changes.
- **Suggested change**: a proposed edit in a review comment that you can commit with one click.
- **Branch ruleset**: a set of rules applied to matching branches, such as requiring approvals or requesting Copilot review.
- **Custom instructions**: Markdown files that tell Copilot your project's rules.
