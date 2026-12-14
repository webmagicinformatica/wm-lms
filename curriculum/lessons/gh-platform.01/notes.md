# Git vs GitHub, and a tour of github.com

Someone on your team says "just push it to GitHub". Someone else says "it's all in Git". Both sentences sound alike, but they describe two different things. Once you can tell them apart, it is much easier to understand which commands need the internet, where your work actually lives, and what a repository page on github.com is showing you.

## Git and GitHub are not the same thing

**Git** is a version control tool. It runs on your own computer. It records snapshots of your project, called **commits**, in a **repository**. A repository is the project folder plus its full history. Git keeps that history in a hidden `.git` folder inside the project. Because everything is on your machine, Git works offline.

**GitHub** is a website and service that hosts Git repositories online, so a team can reach them from anywhere. On top of that hosting, it adds collaboration features:

- **Issues** to report bugs, suggest ideas and track tasks
- **Pull requests** to propose, review and discuss changes before they are merged
- **Actions** to run automated workflows, such as tests on every change
- A web view of files and history, plus people, permissions and settings

A simple way to remember it: Git is the camera that takes the snapshots. GitHub is the shared album where the team keeps them, comments on them and organises them.

| | Git | GitHub |
|---|---|---|
| What it is | A version control tool | A hosting service and website |
| Where it runs | On your computer | Online |
| Needs the internet | No | Yes |
| Main job | Record commits and history | Share repositories and collaborate |

GitHub is not the only host. GitLab, Bitbucket and Azure Repos (part of Azure DevOps) also host Git repositories, and the same Git commands work with all of them.

## How they work together

1. You edit files and make commits on your own computer. This is pure Git, and it needs no internet.
2. When you are ready to share, you **push** your commits to a repository on GitHub. Push means sending them up.
3. A teammate can **clone** that repository, which copies the whole project and its history onto their computer.
4. Review and discussion happen on GitHub, in pull requests and issues, before changes are merged into the main line of work.

You will practise push, pull and clone when we look at remotes. For now, keep the split in mind: commits on your machine, sharing and teamwork on GitHub.

## A tour of a repository page

Every repository address on github.com has the same shape: the owner's name, a slash, then the repository's name.

```text
https://github.com/my-org/octo-app
                   owner  repository
```

Across the top of the page is a row of tabs:

| Tab | What you find there |
|---|---|
| Code | The files, the README shown below them, and a link to the commit history |
| Issues | Bug reports, ideas and tasks |
| Pull requests | Proposed changes being reviewed and discussed |
| Actions | Automated workflows and their runs |
| Settings | Repository configuration; only visible with enough access, such as owner or admin |

You may also see tabs such as Projects, Wiki, Security and Insights, depending on which features the owner has turned on.

On the Code tab, look at:

- **The README**: the project's front page, shown under the file list
- **The About box** on the right: a short description, the website, topics and the license
- **The green Code button**: ways to clone the repository or download it
- **The commits link**: the full history, newest first

## Stars, watching and forks

Near the repository name are three buttons:

- **Star** works like a bookmark. It saves the project to your starred list and shows the owner you find it useful. A high star count tells you a project is popular; it does not promise the code is well maintained, so check recent commits too.
- **Watch** controls notifications. You can follow all activity, only the threads you take part in or are mentioned in, or ignore the repository completely. There is also a custom option.
- **Fork** makes your own copy of the repository under your account, still linked to the original. It is how you propose changes to a project you cannot write to directly. We go deeper when we look at forks and contributing to open source.

## Profiles

Click the owner's name to reach a profile. A personal profile shows the person's pinned repositories, recent activity and an optional profile README.

## Personal accounts vs organizations

The owner of a repository is one of two kinds of account.

| Personal account | Organization |
|---|---|
| Belongs to one person | A shared space for a company, team or open-source project |
| You sign in with it | Nobody signs in as the organization |
| Owns your own repositories | Members sign in with their own personal accounts and get teams, roles and shared settings |

The address looks the same either way, so click the owner's name to find out which one you are looking at. Free organizations are available; check the current GitHub plans page for what each plan includes.

## Worked example: reading a repository at a glance

Suppose you find `github.com/my-org/octo-app` and want to decide whether to use it.

1. Click `my-org`. The page shows it is an organization, so a group maintains the project, not one person.
2. Read the README on the Code tab to learn what the project does.
3. Check the About box for the license.
4. Open the commits link. A recent latest commit suggests active work.
5. Look at Issues and Pull requests to see whether questions and changes get answers.
6. Open Actions to see whether automated checks run on changes.

In a minute you know who owns it, how active it is, and whether you may use it.

## Try it

You can browse public repositories without an account.

1. Open github.com in your browser.
2. Search for a well-known open-source project you use, such as a programming language or code editor, and open its repository.
3. Click the owner's name. Is it a personal account or an organization?
4. On the Code tab, read the README and find the license in the About box.
5. Click the commits link and open one commit to see what changed.
6. Visit Issues and Pull requests, and switch between Open and Closed.
7. Open the Actions tab if it is visible.
8. If you are signed in, star the repository and open the Watch menu to read its options.
9. Clean up: if you do not want to keep the star, click Starred to remove it, and set Watch back to its earlier option if you changed it.

## Common mistakes

- Thinking you need the internet to commit. Commits are local; only sharing needs a connection.
- Thinking you must use GitHub to use Git. Git works on its own, and other hosts exist.
- Forking a repository you can already write to. A branch is usually enough.
- Treating the star count as proof of quality.
- Looking for the Settings tab on someone else's repository. It only appears with enough access.

## Key terms

- **Git**: a version control tool that runs on your computer.
- **Repository**: a project folder plus its full history.
- **Commit**: a recorded snapshot of the project.
- **GitHub**: a service that hosts Git repositories and adds collaboration.
- **Push / clone**: send commits to a hosted repository / copy a repository and its history to your computer.
- **Star**: bookmark a repository.
- **Watch**: choose which notifications you get from a repository.
- **Fork**: your own linked copy of someone else's repository.
- **Organization**: a shared account whose members sign in with their personal accounts.
