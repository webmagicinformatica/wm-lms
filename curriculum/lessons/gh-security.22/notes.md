# Security configurations: enable GHAS at scale

Picture an organization with eighty repositories. An auditor asks a simple question: is push protection turned on in every one of them? Checking each repository by hand is slow, and fixing them one by one is worse. Security configurations let you answer that question and fix the gaps from one place.

## What a security configuration is

A **security configuration** is a named set of security settings. You create it once at the organization level and attach it to repositories. Think of a building-wide policy, instead of walking into every flat and adjusting each thermostat by hand.

- Organization owners and security managers can create and apply configurations.
- Each repository has at most one configuration attached at a time.
- Enterprises can also create configurations at the enterprise level.

You find them in the organization's **Settings**, in the **Security** section, under **Advanced Security > Configurations**. Older layouts call this page **Code security**. GitHub moves these pages from time to time, so check the current documentation if the names differ.

## GitHub-recommended vs custom configurations

| | GitHub-recommended | Custom |
|---|---|---|
| Who builds it | GitHub | You |
| Can you edit it | No, you can only apply it | Yes, at any time |
| Good for | A quick, sensible start | Different settings for different groups of repositories |

A common pattern is to start with the GitHub-recommended configuration. You then move to custom configurations when, for example, public and private repositories need different settings.

## What a configuration sets

A custom configuration can cover:

- the **dependency graph**, Dependabot alerts and Dependabot security updates
- **secret scanning** and **push protection**, so leaked credentials are found and new ones are blocked at push time
- **code scanning** with CodeQL default setup, so nobody has to write a workflow file
- **private vulnerability reporting**, so researchers can report a problem to you privately

For each feature you choose **Enabled**, **Disabled** or **Not set**. Not set leaves the repository's own setting alone. The list of options grows over time, so check the documentation for the current set.

## Applying a configuration

From the configurations page you can apply a configuration to all repositories, to only the repositories without a configuration, or to repositories you select from the list with filters. Before anything changes, a confirmation dialog appears. When you confirm, the configuration is attached and its features are switched on in each chosen repository.

You can also make a configuration the **default for new repositories**: for all new repositories, only public ones, or only private and internal ones. Every repository created later then starts with the same baseline.

## Enforcement

Without enforcement, a repository admin can still change the settings in their own repository, and that repository drifts away from the baseline. When you turn on **enforcement**, repository admins can no longer change the settings the configuration controls. In the repository's settings those options are locked, and the page shows that an organization configuration manages them.

## Global settings

Some choices don't belong to any one configuration. They sit on the **Global settings** page and apply across the whole organization. Examples:

- **Push protection bypass**: name the roles or teams who review bypass requests, instead of letting every developer bypass on their own.
- **A custom link in the block message**: point developers to your internal guidance on handling secrets.
- **Dependabot and code scanning options**, such as whether Copilot Autofix is offered.

These options change often; check the current documentation.

## Checking licence impact

On public repositories these features don't use licences. For private and internal repositories, GitHub Secret Protection and GitHub Code Security are counted by **active committer**. The apply dialog estimates how many licences the change is likely to use, so read it before you confirm. For prices and plan details, check the current pricing page.

## Enterprise-level configurations

Enterprise owners can create configurations at the enterprise level and apply them to repositories across the organizations in the enterprise. This gives one baseline for the whole company. Check the documentation for how enterprise and organization configurations work together on your plan.

## Worked example

The organization `my-org` has a mix of public and private repositories, and coverage is patchy.

1. The security team creates a custom configuration named `baseline` with secret scanning, push protection, Dependabot alerts and security updates, and code scanning default setup enabled.
2. They apply it to all repositories, read the licence estimate in the dialog, and confirm.
3. They set `baseline` as the default for new repositories.
4. They turn on enforcement. Later, a repository admin tries to switch off push protection and finds the setting locked.
5. Security overview now shows the same baseline everywhere, and the configuration changes appear in the organization audit log.

The same steps work through the REST API. Your token needs organization admin rights (`gh auth refresh -s admin:org`). Field names can change, so check the REST API documentation.

```bash
gh api --method POST /orgs/my-org/code-security/configurations \
  -f name='baseline' \
  -f description='Organization security baseline' \
  -f dependency_graph=enabled \
  -f dependabot_alerts=enabled \
  -f dependabot_security_updates=enabled \
  -f secret_scanning=enabled \
  -f secret_scanning_push_protection=enabled \
  -f code_scanning_default_setup=enabled \
  -f private_vulnerability_reporting=enabled \
  -f enforcement=enforced

# Replace CONFIG_ID with the "id" value from the response above
gh api --method POST /orgs/my-org/code-security/configurations/CONFIG_ID/attach -f scope=all
gh api --method PUT /orgs/my-org/code-security/configurations/CONFIG_ID/defaults -f default_for_new_repos=all
```

## Try it

Use a free organization and a public repository, so nothing uses a licence.

1. Create a public repository in your organization named `config-test`, with a README.
2. Open the organization's **Settings > Advanced Security > Configurations** and select **New configuration**. Name: `baseline-public`.
3. Set the dependency graph, Dependabot alerts, secret scanning, push protection and code scanning default setup to **Enabled**. Under the policy options, set enforcement to **Enforce**, then save.
4. In the repository list on the same page, select `config-test`, apply `baseline-public`, read the dialog and confirm.
5. Open `config-test` **Settings** and try to turn off push protection. Note that it is locked.
6. Clean up: delete the `baseline-public` configuration and delete the `config-test` repository.

## Exam tips

- The GitHub-recommended configuration can be applied but not edited. Build a custom configuration when you need different settings.
- "Admins must not be able to turn it off" points to enforcement. "Repositories created later" points to the default for new repositories.
- A repository has only one configuration attached at a time.
- Organization-wide choices, such as who reviews push protection bypass requests and the block-message link, live in global settings, not in a configuration.
- For private and internal repositories, read the licence estimate in the apply dialog before you confirm.

## Key terms

- **Security configuration**: a named set of security settings attached to repositories.
- **GitHub-recommended configuration**: a configuration maintained by GitHub that you can apply but not edit.
- **Custom configuration**: a configuration you build and edit yourself.
- **Enforcement**: stops repository admins changing the settings a configuration controls.
- **Global settings**: organization-wide security options outside any configuration.
- **Active committer**: the unit used to count licences for private and internal repositories.
