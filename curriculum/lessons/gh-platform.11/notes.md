# Your profile and finding projects: profile README, Explore, topics and the Marketplace

Picture a recruiter or a new teammate opening your GitHub profile for the first time. In a few seconds they decide whether you build things they care about. Now turn it around: you need a tool for a job, and you have to find a project you can trust. GitHub gives you features for both sides. You can shape how you appear, and you can discover projects, actions and apps.

## What it is and why it matters

Your **profile page** is the public page for your personal account. It shows your name, your activity and the work you choose to highlight. A clear profile helps other people understand what you work on.

GitHub also has **discovery features**: Explore, Trending, topics, stars and lists, and GitHub Marketplace. They help you find projects, keep track of them and pick reusable building blocks for your own work.

## Your profile page

Three parts of the profile do most of the work.

- **Profile README.** A Markdown file you write yourself. It appears at the top of your profile, so you decide what people read first.
- **Pinned items.** You can pin up to six repositories or gists. Pinning puts your best work in front, instead of whatever you changed most recently. Use **Customize your pins** on your profile to choose them.
- **Contribution graph.** A grid of your activity over the past year, such as commits, issues, pull requests and reviews. Commits must use an email address linked to your account and land on the repository's default branch to count; check the current documentation for the full rules.

You can also choose to include **private contributions** in the graph. People then see that you were active, but not the details of the private work.

## How a profile README works

The profile README comes from a special repository:

1. Create a new repository with **exactly the same name as your username**. If your username is `asha-dev`, the repository is `asha-dev/asha-dev`.
2. Make it **public**.
3. Add a `README.md` file in the root of the repository. The **Add a README file** checkbox on the new repository page can create it for you.

GitHub recognises the match and shows that README at the top of your profile. If the repository is private, or the name does not match your username, nothing appears.

A short example for a user called Asha:

```markdown
# Hi, I'm Asha
I build small tools for cloud automation.

## What I'm working on
- A backup script for small teams
- Learning GitHub Actions

## Find me
- Website: https://example.com
```

Keep it short, and update it when your work changes.

## Finding projects

| Feature | Where | What it shows |
|---|---|---|
| Explore | `github.com/explore` | Repositories and topics suggested from your interests and activity |
| Trending | `github.com/trending` | Repositories and developers getting attention today, this week or this month, with a language filter |
| Topics | `github.com/topics` | Labels that owners add to repositories, each with its own page of matching projects |
| Search | the search bar | Repositories filtered with qualifiers, sorted by stars or recent updates |

**Topics** are labels that repository owners add in the **About** panel of a repository, such as `terraform` or `machine-learning`. Adding good topics to your own repositories makes them easier for others to find.

In search, qualifiers narrow the results:

```text
topic:terraform
topic:terraform language:python
topic:terraform stars:>500
```

You can then sort the results, for example by most stars or recently updated.

## Stars and lists

**Starring** a repository works as a bookmark and a public sign of appreciation. It sends you no notifications. Your starred repositories are listed on your profile, and you can sort them into **lists**, such as one for tools to try later. Use the dropdown arrow next to the **Starred** button to add a repository to a list.

Do not confuse starring with **watching**. Watching is a subscription: you choose a level, such as all activity or a custom choice like releases only, and notifications start to arrive. Star what you want to find again; watch what you need to follow closely.

## GitHub Marketplace

Sometimes you need a building block rather than a whole project. **GitHub Marketplace** (`github.com/marketplace`) lists:

- **Actions**: reusable steps you can use in GitHub Actions workflows.
- **Apps**: integrations that extend GitHub and connect it to other services, for jobs such as code quality checks or project tracking.

Some listings show a **verified badge**, called the **verified creator** badge on actions. It means GitHub has checked who the publisher is. It does **not** mean GitHub reviewed the code. Still read the source, the permissions an app asks for, and how actively the project is maintained.

## Worked example

A developer wants a Terraform linting action and a few example projects to learn from:

1. They search `topic:terraform` and sort by most stars.
2. They star two well-maintained projects and add both to a list named `To try`.
3. In Marketplace they filter by **Actions**, search for Terraform, and prefer a listing with the verified creator badge.
4. Before using it, they read its source repository and recent activity.
5. They pin their own Terraform repository on their profile and mention it in their profile README.

## Try it

1. On github.com select **+ > New repository**. Repository name: your exact username. Visibility: **Public**. Tick **Add a README file**. Select **Create repository**.
2. Edit `README.md` with a heading, one line about you and a short list, then commit. Open your profile and check that the README appears.
3. On your profile select **Customize your pins** and choose up to six repositories or gists.
4. Open `github.com/topics`, pick a topic you know, and sort its projects.
5. Star one project. Select the dropdown arrow next to **Starred > Create list**, name it `To try`, and add the project.
6. Open `github.com/marketplace`, filter by **Actions**, and find a listing with the verified creator badge.
7. Clean up: if you do not want to keep the profile README, open that repository's **Settings**, scroll to **Danger Zone** and select **Delete this repository**. Unstar the project and delete the `To try` list if you do not need them.

## Exam tips

- A profile README needs a **public** repository whose name **matches your username**, with a README in the root.
- **Star** is a bookmark with no notifications; **watch** is a subscription with notification levels.
- **Topics** are added in a repository's About panel and power topic pages and `topic:` searches; Explore and Trending are for discovery.
- The **verified creator** badge confirms the publisher, not the quality or safety of the code.
- Pinned items and the contribution graph shape your profile; private contributions can show as activity without details.

## Key terms

- **Profile README**: a README from the public repository named after your username, shown on your profile.
- **Pinned items**: up to six repositories or gists you choose to feature on your profile.
- **Contribution graph**: a yearly grid of your activity on GitHub.
- **Topic**: a label on a repository used for discovery.
- **Star list**: a named group of starred repositories.
- **GitHub Marketplace**: the place to find actions and apps.
- **Verified creator badge**: a mark showing GitHub has verified who published a listing.
