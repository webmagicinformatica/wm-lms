# What next: GitHub Foundations, CI/CD with GitHub Actions and beyond

You have taken a small static website from a first local commit to a protected GitHub repository. It has issues, reviewed pull requests, a required site check, tagged releases and a live GitHub Pages site. That is the everyday work of a software team.

The question now is where to take those skills next. A second question matters just as much: how do you make the work you have already done visible to someone else?

## Three paths, and one thing to do on all of them

Most learners continue in one of three directions:

- **GitHub Foundations**: breadth across the GitHub platform, with a certification exam at the end.
- **CI/CD with GitHub Actions**: automation, meaning building, testing and deploying on every change.
- **Infrastructure as code with Terraform**: describing servers, networks and other cloud resources in files.

You do not have to choose forever. Many people do all three, one after another. Whichever path you pick, spend some time first turning your capstone repository into a portfolio project.

## GitHub Foundations

GitHub Foundations is a certification from GitHub. Its exam code is GH-900. The exam tests **breadth**: how well you know the GitHub platform as a whole, rather than deep Git commands.

Many of the GitHub lessons you have watched are **shared lessons**. They cover repositories, Markdown, issues, pull requests, merge methods, forks, rulesets, CODEOWNERS, secret scanning, Dependabot, Projects, Discussions and Pages. The GitHub Foundations prep course reuses them, so you will not start from zero. It then adds the topics the exam needs beyond them.

Exam outlines change. Before you plan your study, read the current skills outline on the official GitHub certification pages, and check the current price and exam format there too. The outline may include topics you have not studied yet, such as GitHub Copilot, which has its own course.

## CI/CD with GitHub Actions

So far you have written one workflow: a site check that runs on pull requests to main and blocks the merge when it fails. A course on CI/CD with GitHub Actions takes that idea much further:

- **Reusable workflows** that many repositories call, so a team keeps one copy of its pipeline.
- **Matrix builds** that run the same job across several versions or operating systems.
- **Secrets and environments**, so a deployment can wait for a named person to approve it.
- **Deployments** to GitHub Pages with Actions, or to a cloud provider, without keeping long-lived passwords in the repository.

If your daily work is mostly shipping code, this is usually the most practical next step.

## Infrastructure as code with Terraform

Terraform lets you describe infrastructure in text files and apply the changes with a command. Those files live in Git, so everything you practised applies directly: branches, small commits, pull requests, code owner reviews and required checks. A team can review a proposed infrastructure change the same way it reviews a change to a web page.

## Choosing a path

| Your goal | A good next step |
|---|---|
| Prove broad GitHub knowledge with a certificate | GitHub Foundations |
| Build, test and deploy automatically on every merge | CI/CD with GitHub Actions |
| Create and change cloud resources through reviewed code | Terraform |
| Show employers what you can already do | Polish the capstone as a portfolio project |

## Worked example: turning my-site into a portfolio project

A practice repository and a portfolio project can hold exactly the same code. The difference is how easy it is for a stranger to understand.

| Practice repository | Portfolio project |
|---|---|
| Default or empty README | README with a purpose and a live link |
| Hidden among other repositories | Pinned on your profile |
| Messy commit history | Clear commits and reviewed pull requests |
| Decisions left unexplained | Decisions written down |

Start with the README, because it is the first thing a visitor reads. Lead with one sentence on what the project is and a link to the live site, so a reviewer sees the result in one click. Then list what the repository shows. Finish with the decisions you made and why. Decisions are what interviewers tend to ask about.

```markdown
# my-site
A small static site built while learning Git and GitHub.
Live site: https://my-org.github.io/my-site/

## What this repository shows
- Issues closed by reviewed pull requests
- A required site check on every pull request
- Tagged releases with generated notes

## Decisions I made
- Squash merges for a short, readable history
- A ruleset that blocks direct pushes to main
```

Replace `my-org` with your own account name. A project site lives at `https://<account>.github.io/<repository>/`.

Three more small steps finish the job:

- **Pin** the repository on your profile so visitors see it first.
- Fill in the **About** section with a description, the live URL and a few topics.
- Optionally add a **profile README**: a public repository named exactly like your username, whose README appears at the top of your profile.

None of this needs new skills. It is the same Git and GitHub work, made easy for someone else to read.

## Try it

1. Open your `my-site` repository on github.com.
2. Select `README.md`, then the pencil icon (**Edit this file**). Add the three sections from the example, using your own live URL.
3. Select **Commit changes**, choose **Create a new branch for this commit and start a pull request**, name the branch `portfolio-readme`, and select **Propose changes**. Then select **Create pull request**.
4. When the required site check passes, merge the pull request. If no one else can review it, use the pull request bypass on your ruleset.
5. On the **Code** tab, select the gear icon next to **About**. Add a short description, tick **Use your GitHub Pages website**, add topics such as `git`, `github` and `static-site`, and select **Save changes**.
6. Open your profile page, select **Customize your pins**, tick `my-site` and select **Save pins**.
7. Clean up: if the `portfolio-readme` branch was not deleted automatically after the merge, delete it from the pull request page.

## Common mistakes

- Planning exam study from an old outline instead of the current skills outline on the official certification pages.
- Leaving the default README in place, so a visitor cannot tell what the project is or where the live site is.
- Making the portfolio repository private and then sharing the link. Reviewers cannot see it, and Pages from a private repository needs a paid plan.
- Leaving a secret in a portfolio repository, even a fake one that looks real. Reviewers notice.
- Force-pushing over main to make history look tidier. Tidy branches before review instead, and let your ruleset protect main.

## Key terms

- **GitHub Foundations (GH-900)**: a GitHub certification that tests broad knowledge of the GitHub platform.
- **Skills outline**: the official list of topics an exam covers. Always check the current version.
- **Infrastructure as code**: describing servers, networks and other resources in files that are versioned and reviewed like application code.
- **Portfolio project**: a public repository prepared so that a stranger can quickly understand what you built and why.
- **Pinned repository**: a repository you choose to show at the top of your GitHub profile.
- **Profile README**: the README of a public repository named exactly like your username, shown on your profile page.
