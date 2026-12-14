# Issues: labels, assignees, milestones and templates

A teammate opens an issue titled "page broken" with no description. Which page? Broken how? Who will fix it, and by when? You spend more time asking questions than fixing anything. GitHub issues help a team only when they are written and organised well.

## What an issue is

An issue is a tracked item in a repository: a bug report, a feature request, a task or a question. Each issue has a title, a description written in Markdown, comments, and a state: open or closed. Issues live on the **Issues** tab, and each one gets a number, such as #12, that you can reference from anywhere in the repository.

## What makes a good issue

A good issue lets someone start work without asking you anything.

- **A specific title.** Not "It's broken" but "Contact form shows an error on submit".
- **Steps to reproduce**, then the **expected** result and the **actual** result.
- **The environment**: browser, operating system or version, where it matters.
- **One problem per issue**, so each one can be closed on its own.
- **Search first**, so you don't open a duplicate.

## Labels, assignees and milestones

| Tool | What it answers | Example |
|---|---|---|
| Labels | What kind of work is this? | `bug`, `documentation`, `good first issue` |
| Assignees | Who is working on it? | You, or someone with access to the repository |
| Milestones | Which goal does it belong to? | `v1.0`, with an optional due date |

New repositories come with a default set of labels, such as `bug`, `documentation`, `enhancement`, `good first issue` and `help wanted`. You can edit them or add your own on the **Issues > Labels** page. Keep the set small and use it consistently.

An issue can have more than one assignee. A milestone groups issues and pull requests toward a goal such as a release. It can have a description and a due date, and GitHub shows its progress as the share of its items that are closed.

Together, these make the issue list searchable. The filter `label:bug is:open` shows every open bug in one view.

## Issue templates and issue forms

Templates make good issues the default. They live in the `.github/ISSUE_TEMPLATE` folder on the default branch. When someone clicks **New issue**, GitHub shows a template chooser.

| Markdown template | Issue form |
|---|---|
| A `.md` file | A `.yml` file |
| Pre-filled text the reporter edits | Text fields, dropdowns and checkboxes |
| Headings are easy to delete or ignore | Fields can be marked as required |

A Markdown template starts with YAML front matter, then the text to pre-fill. You can also build Markdown templates in the browser from **Settings > General > Features > Issues > Set up templates**.

A `config.yml` file in the same folder controls the chooser. It can turn off blank issues and add contact links, for example to send questions to a help page:

```yaml
blank_issues_enabled: false
contact_links:
  - name: Ask a question
    url: https://example.com/help
    about: Please ask questions here, not in issues.
```

## Worked example: a bug report form

Save this as `.github/ISSUE_TEMPLATE/bug_report.yml`:

```yaml
name: Bug report
description: Report something that is not working
title: "[Bug]: "
labels: ["bug"]

body:
  - type: textarea
    attributes:
      label: What happened?
    validations:
      required: true
  - type: dropdown
    attributes:
      label: Browser
      options: [Chrome, Firefox, Safari, Other]
```

- The top part names the template and describes it in the chooser. `title` pre-fills the issue title, and `labels` adds the `bug` label to every issue created from the form.
- `body` lists the fields. The textarea asks what happened, and `required: true` means the form cannot be submitted without it. The dropdown asks for the browser, so you never have to ask in a comment.

Commit the file to the default branch, click **New issue**, and **Bug report** appears in the chooser.

## Closing issues automatically

In a pull request description, write a closing keyword and the issue number, such as `Closes #12`. The keywords are `close`, `closes`, `closed`, `fix`, `fixes`, `fixed`, `resolve`, `resolves` and `resolved`.

When the pull request is merged into the **default branch**, GitHub closes the issue and links the two, so anyone can see what fixed it. A merge into any other branch does not close anything.

- The same keywords work in a commit message once the commit reaches the default branch.
- Each issue needs its own keyword: `Closes #10, closes #12`.
- For an issue in another repository, use the full reference: `Closes my-org/octo-app#12`.

You can create a branch for an issue from the **Development** section of the issue's sidebar.

## Sub-issues and issue types

For larger work, you can add **sub-issues** to a parent issue, and the parent shows progress as its sub-issues close. Organizations can define **issue types**, such as Bug, Feature and Task. Availability depends on your account and plan, so check the current documentation.

## Pinning, locking and transferring

These options are in the issue's sidebar.

- **Pin** a few important issues so they appear at the top of the issue list.
- **Lock** a conversation that is off topic or too heated. People with write access can still comment.
- **Transfer** an issue opened in the wrong repository. You need write access to both repositories, and the comments move with the issue. Check the documentation for what else carries over.

## Try it

1. Create a practice repository: **+ > New repository**, Name: `issues-practice`, Public, tick **Add a README file**, **Create repository**.
2. Open **Issues > Labels** and look at the defaults. Click **New label**, Name: `priority: high`, **Create label**.
3. Open **Issues > Milestones > New milestone**, Title: `v1.0`, **Create milestone**.
4. On the **Code** tab, choose **Add file > Create new file**. Name it `.github/ISSUE_TEMPLATE/bug_report.yml`, paste the form above and commit to `main`.
5. Click **Issues > New issue**, choose **Bug report**, fill in the form and create the issue. In the sidebar, set yourself as assignee, add `priority: high` and the `v1.0` milestone.
6. In the sidebar under **Development**, click **Create a branch** and accept the defaults.
7. On that branch, edit `README.md` and commit to the branch.
8. Open a pull request into `main` with `Closes #1` (use your issue number) in the description, then **Merge pull request > Confirm merge**.
9. Open the issue: it is closed and linked to the pull request, and the milestone shows progress.
10. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Writing `Closes #10, #12` and expecting both issues to close. Each needs its own keyword.
- Expecting a keyword to close an issue when the pull request targets a branch other than the default branch.
- Saving templates in the wrong folder, or only on a feature branch, so the chooser never shows them.
- Putting several problems in one issue, so it can never be closed cleanly.
- Creating many overlapping labels that nobody applies consistently.

## Key terms

- **Issue**: a tracked item (bug, feature, task or question) with a number and an open or closed state.
- **Label**: a coloured tag used to classify and filter issues.
- **Assignee**: the person or people working on an issue.
- **Milestone**: a group of issues and pull requests toward a goal, with optional due date and progress.
- **Issue form**: a YAML template that GitHub shows as a web form with fields.
- **Closing keyword**: a word such as `Closes` or `Fixes` that closes an issue on merge to the default branch.
- **Sub-issue**: a child issue under a parent issue.
