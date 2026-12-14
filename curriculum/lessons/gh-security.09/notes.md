# GitHub Advanced Security products: Secret Protection, Code Security and what is free

You have two repositories in the same organization. One is public and one is private. You open the security settings in each, and they don't offer the same features. The public one lets you turn on secret scanning and code scanning. The private one does not, or it asks for a licence. The difference comes from two things: the repository's visibility, and the plan your organization is on.

## The idea in one picture

Think of a block of flats. Every flat comes with locks on the doors. An alarm system and a security patrol are an add-on you pay for.

GitHub works in a similar way:

- **Public repositories** get the main security features free.
- **Private and internal repositories** need a paid product for most of them. An internal repository is visible only to members of an enterprise.
- **Dependabot** is the exception. It works on every repository at no extra cost.

## What each repository gets

| Feature | Public repositories | Private and internal repositories |
|---|---|---|
| Secret scanning alerts | Free | GitHub Secret Protection |
| Push protection | Free | GitHub Secret Protection |
| Code scanning (CodeQL and third-party tools) | Free | GitHub Code Security |
| Dependency review in pull requests | Free | GitHub Code Security |
| Dependency graph | Free | Free |
| Dependabot alerts, security updates and version updates | Free | Free |

What each feature does:

- **Secret scanning** looks for keys, tokens and other credentials in your code and Git history.
- **Push protection** blocks a push that contains a secret, before it lands in the repository.
- **Code scanning** analyses your source code for vulnerabilities. GitHub's own analysis engine is **CodeQL**, and you can also upload results from other tools.
- The **dependency graph** lists the packages your project uses.
- **Dependency review** shows risky dependency changes in a pull request.
- **Dependabot** raises alerts for vulnerable packages and opens pull requests to update them.

Some of these are on by default and some you switch on in the repository settings. On a public repository, there is nothing to buy either way.

## Two products for private code

For private and internal repositories, GitHub used to sell one bundle called **GitHub Advanced Security (GHAS)**. Since April 2025 it is sold as two separate products. You can buy one or both.

**GitHub Secret Protection** covers secrets:

- secret scanning alerts and push protection
- custom patterns for your own secret formats
- Copilot secret scanning for generic passwords
- validity checks, which test whether a detected secret still works
- delegated bypass, which controls who may push past a block
- security overview

**GitHub Code Security** covers code and dependencies:

- code scanning with CodeQL and third-party tools
- Copilot Autofix suggestions for code scanning alerts
- dependency review on private repositories
- security campaigns for fixing groups of alerts
- custom Dependabot auto-triage rules
- security overview

Security overview, the organization-wide view of alerts and coverage, comes with both products. These feature lists change over time, so check the GitHub product pages and the documentation for the current list.

Exam questions may still say "GitHub Advanced Security" or "GHAS". Read it as the two products together.

## Dependabot on every repository

Dependabot alerts, Dependabot security updates and Dependabot version updates work on public and private repositories, on every plan, without either product. The dependency graph they rely on is free as well. On the dependency side, Code Security adds dependency review for private repositories and custom auto-triage rules.

## How licences are counted

Both products are licensed per **active committer**. An active committer is a person whose commit was pushed, within the last 90 days, to a repository where the product is enabled.

Three rules follow from that:

- A person counts **once per product**, however many repositories they push to.
- People who only push to repositories without the product **don't count**.
- Each product is **counted separately**. A person who pushes to repositories with both products uses one licence of each.

### Worked example

An organization has Secret Protection on Repo A and Repo B, and nothing on Repo C.

| Person | Pushed to (last 90 days) | Uses a Secret Protection licence? |
|---|---|---|
| Asha | Repo A and Repo B | Yes, counted once |
| Ravi | Repo B | Yes |
| Lee | Repo C only | No |

The count is two. If Repo B also had Code Security, Asha and Ravi would each use one Code Security licence too.

This is why you check how many new committers a change would add before you enable a product on more repositories. The exact rules on which commits and accounts count are in the GitHub billing documentation.

## Which plans can buy them

- **GitHub Team**: organizations on Team can buy Secret Protection and Code Security. This became possible with the 2025 split.
- **GitHub Enterprise Cloud**: enterprises and their organizations.
- **GitHub Enterprise Server**: enterprises that run their own server can license them too. Details depend on the server version, so check the documentation for your version.

Private repositories owned by personal accounts, and organizations on the Free plan, can't get these products. They still get the dependency graph and Dependabot.

Prices and billing options change. Check the current GitHub pricing page instead of relying on a number you remember.

## Try it

1. Create a public repository in your personal account named `plan-check-public`, with a README.
2. Open **Settings**, then the code security page in the **Security** group of the sidebar (labelled **Code security** or **Advanced Security**, depending on the current UI).
3. Note the features listed: the dependency graph, Dependabot, secret scanning, push protection and code scanning.
4. Create a private repository named `plan-check-private` and open the same page.
5. Compare the two. The dependency graph and Dependabot are there, but the secret scanning and code scanning options are missing or marked as needing a licence.
6. Clean up: in each repository, open **Settings > General**, scroll to **Danger Zone** and choose **Delete this repository**.

## Exam tips

- For a **public** repository, secret scanning, push protection, code scanning, the dependency graph, dependency review and Dependabot are all free.
- **Dependabot** alerts and updates never need a licence. An answer that says you must buy a product to get Dependabot security updates is wrong.
- Map the feature to the product: secret features (push protection, custom patterns, validity checks) go with **Secret Protection**; code scanning, Copilot Autofix and dependency review on private repositories go with **Code Security**.
- Licences count **unique active committers** over the last 90 days, once per product, only on repositories where the product is enabled.
- "GHAS" in a question means the two products together. They can be bought on GitHub Team, Enterprise Cloud and Enterprise Server.

## Key terms

- **GitHub Advanced Security (GHAS)**: the name for GitHub's paid security features, now sold as two products.
- **GitHub Secret Protection**: the product for secret scanning, push protection and related features on private and internal repositories.
- **GitHub Code Security**: the product for code scanning, dependency review and related features on private and internal repositories.
- **Active committer**: a person whose commit was pushed in the last 90 days to a repository with the product enabled.
- **Internal repository**: a repository visible to members of an enterprise, but not to the public.
