# Lab: Automate the project with workflows and insights

**Goal**

You turn on two built-in project workflows: one that adds new repository issues to the project, and one that moves a closed issue to **Done**. You test both, then add an **Items by status** chart in Insights.

**Where and cost**

- Environment: the GitHub Projects UI.
- Time: about 10 minutes.
- Cost: nothing on a free personal account. How many auto-add workflows a project can have, and some insights options, depend on your plan; a free account can complete every step here.

**Before you start**

Continue in the `gh900 mini sprint` project from **Lab: Build a project with custom fields and three views**.

## Turn on the project workflows

1. Click the **⋯** menu in the top-right corner of the project and choose **Workflows**.
2. Select **Item closed**.
   - If it is already on, check that its action sets **Status** to **Done**. New projects usually have it on.
   - If it is off, click **Edit**, set **Status** to **Done**, then **Save and turn on workflow**.
3. Select **Auto-add to project** and click **Edit**. Choose **Repository:** `gh900-portfolio`, keep the default **Filter** `is:issue,pr is:open`, and click **Save and turn on workflow**.
4. Test auto-add. It does not go back for existing issues; it reacts to items created or updated after you turn it on.
   - In a new tab, open `gh900-portfolio` and create an issue called `Check auto-add`.
   - Return to the project and open **Sprint board**. Within a short time, **Check auto-add** appears. Refresh if it does not show at once.

## Close an issue and watch it move to Done

5. On **Sprint board**, click the **Fix typos in README** card. In the side panel, click the issue title or number to open it in the repository.
6. At the bottom of the issue, click **Close issue**. It shows as **Closed**.
7. Return to **Sprint board**. **Fix typos in README** is now in **Done**. You did not drag it: the **Item closed** workflow moved it. Refresh if it has not moved yet.

CLI alternative for step 6, replacing `5` with the issue number:

```bash
gh issue close 5 --repo "your-username/gh900-portfolio"
```

It prints a line confirming the issue is closed.

## Add a status chart in Insights

8. In the top-right corner of the project, click **Insights** (a chart icon). GitHub shows a default chart, usually a burn-up chart.
9. In the left sidebar, click **+ New chart**. Rename it `Items by status` by clicking its name or using its menu.
10. Click **Configure** and set **Layout:** Column, **X-axis:** Status, **Y-axis:** Count of items.
11. Click **Save changes**. The chart shows how many items are in **Todo**, **In Progress** and **Done**.

**Check your work**

- **Fix typos in README** sits in the **Done** column of **Sprint board**, and you did not drag it there.
- The three saved views from the previous lab are still there: **Sprint board**, **By priority** and **Roadmap**.
- **Check auto-add** was added to the project by the auto-add workflow.
- Insights shows an **Items by status** chart.

**Clean up**

Nothing needs to be deleted. Keep the project as part of your portfolio if you like. If you no longer need it, close it: **⋯** > **Settings**, scroll to the **Danger zone**, click **Close this project** and confirm.

Closing a project hides it from your list of open projects but keeps its data, and you can reopen it from the closed projects list. The issues stay in `gh900-portfolio` either way.
