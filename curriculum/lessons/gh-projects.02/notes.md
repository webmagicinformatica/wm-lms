# Discussions and wikis

A user opens an issue titled "How do I change the port?". Nothing is broken, and there is nothing to fix. It is a question. When questions, ideas and long how-to notes all land in your issues list, the real work gets buried under them.

GitHub gives every repository two other places for this kind of content:

- **Discussions**, for conversation: questions, ideas, announcements and feedback.
- **The wiki**, for longer reference pages that people browse.

Knowing which one to use keeps your issues list short and actionable, and makes answers easy to find later.

## Issues vs discussions

An **issue** tracks work: a bug to fix, a feature to build, a task with a clear finish line. A **discussion** is a conversation, where there may be no single moment when it is done.

| | Issues | Discussions |
|---|---|---|
| Purpose | Work: bugs, features, tasks | Conversation: questions, ideas, announcements, feedback |
| Finish line | Closed when the work is done, often by a pull request | May never be finished, and that is fine |
| Replies | One flat list of comments | Threaded replies and upvotes |
| Organised by | Labels, assignees, milestones | Categories |

A simple test: if a commit could close it, it is an issue. If it needs talking through first, start a discussion.

## Turning on Discussions and choosing categories

A repository admin turns on Discussions under **Settings > General**, in the **Features** section. GitHub then adds a starter set of categories, which you can rename, remove or extend.

Each category has a **format**:

- **Open-ended discussion**: general talk, ideas and show-and-tell posts, with threaded replies under each comment.
- **Question and answer**: the person who asked, or anyone with the triage role or higher, can mark one reply as the answer. The marked answer is highlighted, so the next person with the same question finds it quickly.
- **Announcement**: only maintainers and admins can start new discussions, but everyone can comment and reply. This suits release news and project updates.
- **Poll**: you ask a question with fixed options, and people vote. This helps when you want quick feedback on a choice.

Upvotes on discussions and comments help the most useful ideas and answers rise to the top.

## Converting between issues and discussions

Content often starts in the wrong place, so GitHub lets you move it:

- **Issue to discussion**: anyone with triage access or higher opens the issue and chooses **Convert to discussion** in the right-hand sidebar, then picks a category. The title, body and comments move into the new discussion.
- **Discussion to issue**: when a conversation turns into real work, open the discussion and choose **Create issue from discussion** in the sidebar. You then track it like any other task.

## Wikis

A wiki is a set of pages attached to a repository, for longer reference material such as setup guides, design notes or a FAQ (frequently asked questions). You find it on the repository's **Wiki** tab, and an admin turns it on under **Settings > General > Features > Wikis**.

- Pages are written in **Markdown**.
- The first page is called **Home**, and you can add as many pages as you need.
- Two special pages change every page: `_Sidebar.md` adds custom navigation and `_Footer.md` adds a footer.
- By default, only people with write access can edit. In a public repository, you can let anyone on GitHub edit by clearing **Restrict editing to collaborators only**.
- Wiki edits are saved directly. There is no pull request and no review step.

### The wiki is its own Git repository

Behind the Wiki tab, every wiki is a separate Git repository. Its address is the repository's address with `.wiki` before `.git`. Create the first page in the browser (Wiki tab > **Create the first page** > **Save page**), and then you can clone it and work on it like any other repository:

```bash
git clone https://github.com/my-org/octo-app.wiki.git
cd octo-app.wiki

echo "# Getting started" > Getting-Started.md
echo "[[Home]] | [[Getting Started]]" > _Sidebar.md

git add Getting-Started.md _Sidebar.md
git commit -m "Add getting started page and sidebar"
git push
```

The file name becomes the page title, with hyphens shown as spaces, so `Getting-Started.md` appears as **Getting Started**. Double square brackets, such as `[[Home]]`, link to another wiki page by its title.

### Where wikis are available

| Plan | Wikis in public repositories | Wikis in private repositories |
|---|---|---|
| GitHub Free (personal and organization) | Yes | No |
| Paid plans such as Pro and Team | Yes | Yes |

Plans change over time, so check the current GitHub documentation for your plan.

## What goes where

- Work with a finish line: an **issue**.
- A question, idea or announcement: a **discussion**.
- Reference pages that people browse: the **wiki**.
- Documentation that needs review: a `docs` folder in the main repository, changed through pull requests.

## Worked example

Imagine a small open-source tool, `octo-app`, maintained by a team of three:

1. A user opens an issue asking how to turn on logging. A maintainer converts it to a discussion in the **Q&A** category, another user replies with the setting, and the author marks that reply as the answer.
2. The team posts each release in an **Announcements** category, where users can reply but not start new threads.
3. Before planning the next version, they run a **poll** on three candidate features.
4. In the discussion, users keep asking for a missing command-line flag. A maintainer uses **Create issue from discussion**, and the request becomes tracked work.
5. The setup guide and a troubleshooting page live in the **wiki**. The reference documentation, which must be reviewed with each code change, stays in the `docs` folder.

## Try it

1. Create a public test repository: **New repository**, Repository name: `discussions-test`, Public, tick **Add a README file**, then **Create repository**.
2. Open **Settings > General**, and in **Features** tick **Discussions** and **Wikis**.
3. Open **Issues > New issue**, Title: `How do I run this locally?`, then submit it.
4. In the issue sidebar, choose **Convert to discussion**, pick the **Q&A** category and confirm.
5. Add a reply to the new discussion, then select **Mark as answer** on it.
6. Open the **Wiki** tab, select **Create the first page**, then **Save page**.
7. In a terminal, clone `https://github.com/<your-username>/discussions-test.wiki.git`, add a page and a `_Sidebar.md` as shown above, and push. Refresh the Wiki tab to see both.
8. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Common mistakes

- Leaving questions open as issues, so the list of real work keeps growing.
- Trying to clone a wiki before its first page exists in the browser.
- Putting documentation that needs review in the wiki, where edits skip pull requests.
- Expecting a wiki on a private repository with a free plan.
- Using an announcement category for questions, where users cannot start threads.

## Key terms

- **Discussion**: a threaded conversation in a repository, organised by category.
- **Category format**: open-ended, question and answer, announcement or poll.
- **Marked answer**: the reply chosen as the answer in a question and answer category.
- **Wiki**: Markdown reference pages stored in a separate `.wiki.git` repository.
- **`_Sidebar.md` / `_Footer.md`**: special wiki pages shown on every page.
