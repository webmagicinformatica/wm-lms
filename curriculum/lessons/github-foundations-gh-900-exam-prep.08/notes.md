# Labels, milestones or a project: which tool for which question

Picture a team with a release due on Friday. In one short meeting, three questions come up. Which open issues are bugs? Will the release be ready on Friday? And what is everyone working on across both of the team's repositories? GitHub has a tool for each question: labels, milestones and projects. They overlap a little, so it helps to know which question each one answers best.

## Three questions, three tools

| Tool | The question it answers | Lives in | Per issue or pull request | Special feature |
|---|---|---|---|---|
| Label | What kind of work is this? | One repository | Many labels | Coloured, filterable categories |
| Milestone | Will this set of work be done by a date? | One repository | At most one milestone | Optional due date and a progress bar |
| Project | How does all the work look, across repositories? | A user or an organization | Can be in several projects | Custom fields and table, board and roadmap views |

A quick rule to remember: **labels describe**, **milestones schedule**, **projects organise**.

## Labels: categories across work

A label is a short, coloured tag that you add to an issue or a pull request. Typical labels describe the type of work (`bug`, `documentation`, `enhancement`), the area of the code (`frontend`, `api`) or a request for help (`good first issue`, `help wanted`).

- One item can carry many labels at once, for example `bug` and `good first issue`.
- Labels belong to a repository. Every new repository starts with a default set, and organization owners can choose the default labels for new repositories in their organization.
- You filter by label in the issues or pull requests list, for example `label:bug`, or by selecting a label.

Use labels when the question is "show me everything of this kind". Labels have no dates and no progress tracking.

## Milestones: a dated goal

A milestone groups issues and pull requests that must be finished for one goal, such as a release or the end of a sprint.

- It has a title, an optional description and an optional due date.
- The milestone page shows a progress bar: the share of its issues and pull requests that are closed.
- An issue or pull request can belong to only one milestone at a time.
- A milestone lives in a single repository. Two repositories that ship together each need their own milestone.

Use a milestone when the question is "are we on track for this date?"

## Projects: views across many repositories

A project in GitHub Projects is owned by a user or an organization, not by one repository. That changes what it can do.

- It can hold issues and pull requests from many repositories, plus draft issues that do not live in any repository yet.
- You add custom fields that labels and milestones do not have: text, number, date, single select and iteration fields, such as Priority, Estimate or Sprint.
- You save views of the same items as a table, a board or a roadmap, each with its own filters, grouping and sorting.
- Items keep their labels and milestone, and the project can show them as fields. So you can still filter by label or group by milestone inside the project.

Use a project when the question is "how does all our work look, for everyone, in one place?"

## Combining all three on one team

The three tools are not competitors. Most teams use all three, each for its own question.

Asha's team works in two repositories in the organization `my-org`: `octo-app` and `octo-api`. Their release, v1.2, is due on Friday.

1. **Labels.** Every bug carries the `bug` label, and documentation work carries `documentation`. Anyone can filter either repository for bugs.
2. **Milestones.** Each repository has a milestone named `v1.2` with Friday's due date. Each progress bar shows how much of that repository's release work is closed.
3. **Project.** One organization project, "Release board", pulls in the issues from both repositories. A Priority field adds a ranking that labels cannot give. A table view grouped by milestone and filtered with `label:bug` shows every bug for the release on one screen.

You can ask the same questions with filters in a repository's issues list:

```text
is:issue is:open label:bug
is:issue milestone:"v1.2"
is:issue is:open no:milestone
```

The first filter lists open bugs. The second lists everything planned for v1.2, open or closed. The third finds open issues that nobody has planned yet, a useful check before a release.

## Try it

You need a repository you own with issues turned on, such as your gh900-portfolio repository.

1. Open the repository's **Issues** tab, select **Labels**, then **New label**. Label name: `priority-high`. Pick any colour and select **Create label**.
2. Go back to the **Issues** tab, select **Milestones**, then **New milestone**. Title: `v0.2`. Set a due date one week from today and select **Create milestone**.
3. Create two issues. In each issue's right-hand sidebar, set **Labels** to `priority-high` and **Milestone** to `v0.2`.
4. Close one of the two issues. Open **Milestones** again: the progress bar for `v0.2` now shows about half complete.
5. In the issues filter box, replace the text with `is:issue label:priority-high` and press Enter. Both issues appear, the open one and the closed one.
6. If you have a project from the Projects lab, add both issues to it, open a table view and set **Group by** to **Milestone**.
7. Clean up: on the **Labels** page select **Delete** next to `priority-high`; on the **Milestones** page select **Delete** next to `v0.2`; and remove the two issues from the project if you added them only for this test.

## Exam tips

- Look for the deciding words in the question: "category" or "type of work" points to labels; "due date" or "progress toward a release" points to a milestone; "across repositories" or "custom fields" points to a project.
- An issue can have many labels but only one milestone.
- Labels and milestones belong to one repository. Projects belong to a user or an organization and can span many repositories.
- A milestone is not an iteration field. A milestone is a repository-level dated goal; an iteration field is a project field for repeating sprints.
- Combining tools is normal: a project can still filter by label and group by milestone.

## Key terms

- **Label**: a coloured tag on an issue or pull request that describes its kind; many per item, defined per repository.
- **Milestone**: a repository-level group of issues and pull requests for one goal, with an optional due date and a progress bar.
- **Project**: a user-owned or organization-owned planning space that collects items from many repositories, with custom fields and saved views.
- **Draft issue**: a project item that exists only in the project until you convert it to an issue.
- **View**: a saved table, board or roadmap layout of a project's items, with its own filters and grouping.
