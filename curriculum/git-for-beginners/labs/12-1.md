# Capstone lab, part 1: Write the checklist and plan three features

**Goal**

This is the first of five capstone parts. Together they take `my-site` to version 2.0.0 the way a small team would: three features as issues, a branch for each, a tidied history, checked and reviewed pull requests, a planned conflict, and a tagged release that matches the live site. In this part you copy the 12-item pass/fail checklist into an issue and plan the three features with a milestone and your project board.

**Where and cost**

- **Environment:** the GitHub web UI.
- **Time:** about 12 minutes.
- **Cost:** free. Everything fits a free GitHub account. Pages from a public repository is free. Later parts use a Codespace, which counts against your free monthly usage, so stop it whenever you take a break.

**Before you start**

This capstone builds on the earlier labs. Check that these are in place on `my-site`:

- **Ruleset on main** (from the labs on protecting `main`). In **Settings > Rules > Rulesets**, your branch ruleset targets `main` and has: Require a pull request before merging, with 1 required approval; Require review from Code Owners; Block force pushes; Require linear history; and you in the bypass list **For pull requests only**.
- **CODEOWNERS** that makes you the owner of `*.html`.
- **Required site check** (from the GitHub Actions labs). `site-check.yml` is in `.github/workflows/`, and its check is listed under **Require status checks to pass** in the same ruleset.
- **Project board and Pages** (from the planning and publishing labs). You have a user-level project with Board and Roadmap views, and **Settings > Pages** says your site is live at `https://<your-username>.github.io/my-site/`.
- **Squash merging is allowed** in **Settings > General > Pull Requests**.

**About reviews.** GitHub does not let you approve your own pull request. You have three options, and you note which one you used in the checklist:

1. **A classmate or a second account.** Invite them under **Settings > Collaborators > Add people**. After they accept, add their username to `CODEOWNERS` next to yours, for example `*.html @your-username @classmate-username`, and merge that change through a pull request. A code owner review only counts if it comes from someone listed in `CODEOWNERS` who has write access.
2. **Both in turn.** Use a reviewer for some pull requests and the bypass for the rest.
3. **The pull-request-only bypass.** If you work alone, you use your bypass to merge without an approval. You still wait for the site check to pass first.

## Copy the checklist into an issue

1. On github.com, open your `my-site` repository and select the **Issues** tab.
2. Select **New issue**. If GitHub shows the template chooser, select **Blank issue**.
3. Fill in the issue:
   - **Title:** `Capstone v2.0.0 checklist`
   - **Description:** paste the 12-item checklist from the capstone brief:

   ```markdown
   ## Capstone v2.0.0 checklist

   - [ ] 1. This checklist issue exists with all 12 items.
   - [ ] 2. Three feature issues exist, each with a label, the milestone v2.0.0, and a card on the project board.
   - [ ] 3. Each feature was built on its own `feature/` branch.
   - [ ] 4. Every commit on main has a clear, imperative subject line.
   - [ ] 5. One branch was tidied with interactive rebase before its PR (before and after logs attached).
   - [ ] 6. Each PR closes its issue with `Closes #<n>`.
   - [ ] 7. Each PR passed the required site check before merge (run links attached).
   - [ ] 8. Each PR has a code owner review, or used the PR-only bypass (noted per PR).
   - [ ] 9. The planted conflict was resolved, with no conflict markers left and a passing check.
   - [ ] 10. All three PRs were squash-merged and main has a linear history.
   - [ ] 11. Annotated tag v2.0.0 exists and release v2.0.0 has generated notes.
   - [ ] 12. The live Pages site shows version 2.0.0 and matches the merged main.
   ```

4. Select **Create** (on some layouts the button is **Submit new issue**).
5. Write down the issue number, for example `#20`. You come back to this issue in the last part.

## Plan three features

**Create the milestone**

1. In the **Issues** tab, select **Milestones** (next to **Labels**), then **New milestone**.
2. Set **Title** to `v2.0.0` and **Description** to `Projects page, FAQ page and a version number in the footer`. Leave **Due date** empty, or pick a date that suits you.
3. Select **Create milestone**.

**Create the three feature issues**

Create each issue with **Issues > New issue > Blank issue**:

| Title | Description |
|---|---|
| `Add a Projects page` | `Add projects.html and link it from the navigation.` |
| `Show the site version in the footer` | `The footer on index.html should show "Version 2.0.0".` |
| `Add an FAQ page` | `Add faq.html and link it from the navigation.` |

Before you select **Create** on each issue, set the right sidebar: **Labels** `enhancement`, **Milestone** `v2.0.0`, and **Projects** your project. If the auto-add workflow from the planning lab is on, the issue may already be added; check the sidebar after you create it.

**Set them up on the board**

1. Open your project (your profile picture > **Your projects**).
2. On the Board view, confirm that all three issues appear. Drag each one to **Todo**, and set **Priority** if you created that field.

Write down the three issue numbers. The next parts call them `#P` (Projects), `#V` (version) and `#F` (FAQ).

**Check your work**

You are done when the checklist issue exists with all 12 items, and three feature issues exist, each with the `enhancement` label, the milestone `v2.0.0` and a card on your project board.

**Clean up**

Nothing to remove. Keep all four issues, the milestone and your note with the issue numbers: the next part builds the branches.
