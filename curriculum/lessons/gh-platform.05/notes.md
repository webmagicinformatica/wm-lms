# Markdown on GitHub: READMEs, issues and comments

You open a repository you have never seen before. The first thing you read is its README file, and within a few seconds you decide whether the project makes sense to you. That page is written in Markdown. Every issue, pull request, comment and discussion on GitHub uses the same Markdown. If you learn it once, your writing is clear everywhere on the platform.

## What Markdown is and why it matters

Markdown is plain text with a few symbols that carry meaning. For example, a hash sign starts a heading and two asterisks make text bold. GitHub reads those symbols and **renders** the text, which means it displays real headings, lists, links and tables.

GitHub uses its own variant, called **GitHub Flavored Markdown** (GFM). It adds tables, task lists, and automatic links to issues and people.

Why this matters:

- The raw file stays readable, even without rendering.
- Plain text gives clean diffs in Git, so changes to your docs are easy to review.
- The syntax is the same in a README, an issue, a pull request, a comment and a discussion.

## The building blocks

- **Headings**: `#` for the largest, down to `######` for the smallest. Put a space after the hashes.
- **Emphasis**: `**bold**`, `_italic_` and `` `inline code` ``.
- **Lists**: start a line with `-` for bullets, or `1.` for numbered steps. Indent a line under its parent item to nest it.
- **Links**: the text in square brackets, then the address in round brackets: `[Docs](https://example.com/docs)`. Inside a repository, a relative link such as `[Setup guide](docs/setup.md)` keeps working on every branch.
- **Images**: the Markdown image syntax is the link syntax with an exclamation mark in front. If you need to set the width, an HTML image tag also works:

```html
<img src="docs/screenshot.png" alt="Home page of the app" width="400">
```

Always write useful alt text. It describes the image for people using screen readers.

One habit prevents most rendering surprises: **leave a blank line** between a paragraph and the list, table or code block that follows it.

## Code blocks with syntax highlighting

For more than a few words of code, use a **fenced code block**: three backticks on the line above and three on the line below. Put a language name after the opening backticks, such as `bash`, `python`, `yaml` or `json`, and GitHub colours the syntax.

````markdown
```bash
git clone https://github.com/my-org/octo-app.git
```
````

## Tables and task lists

Tables use pipe characters between columns and a row of dashes under the header. Colons in the dashes row set the alignment: `:---` for left, `:---:` for centre and `---:` for right.

```markdown
| Feature | State   |
| :------ | :-----: |
| Search  | Done    |
| Maps    | Planned |
```

A **task list** is a list item with square brackets. A space inside means open, and an `x` means done:

```markdown
- [x] Add search
- [ ] Add maps
```

In an issue or pull request description, these render as checkboxes, and anyone who can edit the description can tick a box with a click. GitHub updates the text for you.

## Mentions and references

These work in conversations: issues, pull requests, comments and discussions.

- `@username` mentions a person and notifies them.
- `@my-org/docs-team` mentions a whole team in an organization.
- `#12` links to issue or pull request number 12 in the same repository.
- `my-org/octo-api#4` links to issue or pull request 4 in another repository.
- A commit hash is turned into a link to that commit.

When you reference an issue, the referenced issue also shows a note in its timeline, so people can follow the trail in both directions. Text inside code spans and code blocks is never turned into a link.

## Alerts

An alert makes an important note stand out with a coloured icon. It is a blockquote (lines starting with `>`) whose first line is the alert type in capitals inside square brackets, with an exclamation mark directly before the type and no spaces. The message goes on the following `>` lines. There are five types: **NOTE**, **TIP**, **IMPORTANT**, **WARNING** and **CAUTION**. Use them sparingly; if everything is an alert, nothing stands out. GitHub's "Basic writing and formatting syntax" page in the documentation shows the exact example.

## Where READMEs display

| Location | Where it shows |
|---|---|
| `README.md` in `.github`, the repository root or `docs` | The repository home page. If there is more than one, GitHub picks `.github` first, then the root, then `docs` |
| A README in any other folder | When you browse that folder |
| A public repository with exactly your username as its name, with a README at its root | The top of your profile page (a **profile README**) |
| `profile/README.md` in an organization's public `.github` repository | The organization's profile page |

GitHub also builds an outline from your headings, so clear headings make a long README easy to navigate.

## Previewing as you write

- In the GitHub web editor, switch to the **Preview** tab.
- In an issue or comment box, switch between **Write** and **Preview**.
- In VS Code, open the Markdown preview with `Ctrl+Shift+V` (`Cmd+Shift+V` on macOS).

Write a little, check the preview, then write a little more.

## Worked example

A short README for an example app called `octo-app`:

````markdown
# octo-app
A small web app that shows the weather for a city.
## Getting started
```bash
git clone https://github.com/my-org/octo-app.git
```

## Status
| Feature | State   |
| ------- | ------- |
| Search  | Done    |
| Maps    | Planned |

## Roadmap
- [x] Add search
- [ ] Add maps
````

In the preview you see a title, one sentence, a highlighted shell command, a table with a bold header row and two checkboxes. In a README file the checkboxes are only a display. In an issue description, the same list becomes boxes you can tick.

A comment on an issue might look like this:

```markdown
Thanks @your-teammate. This looks related to #12 and to my-org/octo-api#4.

- [x] Reproduced on Linux
- [ ] Check on Windows
```

## Try it

1. On GitHub, choose **+ > New repository**. Name: `markdown-practice`. Visibility: **Public**. Tick **Add a README file**, then select **Create repository**.
2. Open `README.md` and select the pencil icon (**Edit this file**).
3. Add a heading, a short bullet list, a fenced code block marked `bash`, a small table and a task list.
4. Switch to the **Preview** tab. If something looks wrong, check for a missing blank line or a missing space after a hash sign.
5. Select **Commit changes** and commit to `main`.
6. Open the **Issues** tab and create an issue titled `First issue` with a task list in the description.
7. Create a second issue whose description says `Related to #1`. Open the first issue and find the reference in its timeline. Tick one box in its task list.
8. Clean up: open **Settings > General**, scroll to **Danger Zone**, select **Delete this repository** and confirm.

## Common mistakes

- **No blank line before a list, table or code block**, so it renders as part of the paragraph.
- **No space after the hashes**: `#Title` is not a heading.
- **No language on a code block**, so there is no syntax highlighting.
- **Absolute links to one branch** for files in the same repository. Use relative links instead.
- **Short references in a README file.** Mentions and `#12` references are designed for conversations. In a README, write a full link.
- **Mentioning people casually.** Every mention sends a notification.

## Key terms

- **Markdown**: plain text with symbols that are rendered as formatted text.
- **GitHub Flavored Markdown (GFM)**: GitHub's variant of Markdown, with tables, task lists and autolinks.
- **Fenced code block**: code between two lines of three backticks, optionally with a language name.
- **Task list**: list items with checkboxes, written as `- [ ]` and `- [x]`.
- **Mention**: `@username` or `@org/team`, which notifies people.
- **Alert**: a blockquote styled as NOTE, TIP, IMPORTANT, WARNING or CAUTION.
- **Profile README**: a README in a public repository named after your username, shown on your profile.
