# GitHub account types and plans: personal, organization and enterprise

You join a new team, and someone tells you the code lives in the company's GitHub organization, which sits under an enterprise account. You already have a GitHub account. So which one is yours, and what does each of them do? This page sorts out the three account types, how they fit together, and which plan adds which feature.

## Three types of account

| Account type | Who it is for | Can you sign in as it? |
|---|---|---|
| Personal account | One person | Yes |
| Organization | A team or company sharing repositories | No |
| Enterprise account | A company with several organizations | No |

- **Personal account** (also called a user account). Every person who uses GitHub has one, and it is the identity you sign in with. It can own repositories, and your commits, issues and comments are linked to it.
- **Organization**. A shared account where many people work together on many repositories. Nobody signs in as the organization. People join it with their personal accounts, and organization owners decide what each member can do.
- **Enterprise account**. It sits one level higher and groups several organizations, so a company can manage policies and billing in one place. Enterprise accounts come with GitHub Enterprise.

### How they nest

A helpful picture is a person, a club the person joins, and a federation that groups many clubs under one set of rules.

- A person joins a club as a member, the same way your personal account becomes a member of an organization.
- A federation groups many clubs, the same way an enterprise account groups organizations.
- The rules flow down: policies and billing set at the enterprise level apply to every organization inside it.

One personal account can belong to many organizations. Whatever the setup, you always sign in as a person and act inside the organizations you belong to.

### Seeing it in the UI

Select your profile picture in the top-right corner of github.com. The menu links to your profile and your organizations, and it lets you switch between personal accounts if you use more than one. Menu labels change from time to time, so check the GitHub documentation if yours look different.

## The plans

Every account runs on a plan.

| Plan | Available for | In short |
|---|---|---|
| GitHub Free | Personal accounts and organizations | Unlimited public and private repositories with the core features |
| GitHub Pro | Personal accounts | Adds advanced tools for private repositories |
| GitHub Team | Organizations | Adds the same advanced tools for an organization's private repositories |
| GitHub Enterprise | Companies | Enterprise Cloud or Enterprise Server, with central administration, security and compliance features |

Prices and exact feature lists change, so check the current pricing page rather than memorising numbers.

### Features that depend on the plan

There is a pattern: on Free, many collaboration features work on public repositories, and paid plans extend them to private ones. Enterprise adds identity and compliance features on top. Three examples are worth knowing:

- **Protected branches** stop people from pushing straight to an important branch such as `main`. On Free you get them on public repositories. For private repositories you need Pro, Team or Enterprise. Code owners, wikis and GitHub Pages on private repositories follow the same pattern.
- **SAML single sign-on (SSO)** means people reach the organization only after signing in through the company's own identity provider, the system that manages employee sign-ins. It needs GitHub Enterprise Cloud. The Team plan does not include it.
- **Audit log streaming**. The audit log records who did what. Streaming sends those records to an outside system for long-term storage and analysis. It is a feature for enterprise accounts on GitHub Enterprise Cloud.

Enterprise Cloud also offers Enterprise Managed Users, where the company creates and controls its members' accounts from its identity provider. You will see it again when we look at securing access.

## Enterprise Cloud vs Enterprise Server

| | Enterprise Cloud | Enterprise Server |
|---|---|---|
| Where it runs | Hosted by GitHub | Hosted by you: your data centre or your own cloud account |
| Upgrades and backups | GitHub runs the service | Your administrators handle them |
| New features | Arrive as GitHub ships them | Arrive when you install a newer release |
| Good fit | Most companies | Companies that must control where everything runs |

## GitHub Student Developer Pack

If you are a verified student, the GitHub Student Developer Pack gives you GitHub Pro while you study, plus offers from partner companies. Eligibility rules and the list of offers change, so check the current GitHub Education pages.

## Worked example

Three developers start a company.

1. Each keeps their personal account. They create a free organization for the company's code and join it.
2. Their code is private, and they want to block direct pushes to `main`. That is a protected branch on a private repository, so they move the organization to the **Team** plan.
3. Later, a security review asks for sign-in through the company's identity provider. That is SAML single sign-on, so they move to **Enterprise Cloud**.
4. As the company grows to several organizations, an **enterprise account** lets them set policies once and see all billing together.

## Try it

This uses a free account and costs nothing.

1. Sign in to github.com and select your profile picture in the top-right corner. Find the links to your profile and your organizations.
2. Open **Settings** and find the billing section in the left sidebar. Note that your personal account is on GitHub Free (or Pro, if you have the Student Developer Pack).
3. From the profile menu, open **Your organizations**, then select **New organization** and choose the free plan. Give it a unique name, for example `yourname-practice-org`, and say it belongs to your personal account.
4. Open the new organization's **Settings** and check its plan in the billing section.
5. Open the GitHub pricing page and find protected branches and SAML single sign-on in the feature comparison.
6. Clean up: in the organization's **Settings > General**, scroll to the **Danger zone** and select **Delete this organization**.

## Exam tips

- Nobody signs in as an organization or an enterprise. People always sign in with personal accounts and join organizations.
- Pro is for a personal account; Team is for an organization. Both add advanced features, such as protected branches, to private repositories.
- On Free, protected branches work on public repositories only.
- SAML single sign-on needs GitHub Enterprise Cloud, not Team.
- Enterprise Cloud is hosted by GitHub; Enterprise Server is hosted by you, and your administrators run upgrades.

## Key terms

- **Personal account**: the account one person signs in with.
- **Organization**: a shared account that people join to work on repositories together.
- **Enterprise account**: an account that groups organizations under shared policies and billing.
- **Protected branch**: a branch with rules that stop direct or unsafe changes.
- **SAML single sign-on (SSO)**: signing in to GitHub resources through a company's identity provider.
- **Identity provider**: the system that manages a company's user sign-ins.
- **Audit log streaming**: sending audit log events to an outside system.
- **Enterprise Server**: the self-hosted edition of GitHub Enterprise.
