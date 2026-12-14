# Lab: Plan the work in an issue and create a linked branch

**Goal**

You start one small piece of work the GitHub flow way: you create a milestone, open an issue with a label, an assignee and that milestone, and create a branch from the issue so the two are linked. The next two labs finish the same piece of work with a pull request.

**Where and cost**

- **Environment:** the GitHub web UI, in your `gh900-portfolio` repository.
- **Time:** about 10 minutes.
- **Cost:** nothing on a free personal account with a public repository.

**Before you start**

- You are signed in to github.com.
- You have the public repository `gh900-portfolio` from the Git fundamentals labs. If you don't, create it now: **+** > **New repository**, **Repository name:** `gh900-portfolio`, **Public**, tick **Add a README file**, **Create repository**.
- Issues are turned on: **Settings > General > Features**, **Issues** ticked.
- Replace `YOUR-USERNAME` with your GitHub username in every step.

## Create a milestone

1. Open `https://github.com/YOUR-USERNAME/gh900-portfolio`. Select the **Issues** tab, then the **Milestones** button next to **Labels**.
2. Select **New milestone** and fill in:
   - **Title:** `Portfolio v1`
   - **Due date:** optional, any date a few weeks from today.
   - **Description:** `First complete version of the portfolio repository.`
3. Select **Create milestone**. `Portfolio v1` shows 0 open and 0 closed items.

## Open the issue

4. Go back to **Issues** and select **New issue**. If GitHub shows a template chooser (from the issue template lab), choose the blank issue option or your template.
5. Fill in:
   - **Title:** `Add a skills section`
   - **Description:**

     ```markdown
     Add a `skills.md` file that lists the skills I am building for the GH-900 exam.

     - [ ] Create skills.md
     - [ ] Link it from the README later
     ```
6. In the right sidebar:
   - **Assignees:** select **Assign yourself**.
   - **Labels:** choose `enhancement`, one of the default labels every new repository gets.
   - **Milestone:** choose `Portfolio v1`.
7. Select **Create** (on some layouts, **Submit new issue**).
8. Note the issue number after the title, for example `#5`. The next labs call it **N**. Issues and pull requests share one number sequence, so N is probably not `1`.

## Create a branch from the issue

9. On the issue page, find **Development** in the right sidebar and select **Create a branch**.
10. Keep the suggested **Branch name**, built from the issue number and title, for example `5-add-a-skills-section`. Keep the **Repository destination** as `gh900-portfolio` and the source as `main`.
11. Under **What's next?**, leave the default and select **Create branch**. GitHub shows commands to check the branch out locally. You don't need them, so close the dialog.
12. **Development** now lists the new branch. A branch created this way is linked to the issue.

**Optional CLI fallback**, from a terminal where `gh` is signed in, such as a codespace opened on `gh900-portfolio`. Replace `N` with your issue number:

```bash
gh api "repos/{owner}/{repo}/milestones" -f title="Portfolio v1"
gh issue create --title "Add a skills section" \
  --body "Add a skills.md file that lists the skills I am building for the GH-900 exam." \
  --label enhancement --milestone "Portfolio v1" --assignee "@me"
gh issue develop N --checkout
```

`gh api` prints the new milestone as JSON, `gh issue create` prints the issue URL, and `gh issue develop` reports the branch it created and checked out.

**Check your work**

- Issue N, `Add a skills section`, is open, assigned to you, labelled `enhancement` and in the `Portfolio v1` milestone.
- Its **Development** section lists a branch such as `5-add-a-skills-section`.

**Clean up**

Nothing to delete. Keep the issue, the milestone and the linked branch: the next lab makes the change on that branch. Note the issue number N.
