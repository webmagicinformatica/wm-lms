# Welcome: the GH-500 exam and how this course maps to it

Imagine opening a repository's **Security** tab and finding dozens of open alerts: a leaked token, a vulnerable package, a SQL injection in a pull request. The GH-500 exam checks three things. Do you know which GitHub feature found each alert? Do you know how that feature is configured? And do you know what to do next? This page shows how the exam is organised, how the sections follow it, and how the hands-on labs are set up.

## What the GH-500 exam covers

GH-500 is the GitHub Advanced Security certification exam. GitHub Advanced Security, usually shortened to **GHAS**, is a group of GitHub features that find and prevent security problems in your code. It includes:

- secret scanning
- dependency management with Dependabot
- code scanning with CodeQL, GitHub's code analysis engine

The official study guide splits the exam into seven **domains**. A domain is a topic area. Each domain has a **weight**: the share of the exam's questions that come from it. A higher weight means more questions, so that domain deserves more study time.

| Tag | Domain | Weight | Section |
|---|---|---|---|
| D1 | Describe GHAS security features and functionality | 15–20% | GHAS features and the security model |
| D2 | Configure and use secret scanning | 15–20% | Secret scanning and push protection |
| D3 | Configure and use dependency management | 15–20% | Dependency management: dependency graph, Dependabot and dependency review |
| D4 | Configure and use code scanning | 15–20% | Code scanning: setup, results and pull requests |
| D5 | Use code scanning with CodeQL | 15–20% | CodeQL in depth |
| D6 | Describe GHAS best practices, results and corrective measures | 10–15% | Best practices, results and corrective measures |
| D7 | Configure GHAS tools in GitHub Enterprise | 10–15% | Configure GHAS for organizations and enterprises |

These names and weights come from the study guide as published at the time of writing. Microsoft updates exam guides, so check the current GH-500 page on Microsoft Learn before you book. Check the number of questions, the time allowed and the passing score on that page too.

## How the sections follow the domains

Each domain has its own section, in the same order as the table. Two extra sections sit around them:

- **Exam orientation and study plan** comes first. It covers how certification exams work, how to read an exam guide and how to build a study plan.
- **Exam strategy and final review** comes last. It covers question patterns, scenario questions, a one-page summary of every feature and exam-day preparation.

Code scanning and CodeQL get two sections because the exam treats them as two separate domains. The first section is about setting up code scanning and using its results. The second goes inside CodeQL: databases, queries, configuration files and the CodeQL CLI.

Every section ends with a 10-question quiz. Most sections also have a guided lab.

## The lab repository

Every lab uses one project: a deliberately vulnerable sample app with a small Node.js API and a small Python service. Deliberately vulnerable means it has security problems on purpose, so every feature has something to find.

You fork it once, as a **public** repository in your own GitHub account, and keep that fork from lab to lab. When you turn the features on, the Security tab fills with alerts from Dependabot, code scanning and secret scanning. Lab by lab, you then add:

- secret scanning with push protection and a custom pattern
- Dependabot and dependency review
- CodeQL advanced setup with merge protection and a custom query
- an enforced security configuration across a small, free organization

Most labs run in the GitHub web UI. The CodeQL CLI and alert triage labs run in GitHub Codespaces, a cloud development environment in your browser. Personal accounts include some free Codespaces usage each month. Check the current billing documentation, and stop and delete each codespace when a lab tells you to.

## What is free and what may need a trial

On public repositories, these features are free:

- secret scanning and push protection
- code scanning, including CodeQL
- the dependency graph, Dependabot and dependency review

A few lab steps use features that may need a licence:

- custom secret patterns
- delegated bypass for push protection
- some security configuration options
- some security overview views

If a step is not available on your account, start a GitHub Enterprise Cloud trial or follow the recorded demo in the lesson. Check the current trial terms on GitHub's site before you start one.

You will also see two newer product names. Since April 2025, GHAS for private and internal repositories is sold as **GitHub Secret Protection** and **GitHub Code Security**. The exam may still say GHAS, so both names are used. The lesson on GHAS products explains what each one includes. Check the current pricing page for plan details.

## How lessons are tagged

Each lesson page shows the domains it supports, as tags from D1 to D7. Many lessons carry more than one tag. For example, the lesson on code scanning in pull requests is tagged D4 and D6, because it covers both a code scanning check and acting on its results. Lessons about general exam skills, such as booking or time management, carry no domain tag.

## Worked example: using tags after a mock test

Asha takes a mock test and reviews every answer. She lost most marks on questions about push protection bypass and custom patterns. Both are secret scanning topics, so she takes these steps:

1. She writes "D2" at the top of her gap list.
2. She finds the lessons tagged D2: secret scanning and push protection, custom secret patterns, and secret scanning alerts in practice.
3. She rewatches them and repeats the lab *Catch, bypass and close a leaked secret*.
4. She retakes the secret scanning section quiz to check that the gap is closed.

She spends that week on one domain instead of rereading everything.

## Try it

1. Open the official GH-500 exam page on Microsoft Learn and find the study guide.
2. Compare its domain names and weights with the table above. Write down any differences.
3. Sign in to GitHub and confirm that you can create public repositories. Don't fork the sample app yet; the first lab does that.
4. Rate yourself from 1 to 5 on each of the seven domains. Keep the list as the start of your gap list.

These steps don't create anything, so there is nothing to clean up.

## Common mistakes

- Studying every domain equally, when the five heavier domains carry more questions.
- Skipping D6 and D7 because their weight is lower. Lighter does not mean optional; they are still a real part of your score.
- Forking the sample app as a private repository. Several features then need a licence, and the labs won't match what you see.
- Memorising limits and plan details. These change often, so learn where the docs describe them.
- Treating code scanning and CodeQL as one topic. The exam tests them as separate domains.

## Key terms

- **GH-500**: the GitHub Advanced Security certification exam.
- **GHAS**: GitHub Advanced Security, the GitHub features that find and prevent security problems.
- **Domain**: a topic area of the exam, such as secret scanning.
- **Weight**: the share of questions that come from a domain, given as a range.
- **Domain tag**: the D1 to D7 label on a lesson page that shows which domains the lesson supports.
- **Public fork**: your own public copy of the sample app, used in every lab.
- **GitHub Secret Protection and GitHub Code Security**: the names under which GHAS is sold for private and internal repositories.
