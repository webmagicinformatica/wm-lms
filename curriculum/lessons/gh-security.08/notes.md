# Security overview, campaigns and coverage across an organization

You look after security for an organization with a few hundred repositories. Someone asks a simple question: which of them have secret scanning turned on? Opening every repository's settings would take days. And once you know the answer, you still have to turn the missing features on and get many teams to fix what the scans find.

GitHub gives you three tools for this work. **Security overview** shows you the state of every repository in one place. **Security configurations** turn features on at scale. **Security campaigns** drive a fix for one class of alerts across many repositories.

## What security overview is

Security overview is a set of pages on your organization's **Security** tab. It gathers security data from every repository into one place.

- It does not scan anything itself. It reads the alerts and settings that features such as secret scanning, code scanning and Dependabot already produce.
- Organization owners and people with the **security manager** role see every repository.
- Other members see only what their own repository access allows.

Think of it as a dashboard over tools you already run, not a new tool.

## Coverage and risk views

Two views answer the first two questions you will have.

| View | Question it answers | What it shows per repository | Use it to find |
|---|---|---|---|
| Coverage | Which features are on? | Whether each security feature is enabled | Gaps, where nobody is looking |
| Risk | How many problems are open? | Open alerts, split by secret scanning, code scanning and Dependabot | Hot spots, where problems pile up |

Start with coverage. A repository with no alerts in the risk view might be clean, or it might simply have no scanning turned on. The coverage view tells you which.

## Turning features on at scale: security configurations

A **security configuration** is a named set of security settings, created in your organization settings (under **Advanced Security**, labelled **Code security** in some layouts). GitHub provides a recommended configuration, and you can create your own. A custom configuration might turn on:

- secret scanning and push protection
- code scanning default setup
- Dependabot alerts and security updates

You then decide how it is used:

- **Apply** it to all repositories or to the ones you select. The features switch on in each of them.
- Make it the **default for new repositories**, so every new repository starts protected.
- **Enforce** it, which stops repository administrators from changing those settings on their own.

Configurations replace the old habit of clicking through each repository's settings, and they keep repositories consistent over time.

## Filtering: team, severity and age

A list of a few hundred repositories is still too long to act on. Filters narrow it down.

- **Team**: show only the repositories one team works on, with a filter such as `team:platform`. That tells you whose backlog you are looking at.
- **Severity**: put critical and high alerts first.
- **Age**: look at how long alerts have been open. An alert that has been open for months points to a process problem more than a new one does.

Combine them, for example one team's high severity code scanning alerts, and you get a list small enough to act on. The filter bar in each view suggests the qualifiers it supports.

## Security campaigns

Seeing the problem is half the work. The other half is getting many teams to fix it. A **security campaign** is a set of alerts you choose with a filter, often one class of problem such as SQL injection, across many repositories.

When you create a campaign, you give it:

- a name and a description that explains the risk
- a **due date**
- a **campaign manager**: the person developers contact with questions

Developers then see the campaign's alerts in their own repositories, with Copilot Autofix suggestions where they are available. Progress is tracked on the campaign page, so you can see how many alerts are fixed and which repositories are behind. A narrow campaign with a clear deadline usually works better than asking teams to "fix everything".

## Plan availability

What you see depends on your plan. On public repositories, many security features are available at no cost. On private repositories, they come with GitHub Secret Protection and GitHub Code Security. Which views, filters and campaign features your organization gets can change, so check the current GitHub documentation for your plan.

## Worked example

An organization called `my-org` wants every team covered and its worst alerts fixed.

1. In the coverage view, you filter to the platform team and find several repositories with no secret scanning or code scanning.
2. You apply a security configuration to those repositories and set it as the default for new repositories.
3. The scans run, and new alerts appear in the risk view.
4. You see that one kind of alert, SQL injection, appears in many repositories. You create a campaign for just that class, with a due date and a campaign manager.
5. As teams fix the alerts, the campaign shows progress, and the coverage view shows no gaps for that team.

The loop is always the same: find gaps, close them with a configuration, find hot spots, fix them with a campaign.

## Try it

You need to be an owner of a GitHub organization. A free organization with a public test repository works for most steps; some views may need a paid plan.

1. Open your organization's page and select the **Security** tab. If your plan does not include security overview, open one repository's **Security** tab instead and skip to step 4.
2. Open the **Coverage** view and note which features are enabled in each repository.
3. If your organization has a team, filter the view by that team.
4. Go to **Settings > Advanced Security > Configurations** (or **Code security** in some layouts) and create a new configuration. Name: `lab-baseline`. Turn on secret scanning and push protection, then save.
5. Apply `lab-baseline` to one test public repository only, using the option to apply it to selected repositories.
6. Return to the **Coverage** view and confirm the features now show as enabled for that repository.
7. Clean up: delete the `lab-baseline` configuration. The repository may keep the features it was given, so check the repository's own security settings and turn them off if you do not want them.

## Common mistakes

- Reading the risk view first and assuming a repository with no alerts is safe. Check coverage before you trust a zero.
- Turning features on one repository at a time instead of using a configuration, so settings drift apart.
- Applying a configuration without setting a default, so every new repository starts unprotected.
- Creating one huge campaign for every alert. Pick one class of alert, a due date and a named manager.
- Assuming every view is available on every plan. Check the current documentation.

## Key terms

- **Security overview**: organization-level pages that gather security alerts and settings from every repository.
- **Coverage view**: shows which security features are enabled in each repository.
- **Risk view**: shows open alerts per repository, by type.
- **Security configuration**: a named set of security settings you apply to many repositories, set as default and optionally enforce.
- **Security campaign**: a chosen set of alerts across repositories, with a due date, a manager and progress tracking.
- **Security manager**: an organization role that can see and manage security across all repositories.
