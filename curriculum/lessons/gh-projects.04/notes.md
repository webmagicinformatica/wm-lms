# Project workflows, insights and Projects classic

You close an issue. Then you open your project board and drag its card into the Done column. Then you do the same for the next issue, and the next. GitHub Projects can do this bookkeeping for you. This page covers the built-in workflows that change a project by themselves, iteration fields for sprints, draft issues, insights charts, project templates for organizations, and how today's Projects differs from the older Projects (classic).

## What built-in workflows do

A project is a planning space that holds issues and pull requests from one or more repositories. Each project has **built-in workflows**. These are small automations that update the project when something happens to an item. You don't write any code for them.

| Workflow | What it does |
|---|---|
| Item added to project | Sets a status, such as Todo, when an item joins the project |
| Item reopened | Sets a status when a closed item is reopened |
| Item closed | Sets a status, usually Done, when an issue or pull request closes |
| Pull request merged | Sets a status, usually Done, when a pull request merges |
| Auto-add to project | Adds new or updated items from one repository that match a filter |
| Auto-archive items | Archives items that match a filter, such as old closed items |

There are a few more, for example workflows that react to pull request reviews. The Workflows page lists every option.

To find them, open the project, select the **...** menu at the top right and choose **Workflows**. Pick a workflow, select **Edit**, choose the value to set, then save and turn it on. In a new project, the item closed and pull request merged workflows are usually on already. Check the Workflows page to confirm.

Points to remember:

- **Auto-add** watches one repository per workflow and uses a filter such as `is:issue label:bug`. It only adds items that are created or updated after you turn it on. Older items are not added; add them yourself. How many auto-add workflows you can have depends on your plan, so check the current documentation.
- **Auto-archive** uses a filter such as `is:closed updated:<@today-14d`. Archived items leave the views but stay in the project's archived items list, where you can restore them.
- Workflows change fields inside the project. For automation beyond the built-in options, teams use GitHub Actions with the Projects API.

## Iteration fields for sprints

Many teams plan in **sprints**: fixed blocks of time, such as two weeks. In Projects, a sprint is an **iteration field**. When you create the field, you give it a start date and a length in days or weeks. GitHub then creates the upcoming iterations for you. You can also insert breaks, for example for a holiday.

You can then:

- filter a view with `iteration:@current`, `iteration:@next` or `iteration:@previous`;
- group a board or table by iteration;
- see iterations on the roadmap layout.

## Draft issues

Sometimes an idea is not ready to be an issue. In a project, select **Add item** and type a title. This creates a **draft issue**. A draft lives only in the project. It belongs to no repository, so it has no issue number and other people can't reference it with `#`. It can still hold a body, assignees and your project's custom fields.

When the idea is ready, open the item's menu and choose **Convert to issue**, then pick a repository. The item becomes a real issue with a number, it appears in that repository, and it keeps its project field values.

## Insights charts

Select the **Insights** icon at the top right of a project to see charts built from your project data. The default chart is a **burn-up** chart. It draws two lines over time: the total amount of work and the amount that is done. The gap between them is the work that is left. If someone adds work in the middle of a sprint, the total line rises, so scope growth is visible instead of hidden.

You can create your own charts. You choose a layout (for example bar, column, line or stacked area), what goes on the X axis, how to group the data, and whether the Y axis counts items or sums a number field such as Estimate. Which chart types are available can depend on your plan and the project's visibility. Check the current documentation.

## Project templates in organizations

In an organization, many teams often need the same kind of board. An organization can mark a project as a **template** in the project's settings. When someone in the organization creates a new project, the template appears next to GitHub's built-in templates. The new project copies the template's setup, such as its views and custom fields, so every team starts from the same shape. Check the documentation for exactly what is copied. Organizations can also **recommend** templates so they are easy to find. Any project can also be copied with **Make a copy** from its menu.

## Projects vs Projects (classic)

| Projects (classic) | Projects |
|---|---|
| A board of columns and cards | Table, board and roadmap layouts |
| No custom fields | Custom fields, including iterations |
| Simple column automation presets | Built-in workflows and insights charts |
| Usually tied to one repository or organization | Items from many repositories in one project |

GitHub has sunset Projects (classic) and moved existing classic boards to the current Projects experience. Older exam questions may still contrast the two. Check the documentation for the current status on your platform, including GitHub Enterprise Server.

## Worked example

A team tracks bugs on a board with the Status values Todo, In Progress and Done.

1. Auto-add is on for their repository with the filter `is:issue label:bug`.
2. Someone files an issue and adds the `bug` label. It appears in the project.
3. The item added workflow sets its Status to Todo.
4. A developer opens a pull request whose description says `Closes #42`. When it merges, the issue closes.
5. The item closed workflow sets the Status to Done. Nobody dragged the card.
6. Two weeks later, auto-archive removes it from the views. The burn-up chart shows the done line rising.

## Try it

1. On github.com, open your profile, select the **Projects** tab and choose **New project**. Pick the **Board** template, name it `workflow-demo` and select **Create project**.
2. In a repository you own, create an issue titled `Test workflow`.
3. In the project, select **Add item**, type `#`, choose the repository, then the issue.
4. Open **...** > **Workflows** > **Item closed**. Check that it is on and sets Status to Done.
5. Close the issue, return to the board, and see the card in Done.
6. Select **Add item** and type `Draft idea` to create a draft. Open its menu, choose **Convert to issue** and pick your repository.
7. Select the **Insights** icon and read the chart.
8. Clean up: in the project, open **...** > **Settings**, scroll to **Danger zone** and select **Delete this project**. Close or delete the two test issues.

## Exam tips

- "Move items to Done automatically when they close" points to a **built-in workflow**, not to GitHub Actions.
- Auto-add does not add existing items, only new or updated ones that match the filter.
- A **draft issue** exists only in the project until you convert it and choose a repository.
- Sprints map to **iteration fields**; progress over time maps to **insights** charts such as burn-up.
- Projects (classic) is the older, column-only board; it has been sunset in favour of Projects.

## Key terms

- **Built-in workflow**: a project automation that sets fields or adds and archives items when events happen.
- **Auto-add**: a workflow that adds matching new or updated items from a repository.
- **Auto-archive**: a workflow that archives items that match a filter.
- **Iteration field**: a field that splits time into repeating blocks, used for sprints.
- **Draft issue**: a project-only item with no repository or number until converted.
- **Burn-up chart**: a chart of total work and completed work over time.
- **Project template**: an organization project that new projects can copy.
- **Projects (classic)**: the older column-and-card project boards, now sunset.
