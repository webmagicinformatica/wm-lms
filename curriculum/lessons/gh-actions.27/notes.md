# Starter workflows and organization templates

Every time a team creates a new repository, someone needs a CI workflow for it. Often they copy the file from an older repo, along with its outdated action versions and old mistakes. Workflow templates fix that. Your organization publishes an approved starting point, and anyone creating a workflow picks it from a list.

## What a workflow template is

Open the **Actions** tab in a repository and choose **New workflow**. GitHub shows a list of ready-made workflows. These are **workflow templates**. You will also see them called **starter workflows**, which is the older name. GitHub's own templates come from the public repository `actions/starter-workflows`.

An organization can add its own templates to this list. Members see them in a section for the organization, next to GitHub's templates.

Choosing a template **copies** its YAML into a new file under `.github/workflows/` in the repository. You can edit it before you commit. After the commit, the file belongs to that repository, and nothing links it back to the template.

## Where organization templates live

Organization templates live in one special repository. It is owned by the organization and named `.github`. The same repository can also hold default community health files, such as a default `CONTRIBUTING.md`.

- At the root of `.github`, create a folder named `workflow-templates`. This is not the `.github/workflows/` folder that normal workflows use.
- Each template is a pair of files with the same base name:
  - the workflow file, for example `workflow-templates/node-ci.yml`
  - a metadata file, for example `workflow-templates/node-ci.properties.json`
- People with write access to the `.github` repository can create and change templates. Organization members who can create workflows can then use them.

### The metadata file

| Field | Required | What it does |
|---|---|---|
| `name` | Yes | The title shown in the template list |
| `description` | Yes | The short line shown under the title |
| `iconName` | No | An SVG file in `workflow-templates/` (named without `.svg`), or an Octicon written as `octicon <name>` |
| `categories` | No | Where the template is listed, for example under a language |
| `filePatterns` | No | Regular expressions. If a file in the repository root matches, GitHub can suggest the template |

### The `$default-branch` placeholder

Inside the template YAML you can write `$default-branch`. When someone uses the template, GitHub replaces it with that repository's default branch. One template then works for repos that use `main` and for repos that use another name.

## Who can see and use templates

- If the `.github` repository is **public**, anyone can read the templates. Keep secrets, internal hostnames and private details out of them.
- If it is **private**, only people who can access it see the templates. This is how you share internal templates with organization members without publishing them.
- Whether organization templates can create workflows in private or internal repositories depends on your GitHub plan, and this has changed over time. Check the current GitHub documentation on creating workflow templates for your organization.

## Templates and reusable workflows

A template is **copied once**. A reusable workflow is **called on every run**. So when you edit a template, existing repositories keep their old copy. When you edit a reusable workflow, every caller that points at the changed ref gets the change.

A common pattern uses both: a short template whose only job calls a central reusable workflow. New repositories start correctly, and the real logic stays in one place.

## Worked example

The organization `my-org` wants every Node.js repository to start with the same CI. In the `my-org/.github` repository it adds two files.

`workflow-templates/node-ci.yml`:

```yaml
name: Node.js CI

on:
  push:
    branches: [ $default-branch ]
  pull_request:
    branches: [ $default-branch ]

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: lts/*
          cache: npm
      - run: npm ci
      - run: npm test
```

`workflow-templates/node-ci.properties.json`:

```json
{
  "name": "My Org Node.js CI",
  "description": "Install and test a Node.js project the my-org way.",
  "iconName": "octicon package",
  "categories": ["JavaScript"],
  "filePatterns": ["package.json$"]
}
```

A member opens **Actions > New workflow** in a repository with a `package.json` at its root. "My Org Node.js CI" appears in the organization's section. They select **Configure**, the editor opens with `$default-branch` already replaced by the repository's default branch, and they commit.

## Try it

Use an organization you own; a free organization is enough, and nothing here costs money. Use public repositories, because on some plans organization templates only work for public repositories.

1. On your organization's page, open **Repositories > New repository**. Owner: your organization. Repository name: `.github`. Visibility: **Public**. Select **Create repository**. If the repository already exists, use it.
2. In `.github`, select **Add file > Create new file**. Name: `workflow-templates/node-ci.yml`. Paste the YAML from the worked example and select **Commit changes**.
3. Create a second file the same way. Name: `workflow-templates/node-ci.properties.json`. Paste the JSON and commit.
4. Create a public repository in the organization named `template-test`, and tick **Add a README file**. Then add a file named `package.json` containing `{ "name": "template-test", "version": "1.0.0" }`.
5. In `template-test`, open the **Actions** tab. Find your organization's section, or search for `My Org Node.js CI`. Select **Configure**.
6. Check that the `branches:` lines show your default branch instead of `$default-branch`. Select **Commit changes**. The run fails because the repository has no lock file or tests. That is expected; the point is the template.
7. In `.github`, edit `workflow-templates/node-ci.yml`, change the first line to `name: Node.js CI v2` and commit. Open `.github/workflows/node-ci.yml` in `template-test`: it still says `Node.js CI`, because it is a copy.
8. Clean up: in `template-test`, open **Settings > General**, scroll to **Danger Zone** and select **Delete this repository**. If you created `.github` only for this exercise, delete it the same way. Otherwise delete the two files in `workflow-templates/`.

## Exam tips

- Organization templates go in `workflow-templates/` at the root of the organization's `.github` repository, not in `.github/workflows/`.
- Every template YAML needs a metadata file with the same base name ending in `.properties.json`. Only `name` and `description` are required.
- `$default-branch` is replaced with the repository's default branch when the template is used.
- A template is a copy. Editing it never changes workflows already created from it; use a reusable workflow when one change must reach many repositories.
- Write access to `.github` lets you publish templates; the visibility of `.github` decides who can see them.

## Key terms

- **Workflow template (starter workflow):** a ready-made workflow offered under **New workflow** and copied into the repository when chosen.
- **`.github` repository:** an organization repository that holds shared defaults, including `workflow-templates/`.
- **Metadata file:** the `<name>.properties.json` file that describes a template.
- **`$default-branch`:** a placeholder replaced with the repository's default branch.
- **`filePatterns`:** regular expressions that let GitHub suggest a template when a matching file exists in the repository root.
