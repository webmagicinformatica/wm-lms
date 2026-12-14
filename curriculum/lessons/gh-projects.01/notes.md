# GitHub Projects: tables, boards, roadmaps and custom fields

Your team has dozens of open issues spread across several repositories. Someone asks what is being worked on this week, and nobody can answer quickly. GitHub Projects gives you one place to plan and track that work. It sits on top of the issues and pull requests you already have.

## What a project is

A **project** is a planning space made of **items**. Each item is a live link to a real issue or pull request, not a copy of it. When you change an issue's title or close it, the project shows the change straight away.

- A project belongs to a **user** or to an **organization**, not to a single repository. It can hold items from many repositories at once.
- A project can also hold **draft issues**. These are quick notes that live only in the project until you convert them into real issues.
- A project can be public or private. You set this, and who has access, in the project's settings.

## Creating a project and adding work

- **Personal project:** open your profile, choose the **Projects** tab and select **New project**.
- **Team project:** open the organization's page, choose its **Projects** tab and select **New project**.

You can start from a blank table, board or roadmap, or from a template. The first layout is only a starting point. You can change it later.

To add work:

- Use the **Add item** row at the bottom of the table. Type `#`, pick a repository, then pick the issue or pull request.
- Paste an issue or pull request link into the Add item row.
- On an issue or pull request page, use the **Projects** box in the sidebar.
- Bulk add several items from one repository through the Add item row's add menu.
- Type plain text and press Enter to create a draft issue.

## Views: table, board and roadmap

A **view** is a saved way of looking at the same items, with its own layout, filter, grouping and sort order. You can keep several views as tabs, for example a board for this week and a roadmap for the quarter. Changing a field in one view changes it everywhere, because every view shows the same items.

| Layout | Looks like | Good for |
|---|---|---|
| Table | A spreadsheet | Editing many fields quickly and spotting gaps |
| Board | Cards in columns, usually one per status | Daily work; drag a card to move it along |
| Roadmap | Items on a timeline, from date or iteration fields | Answering "when will this be done" |

Board columns come from a **single select** or **iteration** field. Labels cannot be used as columns.

## Fields

Fields hold the details of each item. Some are built in, such as assignees, labels, milestone, repository and linked pull requests. You add your own **custom fields** on top. Custom field types include text, number, date, single select and iteration.

- **Status** is a single select field that every new project starts with, with options like Todo, In Progress and Done. Board columns usually come from it.
- **Priority** is a field you create yourself, typically a single select with options such as High, Medium and Low.
- **Iteration** splits time into repeating blocks, such as two-week sprints, so you can plan work cycle by cycle.
- **Date** fields hold things like a start date and a target date. The roadmap uses them to draw each item's bar.

Custom fields belong to the project. Labels and milestones belong to the repository and follow the issue wherever it appears.

## Built-in workflows

Projects come with **built-in workflows** that update items for you. Open the project menu (the `...` button at the top right) and choose **Workflows**.

- **Auto-add to project** watches a repository. When an issue or pull request matching your filter is created or updated, for example `is:issue label:bug`, it joins the project by itself. It does not sweep in items that already exist, so add older items yourself, for example with bulk add. The number of auto-add workflows you can have depends on your plan; check the current documentation.
- **Item added to project** can set a starting status, such as Todo.
- **Item closed** and **Pull request merged** can set the status to Done.
- Other workflows include auto-archiving items and reacting to reopened items.

## Insights

**Insights** turns your fields into charts. The default **burn up** chart shows how much work is done compared with the total, over time, which is a quick way to see whether a sprint is on track. You can also build your own charts, for example open items grouped by priority or items per assignee, using the same filters as views. Some chart features depend on your plan, so check the current documentation.

## Worked example

A small team wants every new bug tracked without anyone adding it by hand:

1. A new issue labelled `bug` is opened. The auto-add workflow adds it to the project.
2. The item added workflow sets its Status to Todo.
3. When work begins, a developer drags the card to In Progress on the board.
4. The linked pull request is merged, or the issue is closed, and a workflow sets Status to Done.

If you prefer the terminal, the GitHub CLI can create a project, add a field and add an item. Replace `1` with your project number, which `gh project list --owner "@me"` shows, and the link with an issue you can access:

```bash
gh auth refresh -s project
gh project create --owner "@me" --title "Practice board"
gh project field-create 1 --owner "@me" --name "Priority" --data-type "SINGLE_SELECT" --single-select-options "High,Medium,Low"
gh project item-add 1 --owner "@me" --url https://github.com/my-org/octo-app/issues/12
```

## Try it

1. In a repository you own, open two test issues. Give one the label `bug`.
2. Open your profile, choose **Projects**, then **New project**. Pick the **Table** layout and name it `Practice board`.
3. Select **+** at the right of the table header, then **New field**. Name: `Priority`, type: **Single select**, options `High`, `Medium`, `Low`. Save.
4. In the **Add item** row, type `#`, choose your repository and add both issues. Type a short note and press Enter to make a draft issue. Set a Priority on each item.
5. Select **New view** next to the view tabs and choose **Board**. Drag a card between the Status columns.
6. Open **...** > **Workflows** > **Auto-add to project**. Choose your repository, set the filter to `is:issue label:bug`, save and turn it on. Open a new issue labelled `bug` and check that it appears in the project.
7. Check that the **Item closed** workflow is on, then close one issue and confirm its Status becomes Done.
8. Open **Insights** and look at the burn up chart.
9. Clean up: open **...** > **Settings**, and under **Danger zone** delete the project. Deleting a project does not delete the issues, so close the test issues too.

## Common mistakes

- Expecting labels to become board columns. Columns need a single select or iteration field.
- Expecting auto-add to pick up old issues. It only adds items that are created or updated after it is on.
- Creating a team's project under a personal account instead of the organization.
- Changing a view's filter or grouping and forgetting to save the view, so teammates never see it.

## Key terms

- **Project:** a planning space owned by a user or organization.
- **Item:** a row in a project; a live link to an issue or pull request, or a draft issue.
- **View:** a saved layout, filter, grouping and sort over the same items.
- **Custom field:** a project-only field such as Priority, Iteration or a date.
- **Iteration:** a field that splits time into repeating blocks.
- **Built-in workflow:** an automation that adds items or changes their status.
- **Insights:** charts built from a project's fields.
