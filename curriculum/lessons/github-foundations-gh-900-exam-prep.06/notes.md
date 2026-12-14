# Issue, discussion, wiki, gist or README: where should this go

A user reports that the export button does nothing. Someone else asks whether the app runs on Windows. A teammate wants to share a ten-line backup script. A new contributor needs a guide to how the project is built. Each of these belongs in a different place on GitHub. If you put them in the wrong place, the work gets lost, the question is never answered, or the guide is hard to find.

The GH-900 exam often describes a situation like these and asks which feature fits. This page gives you a short way to decide.

## Two questions that decide

Ask these two questions about any piece of information.

1. **Is it actionable?** Will someone do a piece of work, and is it finished when that work is done? If yes, it is an **issue**. If it is open-ended, such as a question, an idea or an announcement, it is a **discussion**.
2. **How long should it live, and how big is it?** Documentation that people return to belongs in the **README** or a **wiki**. A small, standalone snippet belongs in a **gist**.

## The five places at a glance

| Place | Best for | Words that point to it in a question |
|---|---|---|
| Issue | Tracked work: bugs, tasks, feature work | track, assign, close, label, milestone |
| Discussion | Questions, ideas, announcements | ask, brainstorm, share, announce, community |
| Wiki | Longer documentation across several pages | guide, handbook, multiple pages |
| Gist | A snippet or a few small files | share a script, a config example, a note |
| README | The front page of the repository | what is this, how to install and run it |

- An **issue** can have labels, assignees and a milestone. It closes when the work is done, often through a pull request.
- A **discussion** lives in a category. Repositories with Discussions get default categories such as Announcements, Ideas and Q&A. In a Q&A category you can mark the reply that answered the question.
- A **wiki** holds longer documentation across several pages, such as an architecture guide or a contributor handbook. It sits beside the code, not inside it: the wiki is its own separate Git repository, and you edit it from the **Wiki** tab.
- A **gist** is a Git repository of its own, so every edit is kept as a revision. It does not need a whole project repository around it.
- The **README** is a file in the repository, versioned with the code. It answers the first questions every visitor has.

## Who can see and edit each one

| Place | Who can see it | Who can change it |
|---|---|---|
| Issue | Anyone who can see the repository | People with triage access or higher can label, assign and close any issue |
| Discussion | Anyone who can see the repository | Participants reply; triage access or higher moderates and converts |
| Wiki | Anyone who can see the repository | People with write access by default; on a public repository the owner can let anyone on GitHub edit |
| Gist | Public gists are listed and searchable; a secret gist is unlisted, but anyone with its link can open it | Only the owner edits; others can comment, star or fork |
| README | Anyone who can see the repository | Changes are commits; others propose edits with a pull request |

Two points catch people out:

- **A secret gist is not private.** It is only unlisted. Never put a password or token in any gist.
- **Wiki availability depends on the plan.** Wikis are available on public repositories with GitHub Free, and on private repositories with paid plans. Check the current plans page for details.

## Converting an issue to a discussion and back

Sometimes something starts in the wrong place.

- **Issue to discussion.** If an issue turns out to be an open question, use **Convert to discussion** in the issue's right sidebar. You pick a discussion category, and the conversation moves with it. You need triage access or higher.
- **Discussion to issue.** When a discussion produces agreed work, use **Create issue from discussion** in the discussion's sidebar. This copies the discussion post into a new issue. It does not convert or delete the discussion: the discussion stays where it is.

## README or wiki

These two are the easiest to mix up.

| README | Wiki |
|---|---|
| One file, the front page | Many linked pages |
| Versioned with the code | Its own separate repository |
| Changed through pull requests | Edited from the Wiki tab |

Because README changes go through pull requests, documentation can be reviewed in the same change as the code it describes. Use the wiki for longer guides that do not change with every release.

## Worked example: five scenarios

Asha maintains `octo-app`. Five things arrive in one morning.

| Scenario | Where it goes | Why |
|---|---|---|
| The export button does nothing | Issue | Actionable: someone will fix it, and it closes when fixed |
| Does this run on Windows? | Discussion (Q&A) | An open question with no single task behind it |
| An architecture guide for new contributors | Wiki | Long-lived and too big for one file |
| A ten-line backup script for a colleague | Gist | A standalone snippet that does not need a repository |
| How to install and run the app | README | The first thing every visitor sees |

Later, the team collects feature ideas in a discussion in the **Ideas** category. Nothing is actionable yet. When an idea is agreed, Asha uses **Create issue from discussion** so the work can be assigned and tracked.

## Try it

1. Open a repository you own, such as `gh900-portfolio`. If Discussions are off, go to **Settings > General > Features** and tick **Discussions**.
2. Go to **Issues > New issue**. Title: `Test: does this run on Windows?` Select **Create**.
3. In the issue's right sidebar, select **Convert to discussion**, choose the **Q&A** category and confirm. You land on the new discussion with the same text.
4. In the discussion's sidebar, select **Create issue from discussion** and create the issue. Notice that the discussion is still there.
5. Clean up: open the test issue and select **Delete issue** at the bottom of the sidebar, then open the discussion and select **Delete discussion**.

## Exam tips

- Look for the deciding word. "Track", "assign" and "close" point to an issue; "ask", "brainstorm" and "announce" point to a discussion.
- A secret gist is unlisted, not private. If a question needs real access control, the answer is a private repository, not a gist.
- README versus wiki: one front-page file versioned with the code, versus many pages in a separate wiki repository.
- Converting an issue to a discussion needs triage access or higher. Creating an issue from a discussion leaves the discussion in place.
- By default only people with write access edit a wiki; on a public repository the owner can open editing to anyone on GitHub.

## Key terms

- **Actionable**: describes work someone will do, which is finished when the work is done.
- **Discussion category**: a group for discussions, such as Q&A, Ideas or Announcements.
- **Secret gist**: a gist that is not listed or searchable, but that anyone with the link can view.
- **Wiki**: multi-page documentation stored in its own Git repository beside the main one.
- **README**: the file shown as the front page of a repository.
- **Triage access**: a repository role that can manage issues and discussions without write access to code.
