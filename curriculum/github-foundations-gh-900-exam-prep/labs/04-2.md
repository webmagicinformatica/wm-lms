# Lab: Add a contributing guide and an issue template

**Goal**

You add the community health files that tell people how to help: a contributing guide and a feature request issue template. Then you read the **Insights** tab to see your contributors graph and the Community standards checklist go green.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** nothing on a free personal account.

**Before you start**

Continue in `gh900-portfolio` from **Lab: Describe, license and template your repository**. Replace `your-username` with your GitHub username.

## Add a contributing guide

1. Select the **Insights** tab, then **Community standards** in the left menu. You see a checklist of recommended files. Some show a green tick, others an **Add** button.
2. In the **Contributing** row, select **Add**. The editor opens with `CONTRIBUTING.md` filled in. If there is no **Add** button, use **Code** > **Add file** > **Create new file** and type the name yourself.
3. Paste this content:

   ```markdown
   # Contributing to gh900-portfolio

   Thank you for your interest in this repository. It is my study portfolio for the GitHub Foundations exam.

   ## How to suggest a change

   1. Open an issue that describes the change.
   2. Fork the repository and create a branch for your change.
   3. Open a pull request that links the issue.

   ## Style

   - Write in plain English.
   - Keep one topic per pull request.
   ```

4. Select **Commit changes...**, enter `Add contributing guide`, select **Commit directly to the main branch**, then **Commit changes**.

## Add an issue template

5. Select **Settings**. On the **General** page, scroll to **Features**.
6. Make sure **Issues** is selected, then select **Set up templates**.
7. Open **Add template: select** and choose **Feature request**. Select **Preview and edit** if you want to read its fields. The defaults are fine.
8. Select **Propose changes**. Enter `Add feature request issue template`, select **Commit directly to the main branch**, and **Commit changes**. The template is saved as `.github/ISSUE_TEMPLATE/feature_request.md`.

Fallback if the template builder does not appear: add an issue form. Select **Code** > **Add file** > **Create new file**, type `.github/ISSUE_TEMPLATE/feature_request.yml` (each `/` creates a folder), paste this and commit it to `main`:

```yaml
name: Feature request
description: Suggest an idea for this portfolio
title: "[Feature]: "
labels: ["enhancement"]
body:
  - type: markdown
    attributes:
      value: Thanks for taking the time to suggest an improvement.
  - type: textarea
    id: idea
    attributes:
      label: What would you like to see?
      description: Describe the change and why it helps.
    validations:
      required: true
```

9. Check it as a visitor: select **Issues** > **New issue**. A template chooser lists **Feature request**. Close the page without creating an issue.

## Read the Insights tab

10. Select **Insights** > **Contributors**. You see a commit graph with you as the contributor. If GitHub says it is still crunching the data, wait a minute and refresh. Commits count toward your graph only when the commit email is linked to your account.
11. Select **Community standards** and read down the checklist:
    - **README**, **License**, **Contributing** and **Issue templates** now show green ticks.
    - **Description** also shows a tick, from the About panel.
    - **Code of conduct**, **Security policy** and **Pull request template** may still show **Add**. That is expected. You add a security policy when you lock down the repository.

**Check your work**

**Insights > Community standards** shows **README**, **License**, **Contributing** and **Issue templates** as done, and **New issue** offers the **Feature request** template.

**Clean up**

Nothing to delete. Keep `CONTRIBUTING.md` and the issue template: later labs use them.
