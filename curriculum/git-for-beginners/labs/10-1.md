# Lab: Plan the capstone in a GitHub project

**Goal**

You will create a GitHub project for the capstone with Board and Roadmap views and Priority and Iteration fields, turn on auto-add for `my-site` issues, and add three capstone issues that land on the board.

**Where and cost**

- **Where:** the GitHub web UI. A Codespace is optional, only for the command-line fallback.
- **Time:** about 15 minutes.
- **Cost:** free on a free GitHub account. If you open a Codespace for the fallback, stop it when you finish.

**Before you start**

- You are signed in to GitHub with two-factor authentication turned on.
- You have the `my-site` repository, created from the course template. Keep it **public**: later labs in this section need that for the Community standards page and free Pages.

## Create a project with the right views and fields

1. Select your profile picture in the top-right corner of any GitHub page, then select **Your projects**.
2. Select **New project**. In the dialog, under **Start from scratch**, choose **Board**.
3. Set **Project name** to `my-site capstone`, then select **Create project**. The new project opens with one Board view called **View 1**, with three columns from the built-in **Status** field: **Todo**, **In Progress** and **Done**.
4. Rename the view. Select the small arrow next to **View 1**, choose **Rename**, type `Board` and press Enter.
5. Open the project settings: the **...** menu in the top-right corner of the project, then **Settings**.
6. Add a **Priority** field. Under **Custom fields**, select **+ New field** and enter:
   - **Field name:** `Priority`
   - **Field type:** **Single select**
   - **Options:** `High`, `Medium`, `Low`. Type each option and add it before you type the next one.

   Select **Save**.
7. Add an **Iteration** field. Select **+ New field** again and enter:
   - **Field name:** `Iteration`
   - **Field type:** **Iteration**
   - **Starts on:** today's date
   - **Duration:** `1` week

   Select **Save**. GitHub creates the first iterations, named `Iteration 1`, `Iteration 2` and so on.
8. Go back to the project with the back arrow at the top of the Settings page.
9. Add a Roadmap view. Select **+ New view** to the right of the **Board** tab, then choose **Roadmap**. Rename it to `Roadmap`, as in step 4.
10. In the Roadmap view, open the **Date fields** menu at the top right and choose **Iteration**. Items with an iteration now show as bars on the timeline.
11. Link the project to the repository. Open `my-site`, select the **Projects** tab, select **Link a project**, and choose `my-site capstone`.

New projects are private by default. That is fine. You can change it later in the project **Settings** under **Visibility**.

## Turn on auto-add and create three issues

1. In the project, select **...** in the top-right corner, then **Workflows**.
2. Select **Auto-add to project**, then **Edit**.
3. Under **Filters**, choose the repository `my-site` and set the filter text to `is:issue is:open`.
4. Select **Save and turn on workflow**. A green **On** label appears next to it.

   Auto-add only picks up issues created or updated after you turn it on, which is why you create the issues now. Free plans limit how many auto-add workflows you can have; you only need one.
5. Check that the **Item added to project** workflow is also on. It sets **Status** to **Todo** for new items.
6. Open `my-site` in a new tab, select **Issues**, then **New issue**. If a template chooser appears, choose **Blank issue**.
7. Create the first issue:
   - **Title:** `Add a projects page`
   - **Description:** `Add projects.html with three short project cards and a link to it from the home page.`
   - **Labels** (right sidebar): `enhancement`

   Select **Create**.
8. Repeat for two more issues, both with the `enhancement` label:
   - `Add a navigation bar`: `Add the same navigation bar to every page, with links to Home, About and Projects.`
   - `Add a dark colour theme`: `Add a dark theme using CSS custom properties and the prefers-color-scheme media query.`
9. Return to the project tab and refresh. All three issues appear as cards in the **Todo** column.
10. Select each card's title to open its side panel, and set **Priority** and **Iteration**:
    - Navigation bar: **High**, **Iteration 1**
    - Projects page: **Medium**, **Iteration 1**
    - Dark theme: **Low**, **Iteration 2**
11. Open the **Roadmap** tab. The three issues appear as bars in their iterations.

**Command-line fallback for the issues.** In a Codespace on `my-site` (**Code > Codespaces > Create codespace on main**):

```bash
gh issue create --title "Add a projects page" --body "Add projects.html with three short project cards and a link to it from the home page." --label enhancement
gh issue create --title "Add a navigation bar" --body "Add the same navigation bar to every page, with links to Home, About and Projects." --label enhancement
gh issue create --title "Add a dark colour theme" --body "Add a dark theme using CSS custom properties and the prefers-color-scheme media query." --label enhancement
```

Each command prints the URL of the new issue. The project setup itself is easier in the browser: the GitHub CLI can create single-select fields, but not iteration fields.

**Check your work**

You are done when the **Board** view of `my-site capstone` shows three issues, each with a **Priority** and an **Iteration**, and the **Roadmap** view shows them on the timeline.

**Clean up**

Nothing to remove. Keep the project and the issues: the capstone uses them. If you opened a Codespace, stop it at github.com/codespaces.
