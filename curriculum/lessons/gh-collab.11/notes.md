# Open source, InnerSource and GitHub Sponsors

A small library you depend on has a bug. You could wait for someone else to fix it. Or you could open the code, find the problem and send the fix yourself. That second choice exists because of open source. This lesson covers what open source is, how licenses set the rules, how projects welcome new contributors, how companies use the same ideas internally (InnerSource), and how people fund the maintainers who keep projects alive.

## What open source is

Open source software is code that anyone can read, use, change and share, under the terms of a license. Think of it as a public library that anyone can visit, and that anyone can add books to.

Companies **use** open source so they don't rebuild common parts from scratch. Web frameworks, databases and build tools are common examples. Many companies also **publish** their own projects. Outside users report bugs and send fixes, the company shares the maintenance work, and developers come to know and trust the company's tools.

## Licenses at a high level

The license is the legal permission that turns visible code into code you are allowed to reuse. Public code on GitHub is **not** automatically open source. Without a license, normal copyright applies, and others have no clear permission to use, change or share the code.

| License family | Examples | What it means in short |
|---|---|---|
| Permissive | MIT, Apache 2.0 | Reuse with few conditions, usually keeping the copyright notice |
| Copyleft | GPL | Changed versions you distribute must use the same license |
| No license | (none) | Normal copyright; no clear permission to reuse |

When you create a repository, or add a file named `LICENSE`, GitHub offers a license picker with the common choices. This is not legal advice: for real projects, check with your organization.

## Maintainers, contributors and good first issues

Two roles make a project run:

- **Maintainers** own the direction. They review pull requests, triage issues, publish releases and decide what gets merged.
- **Contributors** are everyone else who helps: reporting bugs, improving documentation, answering questions or sending code.

To help newcomers, maintainers add the label **good first issue** to small, well described tasks. GitHub creates this label by default in new repositories (alongside labels such as `help wanted`), and uses it to help people find places to start. A newcomer picks one, reads the contributing guide (`CONTRIBUTING.md`), and opens a pull request. The maintainer reviews and merges it, and the newcomer is now a contributor.

## InnerSource: open source inside a company

Now picture the same library inside a company. Only staff can enter, but any member of staff can borrow books and add new ones. That is **InnerSource**: using open source practices inside an organization, such as shared code, pull requests, code review and clear contributing guides, without making the code public.

On GitHub, the usual home for InnerSource is **internal** repository visibility. Every member of the enterprise can see an internal repository, but people outside the enterprise cannot. Internal visibility is available to organizations that belong to an enterprise account.

The benefits are practical:

- Teams reuse each other's work instead of rebuilding it.
- Anyone who finds a bug can propose a fix by pull request.
- Knowledge stops being locked inside one team.

| | Open source | InnerSource |
|---|---|---|
| Who can see the code | Anyone | Only people in the company |
| Where it lives | Public repositories | Internal or private repositories |
| Who contributes | People from anywhere | People from other teams |
| What sets reuse rules | The license | Company policy |

The difference is the audience, not the way of working.

## Funding maintainers with GitHub Sponsors

Open source runs on people's time, and many maintainers do this work unpaid. **GitHub Sponsors** lets you support developers and organizations directly with money, as a monthly or one-time payment. A maintainer joins GitHub Sponsors and sets up a profile with tiers. Availability depends on the region, so check the current GitHub Sponsors documentation.

To show a **Sponsor** button on a repository, the maintainer adds a file called `FUNDING.yml` to the `.github` folder on the default branch. Each key names a funding platform:

```yaml
github: [octo-maintainer]
custom: ["https://example.com/donate"]
```

Here `github` lists a sponsored GitHub account, and `custom` adds any other link, such as a donation page. Other platforms are supported too; check the documentation for the current list. In the repository's **Settings > General > Features**, turn on **Sponsorships** so the button appears. Visitors then see **Sponsor** at the top of the repository page.

## Worked example

A maintainer runs a small open source date-parsing library on a public repository with an MIT license.

1. She labels a typo fix in the docs as `good first issue`.
2. A newcomer finds it, reads `CONTRIBUTING.md`, forks the repository and opens a pull request.
3. She reviews and merges it. The newcomer becomes a contributor.
4. Users who rely on the library click **Sponsor**, which reads her `.github/FUNDING.yml`, and choose a monthly tier.

Inside a company, the same flow happens in an internal repository: a developer from another team fixes a shared logging library by pull request, and the owning team reviews and merges it.

## Try it

1. In the GitHub search bar, type `is:issue is:open label:"good first issue"` and press Enter. Open one result and read that project's `CONTRIBUTING.md`.
2. Create a new public repository. Name: `sponsor-test`. Tick **Add a README file**.
3. Choose **Add file > Create new file**. Name: `.github/FUNDING.yml`. Content: `custom: ["https://example.com/donate"]`. Commit to the default branch.
4. Open **Settings > General**, scroll to **Features** and tick **Sponsorships**.
5. Go back to the **Code** tab. You should see a **Sponsor** button; click it to see your link.
6. Clean up: **Settings > General > Danger Zone > Delete this repository**, and confirm.

## Exam tips

- InnerSource means open source practices used inside an organization. On GitHub it usually uses **internal** repositories, which need an enterprise account.
- `FUNDING.yml` in the `.github` folder shows a **Sponsor** button. GitHub Sponsors can fund individual developers and organizations.
- `good first issue` is a default label that points newcomers to small tasks.
- Public is not the same as open source: without a license, others have no clear permission to reuse the code.
- Questions on community benefits usually point to reuse, shared maintenance and transparency.

## Key terms

- **Open source**: code anyone can read, use, change and share under a license.
- **License**: the legal terms that allow reuse; permissive or copyleft.
- **Maintainer**: a person who reviews, triages, releases and sets direction.
- **Contributor**: anyone who helps with bugs, docs, answers or code.
- **good first issue**: a label marking a task suited to newcomers.
- **InnerSource**: open source practices inside a company.
- **Internal repository**: visible to every member of the enterprise, hidden from outsiders.
- **GitHub Sponsors**: a way to pay developers and organizations directly.
- **FUNDING.yml**: the file that configures a repository's Sponsor button.
