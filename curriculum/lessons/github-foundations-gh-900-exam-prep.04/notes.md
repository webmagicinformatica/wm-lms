# Navigating a repository: files, history, blame and search

A teammate tells you the login page broke and the cause is "somewhere in the auth code". The repository has hundreds of files and thousands of commits. You need to find the right file, the right line, the change that touched it and the reason for that change. GitHub gives you tools for each of these steps, all in the browser.

## Why navigation matters

Most of your time in a repository is spent reading, not writing. Good navigation helps you:

- find a file without clicking through every folder
- see how a file changed over time and who changed it
- share an exact piece of code with someone else
- understand what a project is before you read any code

The GH-900 exam tests whether you know these features exist and where they live in the GitHub UI.

## The file view, raw view and history

When you click a file in a repository, you get the **file view**. Code appears with line numbers and syntax colouring. Markdown files, such as a README, are rendered as formatted text, with a toggle to switch between the rendered preview and the source code.

Above the file you will find a few buttons:

- **Raw** opens the plain file with nothing added: no line numbers, no colours, no GitHub page around it. This is useful when you want to download the file or read it from a script. Raw links look like `https://raw.githubusercontent.com/my-org/octo-app/main/src/login.js`.
- **History** lists every commit that changed this one file, newest first. Click a commit to see exactly what it added and removed.
- **Blame** shows the file again, with the last commit for each line beside it.

For the history of the whole branch, use the commits link on the repository's main page.

## Blame: who changed this line, and why

The word "blame" sounds harsh, but the goal is context. Blame shows, for each line, the last commit that changed it, who made that commit and when.

A typical path looks like this:

1. Open the file and switch to **Blame**.
2. Find the line that looks wrong and read the commit beside it.
3. Click the commit to see the full change: every file and line it touched, and its message.
4. If the change came through a pull request, the commit page links to it, so you can read the review and the discussion behind it.

Blame only shows the **last** change to each line. If that change was a small formatting fix, use the option to view blame before that commit, and keep stepping back until you reach the change that matters.

| | History | Blame |
|---|---|---|
| What you see | A list of commits | The file, with a commit beside each line |
| Coverage | Every commit that changed the file | The last commit that changed each line |
| Question it answers | How did this file evolve? | Why is this line here? |

## Permalinks to specific lines

To point someone at specific lines, click a line number in the file view. Hold Shift and click a second line number to select a range. The address now ends with something like `#L40-L45`.

There is a catch. If the address contains a branch name such as `main`, it shows whatever is on that branch **now**. When someone edits the file, the lines move and your link shows different code.

A **permalink** fixes this. It replaces the branch name with a commit ID (a SHA), so it always shows the exact code you saw. You can create one by pressing `y` on the file page, or by opening the menu next to the selected line and choosing **Copy permalink**.

## The file finder and keyboard shortcuts

Clicking through folders is slow. GitHub has keyboard shortcuts for most common jobs. Press `?` on any page to see the shortcuts that work on that page, so you never need to memorise the full list.

| Key | What it does |
|---|---|
| `t` | Opens the file finder; type part of a file name and press Enter |
| `?` | Shows the keyboard shortcuts for the current page |
| `y` | Turns the current file address into a permalink |
| `/` or `s` | Moves the cursor to the search bar |
| `.` | Opens the repository in the github.dev web editor |

## Code search basics

When you know a function name but not the file, use **code search**. Click the search bar at the top of any page, or press `/`. When you are inside a repository, the search bar suggests limiting the search to that repository.

Qualifiers narrow the results:

- `repo:owner/name` searches one repository
- `org:name` searches every repository in an organization
- `path:` limits the search to a folder or file path
- `language:` keeps only files in one language
- quotes match exact text

You need to be signed in to use code search, and it searches the default branch of a repository. Check the GitHub code search documentation for the full list of qualifiers and the current limits.

## The About panel

Before you open any file, look at the **About** panel on the right side of the repository's main page. It tells you what the project is:

- a short **description**
- a **website** link, often the project's documentation or home page
- **topics**, short tags such as `python` or `devops`; click a topic to find other public repositories with the same tag

The repository owner edits these with the gear icon next to **About**. Other people need a suitable repository role; check the repository roles documentation for the details.

## Worked example

You are investigating a token check in `my-org/octo-app`.

1. Press `/` and search for the function:

```text
repo:my-org/octo-app path:src/ "validateToken"
```

2. The result points to `src/login.js`. Open it, switch to **Blame**, and see that line 40 was changed in a recent commit.
3. Click the commit, read the change, and follow the link to its pull request.
4. Select lines 40 to 45 and copy a permalink to share:

```text
https://github.com/my-org/octo-app/blob/4e1c2b7a9f3d5e6081a2b3c4d5e6f7a8b9c0d1e2/src/login.js#L40-L45
```

Compare it with the branch link, which can drift:

```text
https://github.com/my-org/octo-app/blob/main/src/login.js#L40-L45
```

## Try it

1. Open any public open source repository you use, and read its **About** panel.
2. Press `?` to see the shortcuts, then press `t` and open a file by typing part of its name.
3. Click **Raw**, then go back and click **History**. Open one commit and read the change.
4. Switch to **Blame**, pick a line and follow its commit to the pull request if there is one.
5. Select a range of lines, press `y` and compare the address with the branch address.
6. Press `/` and run a code search with the `repo:` qualifier and a quoted word.
7. In your `gh900-portfolio` repository, click the gear icon next to **About** and add a description and one topic.
8. Clean up: nothing else was created. Keep the description and topic, because the repository lab builds on them.

## Exam tips

- A permalink contains a commit ID, so it keeps pointing at the same code. A link with a branch name can show different lines later.
- Blame shows the last commit for each line; History lists every commit that changed the file.
- Press `?` for the shortcut list and `t` for the file finder.
- The description, website and topics are set in the About panel, and topics help people discover a repository.
- Code search qualifiers such as `repo:`, `org:`, `path:` and `language:` narrow results; code search covers the default branch.

## Key terms

- **File view**: the GitHub page that shows one file with line numbers, colouring or rendered Markdown.
- **Raw view**: the plain file content with nothing added.
- **History**: the list of commits that changed a file.
- **Blame**: a view of a file with the last commit for each line.
- **Permalink**: a link that uses a commit ID instead of a branch name.
- **File finder**: a search box for file names, opened with `t`.
- **Code search**: search across code, narrowed with qualifiers.
- **Topics**: short tags in the About panel that group related repositories.
