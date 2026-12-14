# Lab: Build a project with custom fields and three views

**Goal**

You plan a two-week mini sprint for `gh900-portfolio` in GitHub Projects. You create a project from the Board layout, add Priority, Estimate and Iteration fields, fill it with issues and draft issues, and save three views: a board, a grouped table and a roadmap.

**Where and cost**

- Environment: the GitHub web UI, in the Projects pages of your personal account.
- Time: about 18 minutes.
- Cost: nothing. GitHub Projects is available on a free personal account, and a free account can complete every step. Some limits depend on your plan; check the current GitHub Projects documentation for exact limits.

**Before you start**

- Sign in with the account that owns `gh900-portfolio`.
- You need at least three **open** issues. Earlier labs may have closed or converted yours, so create three now at `https://github.com/<your-username>/gh900-portfolio/issues` with **New issue** (pick your template or the blank option if a chooser appears). Give each a title and one sentence, then **Create**:
  - `Add a projects section`
  - `Add a contact page`
  - `Fix typos in README`

## Create the project and its fields

1. Click your profile picture > **Your projects**, then **New project**.
2. Under **Start from scratch**, select **Board**. **Project name:** `gh900 mini sprint`. Leave any import option empty and click **Create project**. You see **Todo**, **In Progress** and **Done** columns, the options of the built-in **Status** field, on a tab called **View 1**.
3. Click the **⋯** menu (top right) > **Settings**. Under **Custom fields**, click **+ New field** and create:
   - `Priority`, **Single select**, options `High`, `Medium`, `Low`. **Save**.
   - `Estimate`, **Number**. **Save**.
   - `Iteration`, **Iteration**, **Starts on:** today, **Duration:** `2` weeks. **Save**.
4. Open the **Iteration** field. If you see only one iteration, click **Add iteration** until there are at least two, then **Save changes**.
5. Click the project name to return to the board.

## Add issues and draft issues

6. At the bottom of **Todo**, click **+ Add item**, type `#`, choose `gh900-portfolio` and select **Add a projects section**. Repeat for **Add a contact page** and **Fix typos in README**.
7. Click **+ Add item**, type `Write project notes` and press **Enter**, without `#`. This is a **draft issue**: it exists only in the project. Create a second draft, `Plan the Pages site`.
8. Open the **Plan the Pages site** card and select **Convert to issue** (on the card's **⋯** menu or in the panel). Choose `gh900-portfolio`. The card now shows a repository and an issue number. **Write project notes** stays a draft.
9. Open each card and set every item's **Priority** and **Iteration** (Estimate is optional). For example:

| Item | Priority | Estimate | Iteration |
|---|---|---|---|
| Add a projects section | High | 3 | Iteration 1 |
| Add a contact page | Medium | 2 | Iteration 1 |
| Fix typos in README | Low | 1 | Iteration 1 |
| Plan the Pages site | Medium | 5 | Iteration 2 |
| Write project notes | Low | 1 | Iteration 2 |

10. Drag **Add a projects section** into **In Progress**.

## Save three views

Each view is a tab with its own layout, grouping and filters. GitHub marks a tab with unsaved changes. To keep them, click **Save** next to the tabs, or open the view's menu (the arrow beside its name) > **Save changes**.

11. **Board by Status:** on the **View 1** menu, choose **Rename** and type `Sprint board`. Check that **Column by** is **Status** (the Board default). Save if needed.
12. **Table by Priority:** click **+ New view**. In its menu, choose **Layout: Table**, then **Group by** > **Priority**. Rename it `By priority` and save.
13. **Roadmap by Iteration:** click **+ New view**, choose **Layout: Roadmap**. In the roadmap toolbar, open **Date fields** and select **Iteration**, and set the zoom to **Month**. Rename it `Roadmap` and save.

**Optional CLI fallback** for the project, Priority, Estimate and items (views and the Iteration field are web UI only). On a computer with `gh` signed in:

```bash
gh auth refresh -s project
OWNER="your-username"
REPO="your-username/gh900-portfolio"
gh project create --owner "$OWNER" --title "gh900 mini sprint"
gh project list --owner "$OWNER"
PROJECT=1   # replace with the NUMBER that gh project list shows
gh project field-create "$PROJECT" --owner "$OWNER" --name "Priority" --data-type "SINGLE_SELECT" --single-select-options "High,Medium,Low"
gh project field-create "$PROJECT" --owner "$OWNER" --name "Estimate" --data-type "NUMBER"
gh project item-add "$PROJECT" --owner "$OWNER" --url "https://github.com/$REPO/issues/5"   # a real issue number
gh project item-create "$PROJECT" --owner "$OWNER" --title "Write project notes" --body "Draft for the mini sprint"
```

`item-add` and `item-create` print the new item's ID.

**Check your work**

Reload the project. Three tabs remain, none with unsaved changes: **Sprint board** (columns by Status), **By priority** (table grouped by Priority) and **Roadmap** (using Iteration). **Write project notes** is a draft and **Plan the Pages site** is an issue in `gh900-portfolio`.

**Clean up**

Nothing to delete. Keep the project and its issues: the next lab automates this project.
