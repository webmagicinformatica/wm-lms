# Rapid review: the GH-900 look-alikes

An exam question describes a team that wants to talk through a feature idea. Two options look right: open an issue, or start a discussion. Both live in the repository, both take comments, and both can be labelled. Only one fits the situation.

GH-900 is full of pairs like this. The exam rarely asks you to type a command. It asks you to recognise which feature fits a need. This review puts every common look-alike side by side, grouped by exam domain, with the one question that separates each pair.

## How to separate any pair

For each pair, ask a **deciding question** instead of recalling a definition:

- **Is it actionable work, or conversation?** (issue or discussion)
- **Where does the copy live, and is it linked to the original?** (fork, clone or template)
- **Does the task need compute?** (Codespaces or github.dev)
- **Is the question about a category, a date or a view?** (labels, milestones or projects)

Then read the scenario for the word that answers it: "run the tests", "by the release date", "talk through", "contribute back".

## Introduction to Git and GitHub, and working with repositories

| Feature | Where it lives | Linked to the original? | Use it to |
|---|---|---|---|
| Fork | On GitHub, under your account or organization | Yes, it knows its upstream | Contribute back with a pull request |
| Clone | On your own computer, with the full history | Only through the remote you cloned from | Work locally with Git |
| Template | A new repository on GitHub | No, it starts a fresh history | Start a new project from a set of starting files |

You can clone any repository you can read, including your own fork. Creating a repository from a template copies the files and folders, but not the commit history.

| | Watch | Star |
|---|---|---|
| What it does | Controls which notifications the repository sends you | Sends no notifications |
| Options | Participating and @mentions, All Activity, Ignore, Custom (for example issues or releases) | A bookmark you can sort into lists |
| Use it to | Follow activity | Remember a project or show appreciation |

## Collaboration features

| | Issue | Discussion | Wiki |
|---|---|---|---|
| Holds | Actionable work: bugs, tasks, features | Open conversation: questions, ideas, announcements | Long-lived documentation pages |
| Ends when | Someone closes it | It may never end; in a Q&A category one reply can be marked as the answer | Pages are updated over time |
| Extras | Assignees, labels, milestones, linked pull requests | Categories such as Q&A and Ideas | Pages kept separate from the code |

Discussions and the wiki are turned on in the repository settings, under Features. You can convert an issue into a discussion, and create an issue from a discussion, so a wrong first choice is easy to fix.

| | Public gist | Secret gist |
|---|---|---|
| Listed and searchable | Yes | No |
| Who can open it | Anyone | Anyone who has the link |
| Private? | No | No: secret means unlisted, not private |

Both kinds are Git repositories, with revisions you can view, clone and fork. If something must stay private, use a private repository instead.

## Modern development

| | Codespace | github.dev |
|---|---|---|
| Runs on | A container on a cloud virtual machine | Your browser only |
| Terminal | Yes | No |
| Run, build and test code | Yes | No; edit files and commit |
| How you open it | Code button > Codespaces tab | Press the `.` (period, or full stop) key on a repository page |
| Cost | Usage is billed, with a free monthly allowance for personal accounts; check the current documentation | Free |

If a scenario says run, build, test or terminal, the answer is a codespace. Stop and delete codespaces you no longer need.

## Project management

| Tool | Answers the question | Scope |
|---|---|---|
| Labels | What kind of work is this? (bug, documentation, enhancement) | Issues and pull requests |
| Milestones | What must be done by a date? | Issues and pull requests in one repository, with a due date and a progress bar |
| Projects | How is all our work going? | Table, board and roadmap views with custom fields, with items from many repositories |

Teams often use all three at once. The deciding word in a question is usually a category, a date or a view across repositories.

## Privacy, security and administration

| | Branch protection rule | Ruleset |
|---|---|---|
| How many apply | Only one rule applies to a given branch | Several can apply at once; they layer, and the most restrictive version of each rule wins |
| Targets | Branches | Branches and tags |
| Switch off without deleting | No | Yes, by changing its enforcement status to disabled |
| Where | Settings > Branches | Settings > Rules > Rulesets; also at organization level, depending on plan |

On private repositories, both need a paid plan. Check the current plans page.

| Account | Who or what it is | Plans |
|---|---|---|
| Personal | One person's identity | GitHub Free, GitHub Pro |
| Organization | A shared owner of repositories, with teams and roles for its members | GitHub Free, GitHub Team, GitHub Enterprise |
| Enterprise account | Groups many organizations under one set of policies and billing | GitHub Enterprise |

SAML single sign-on for organizations comes with GitHub Enterprise Cloud. Enterprise Cloud is hosted by GitHub. Enterprise Server is the version a company runs on its own infrastructure.

## Benefits of the GitHub community

The community domain reuses the fork pair. To contribute to a project you don't own, you fork it, change a branch in your fork and open a pull request upstream. A star helps you find the project again, and watching keeps you informed while you contribute.

## Worked example

Scenario: "A team wants to talk through a feature idea before anyone commits to building it. Where should it go?"

1. Deciding question: actionable work or conversation?
2. Nothing is agreed yet, so it is conversation: a **discussion**, for example in an Ideas category.
3. An issue with an enhancement label is too early. A wiki page is for settled documentation. A secret gist is for a snippet.
4. If the idea is accepted, create an issue from the discussion.

## Try it

1. Open your gh900-portfolio repository, or any repository you own.
2. Open the **Watch** menu and read the four levels. Close it without changing anything.
3. Press `.` to open github.dev. Look for a terminal; there is none. Close the tab without committing.
4. Select **Code > Codespaces** and read the options. Don't create a codespace for this exercise.
5. Open **Settings > Branches**, then **Settings > Rules > Rulesets**, and note where each kind of rule lives.
6. Close everything. From memory, write all eight pairs, each with its deciding question, and compare your list with the tables above.
7. Clean up: nothing was created. Check that you made no commit from github.dev.

## Exam tips

- A "secret gist" offered for private sharing is a trap: secret gists are unlisted, not private.
- Run, build, test or terminal point to a codespace; edit and commit in the browser point to github.dev.
- "Contribute back" points to a fork; "start a new project with the same files" points to a template.
- Several rules on the same branch, or protecting tags, point to rulesets rather than branch protection rules.
- SAML single sign-on points to GitHub Enterprise Cloud; a company running GitHub on its own infrastructure points to Enterprise Server.

## Key terms

- **Upstream**: the original repository a fork was created from.
- **Template repository**: a repository whose files and folders can start new repositories with a fresh history.
- **Ruleset**: a named set of rules for branches or tags; several can apply at once.
- **Secret gist**: a gist that is not listed or searchable, but that anyone with the link can open.
- **Enterprise account**: an account that groups many organizations under shared policies and billing.
