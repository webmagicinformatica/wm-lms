# Community health files and repository insights

## What they are and why they matter

Someone finds your repository and wants to help. Before they start, they want answers. How do I report a bug? May I reuse this code? Where do I send a security problem privately? Who do I ask for help?

GitHub answers these questions with **community health files**. These are Markdown files with standard names. GitHub recognises the names and shows each file where people need it. The same repository also has an **Insights** tab that shows how the project is used, and an **About** section that helps people find it.

## The health files

| File | What it tells people | Where GitHub shows it |
|---|---|---|
| `README.md` | What the project is and how to use it | The repository front page |
| `LICENSE` | What others may legally do with the code | The About sidebar |
| `CONTRIBUTING.md` | How to propose a change | A link for people opening an issue or pull request |
| `CODE_OF_CONDUCT.md` | How people should treat each other | The sidebar and the community profile |
| `SECURITY.md` | How to report a vulnerability privately | The Security tab, as the security policy |
| `SUPPORT.md` | Where to ask for help | A link for people opening a new issue |

Issue templates and pull request templates count as health files too, and the Community standards checklist looks for them.

Inside one repository, a health file can live in the **root**, in a **`docs`** folder or in a hidden **`.github`** folder. Pick one place and use it for all your files.

## Organization-wide defaults in the `.github` repository

If you look after many repositories, copying the same files into each one gets tiring. GitHub supports defaults instead:

1. Create a **public** repository named exactly `.github` in your organization or personal account.
2. Put your default health files in it.
3. Any repository owned by that account that has **no file of its own** of that type shows the default.

A repository's own file always wins. Defaults only fill gaps.

Two limits to remember:

- Default files are not copied into clones, packages or downloads of the other repositories. They are stored only in the `.github` repository.
- A **license cannot be a default**. Each repository needs its own `LICENSE` file, so the license travels with every clone, fork and download.

## The Community standards checklist

On a public repository, open **Insights > Community standards**. You get a checklist with a tick for each item in place: a description, a README, a code of conduct, a contributing guide, a license, a security policy, issue templates and a pull request template.

Next to a missing item, an **Add** button opens an editor. For a license or a code of conduct, GitHub offers ready-made templates to choose from.

## Reading Insights

The **Insights** tab also shows activity:

| Page | What it shows |
|---|---|
| Pulse | A short summary of recent pull requests, issues and commits |
| Contributors | Who has committed to the default branch over time |
| Traffic | Views, unique visitors, clones, referring sites and popular content for the last 14 days; only people with push access can see it |
| Commits | How many commits landed each week |
| Network | A graph of branches and forks |
| Dependency graph | The packages the project uses, read from manifest and lock files |

The dependency graph matters beyond curiosity: Dependabot alerts build on it. For the full list of pages and who can see each one, check the current GitHub documentation.

## Topics and the About section

On the repository's Code tab, the **About** section sits on the right. Select the gear icon next to About to edit it:

- **Description**: one line that says what the project is.
- **Website**: a link, for example to the project's documentation site.
- **Topics**: short, lowercase labels such as `static-site` or `python`. People can browse and search GitHub by topic, so good topics help the right people find your project. Check the documentation for the current rules on topic length and count.

## Worked example

You want every repository in the organization `my-org` to show the same contributing guide and security policy. With the GitHub CLI (signed in with `gh auth login`, and allowed to create repositories in `my-org`):

```bash
gh repo create my-org/.github --public --clone
cd .github

echo "# Contributing" > CONTRIBUTING.md
echo "# Security policy" > SECURITY.md

git add .
git commit -m "Add default community health files"
git push -u origin HEAD
```

The first command creates the public `.github` repository and clones it into a folder called `.github`. The `echo` lines create two files that only hold a heading; real files would explain your process in a few short sections. The last block commits and pushes, and `-u origin HEAD` sets the upstream for the first push. From then on, repositories in `my-org` without their own contributing guide or security policy show these.

For a personal account, use `gh repo create .github --public --clone`.

## Try it

1. Open a public repository you own. If you have none to experiment with, create one: **+ > New repository**, Repository name: `health-test`, visibility **Public**, tick **Add a README file**, then **Create repository**.
2. Select the **Insights** tab, then **Community standards** in the left menu. Read which items are ticked.
3. Next to **Contributing**, select **Add**. Write two or three lines on how to propose a change, then select **Commit changes** and commit directly to the default branch.
4. Go back to **Insights > Community standards** and check that Contributing now has a tick.
5. On the **Code** tab, select the gear icon next to **About**. Description: `A test repository for community health files`. Topics: `example`, `documentation`. Select **Save changes**.
6. Open **Insights > Traffic**, **Contributors** and **Commits** and read what each one shows.
7. Clean up: if you created `health-test`, go to **Settings > General**, scroll to the **Danger Zone** and select **Delete this repository**.

## Common mistakes

- Making the `.github` repository private. It must be public for the defaults to apply.
- Expecting a `LICENSE` in the `.github` repository to cover every repository. Licenses are never defaults.
- Using a non-standard name such as `CONTRIBUTE.md`. GitHub only recognises the standard names.
- Telling people to report vulnerabilities in a public issue. The point of `SECURITY.md` is a private route.
- Reading Traffic as all-time numbers. It covers only the last 14 days.

## Key terms

- **Community health file**: a file with a standard name, such as `CONTRIBUTING.md`, that GitHub shows to people using or joining a project.
- **`.github` repository**: a public repository in an account that supplies default health files to that account's repositories.
- **Community standards**: the Insights page that checks which health files and settings a public repository has.
- **Insights**: the repository tab with activity pages such as Contributors, Traffic and Commits.
- **Topics**: lowercase labels in the About section that help people discover a repository.
