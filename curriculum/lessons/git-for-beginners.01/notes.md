# Welcome: what you will build, and how this course works

You have probably saved a file as `final.html`, then `final-2.html`, then `final-really.html`. Then a teammate edits their own copy, and nobody knows which version is current or what changed. Git and GitHub exist to solve exactly this problem.

These notes explain what you will build, how Git differs from GitHub, the path you will follow, and how the labs and quizzes work.

## What you will build

Every idea is applied to one small project: a static website in a repository called `my-site`. A **repository** is a project folder whose full history Git tracks. You create `my-site` from the course template repository, so everyone starts from the same files.

The project grows step by step:

- You make a **first commit** on your own machine or in a Codespace. A commit is a saved snapshot of your files.
- You push it to GitHub and plan work with **issues**.
- Changes arrive through **pull requests**, so each one is reviewed before it joins the main branch.
- The main branch is **protected**, so nobody can push to it directly.
- A **CI check** (continuous integration, an automatic test) runs on every pull request.
- Versions are tagged as **releases**, and the site is live on **GitHub Pages**.

## Git and GitHub: two different things

These two names come up all the time, so separate them now.

| Git | GitHub |
|---|---|
| A tool that runs on your computer | A service on the web |
| Records snapshots (commits) and history | Hosts Git repositories online |
| Works offline, no website needed | Adds issues, pull requests and reviews |
| Keeps the full history on your machine | Adds automation (GitHub Actions) and websites (GitHub Pages) |

Other services, such as GitLab, Bitbucket and Azure Repos, also host Git repositories. The Git skills you learn work with all of them. Committing, viewing history and creating branches need only Git. Reviewing a teammate's pull request needs a hosting service such as GitHub.

## The path, topic by topic

The path follows the project from start to finish:

1. **Getting set up**: accounts, installing and configuring Git, and just enough terminal.
2. **Git basics**: staging changes, writing good commits and reading history.
3. **Branches and merging**: working on several ideas at once and resolving conflicts.
4. **Working with GitHub**: authentication, remotes, push, pull and repository settings.
5. **Collaborating**: issues, pull requests, reviews, merge methods and forks.
6. **Rewriting history safely**: interactive rebase, force-pushing safely, cherry-pick and bisect.
7. **Protecting main**: permissions, rulesets, code owners and security features.
8. **Releases, the GitHub CLI and Codespaces**.
9. **Automating checks with GitHub Actions**, including a required check before merge.
10. **Planning and publishing**: Projects, Discussions, wikis and GitHub Pages.
11. **Pro Git**: internals, large repositories and common rescues, so the commands stop feeling mysterious.
12. **Capstone**: a team release, end to end.

## What the finished repository looks like

In the capstone you ship version 2.0 of the site the way a team would. One feature follows this flow:

1. The feature starts as an **issue** on your project board.
2. You build it on its own branch and open a **pull request** that closes the issue.
3. A **required check** must pass before the pull request can merge.
4. A **code owner** (the person responsible for those files) reviews the change.
5. It is **squash merged** into main, which turns the branch into one commit, so the history graph stays short and readable.
6. You tag `v2.0.0`, publish a **release** with generated notes, and the Pages site shows the new version.

Once you have some history, you can draw the graph yourself with this command:

```bash
git log --oneline --graph --all
```

It prints one line per commit, with lines on the left showing where branches split and joined.

## How labs and quizzes work

- **Labs**: each section ends with a guided lab. You work in **GitHub Codespaces**, a browser-based development environment with Git already installed, and in the GitHub web interface.
- **Cost**: everything fits a free GitHub account, and no cloud account is needed. Stop your Codespace after each lab so you stay inside the free monthly usage. Check the current GitHub documentation for the exact allowance.
- **Reviews when you work alone**: GitHub does not let you approve your own pull request. The labs add you to a ruleset bypass for pull requests only, so you can still merge. For real reviews, work with a classmate or a second account.
- **Quizzes**: each section also ends with a 10-question quiz. Most questions describe a situation and ask what you would do, rather than asking for definitions.

## Where this leads

- Many of the GitHub lessons here are shared with the GitHub Foundations course, which prepares you for the GH-900 exam.
- The GitHub Actions part is a first step towards CI/CD with GitHub Actions, which goes much further with automation.
- The finished repository becomes a portfolio project you can show to an employer.
- GitHub Copilot is not covered here. It has its own course.

## Try it

1. Go to github.com and sign in, or select **Sign up** and create a free account.
2. Turn on two-factor authentication: select your profile picture, then **Settings > Password and authentication > Enable two-factor authentication**. Follow the prompts and save your recovery codes somewhere safe.
3. Open github.com/codespaces. This page will list your Codespaces. It is empty for now.
4. Clean up: nothing to remove. Keep the account, because every lab uses it.

## Common mistakes

- Thinking Git and GitHub are the same thing, or that you need GitHub to use Git. Git works fully offline.
- Leaving a Codespace running after a lab. It keeps using your free monthly usage until it stops.
- Expecting to approve your own pull request. GitHub blocks this, so use the bypass or a second reviewer.
- Skipping the labs. The quizzes ask what to do in real situations, and the labs are where you practise them.

## Key terms

- **Version control**: a system that records changes to files over time so you can review or go back to any version.
- **Git**: a version control tool that runs on your computer and records commits.
- **GitHub**: a web service that hosts Git repositories and adds collaboration features.
- **Repository**: a project folder plus its full history.
- **Commit**: a saved snapshot of your files with a message.
- **Pull request**: a request to merge one branch into another, where the change is reviewed and checked.
- **Codespace**: a development environment in the browser, hosted by GitHub.
- **GitHub Pages**: a GitHub feature that publishes a static website from a repository.
- **Capstone**: the final project where you apply everything to ship a release.
