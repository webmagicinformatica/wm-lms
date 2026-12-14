# Organizations, teams and repository roles

A small company moves its code to GitHub. Five developers write code every day, a designer sorts bug reports, and a contractor needs one repository for a month. The fastest setup is to make everyone an admin. It is also the riskiest. One mistake, or one stolen account, can delete a repository or change who has access.

The better approach is **least privilege**: give each person only the access they need for the work in front of them. GitHub gives you four building blocks for this: organizations, teams, repository roles and base permissions.

## Personal accounts and organizations

Every repository has an owner. That owner is either a personal account or an organization.

| | Personal account | Organization |
|---|---|---|
| Who owns it | One person | A shared account with one or more owners |
| Who else gets access | Collaborators you invite | Members, teams and outside collaborators |
| Access levels | Collaborators can read and push | Five repository roles |
| Best for | Your own projects | Teams, companies and open-source groups |

An **organization** is a shared account where people work on repositories together. Organizations have a free plan, so even a small team can create one. Plans differ in features, so check the current GitHub plans page before you depend on a specific feature.

## Teams and nested teams

Inside an organization, you rarely give access person by person. You create **teams**, which are groups of organization members, such as `web` or `platform`.

- Give a team a role on a repository, and every member of the team gets that access.
- When someone joins or leaves, change the team instead of every repository.
- Mention a team, for example `@my-org/web`, in an issue or pull request to notify all its members at once.
- Teams can be **nested**. A child team such as `web-frontend` sits under a parent team such as `web` and inherits the parent's repository access.

## The five repository roles

In an organization repository, each person or team gets one of five roles. Each role includes what the role before it allows.

| Role | Typical person | What it allows |
|---|---|---|
| Read | People who only need to see the code | View and clone the code, open issues, comment |
| Triage | People who organise issues | Manage issues and pull requests (labels, assignees, closing and reopening) without pushing code |
| Write | Developers | Push to the repository and merge pull requests, subject to any branch rules |
| Maintain | Project or release leads | Manage the repository and some of its settings, without sensitive or destructive actions such as deleting the repository or managing access |
| Admin | Very few people | Full control, including security settings, managing access and deleting the repository |

Some paid plans also allow custom repository roles. Check the current documentation if you need one.

## Base permissions and outside collaborators

A member's access to an organization repository can come from three places:

1. **Base permission**: a default role that every organization member gets on every repository in the organization. The options are No permission, Read, Write and Admin. You set it in the organization's **Settings > Member privileges > Base permissions**.
2. **Team membership**: the role each of the person's teams has on the repository.
3. **A direct role**: a role given to that person on one repository.

When these sources disagree, GitHub uses the **highest** one. A base permission of Admin cannot be reduced by giving someone's team Read. That is why many organizations choose Read or No permission as the base, then add more access through teams.

An **outside collaborator** is someone who is not a member of the organization but has access to one or more of its repositories. The base permission does not apply to them, and they cannot be added to teams. This fits a contractor who needs one repository.

## Worked example

The organization `my-org` sets its base permission to Read. The `web` team gets Write on the `website` repository, so its child team `web-frontend` gets Write too. A volunteer who sorts issues gets Triage directly.

You can do this on the repository's **Settings > Collaborators and teams** page, or from the terminal with `gh api`, which calls the GitHub REST API:

```bash
# Give one person triage on one repository
gh api --method PUT \
  repos/my-org/website/collaborators/octo-helper \
  -f permission=triage

# Give a team write on the same repository
gh api --method PUT \
  orgs/my-org/teams/web/repos/my-org/website \
  -f permission=push
```

The first command gives the user `octo-helper` the Triage role on `website`. If that person is not an organization member, they are invited as an outside collaborator, and the command may print the invitation details. The second command gives the `web` team Write access and prints nothing on success. Notice the API names: `pull` means Read and `push` means Write, while `triage`, `maintain` and `admin` keep their names. You need admin access to the repository to run these commands.

## Inviting a collaborator to a personal repository

1. Open the repository and select **Settings**.
2. Under **Access**, select **Collaborators**, then **Add people**.
3. Search for the person's GitHub username and send the invitation.
4. The person must accept the invitation before they get access.

There is no role menu here. Collaborators on a personal repository can read and push, so invite only people you trust with the code. When you need finer roles, keep the work in an organization.

## Try it

1. Sign in to GitHub, select **+** at the top right, then **New organization**, and choose the **Free** plan. Give it any unique name, for example `my-org-practice` plus your initials, and skip inviting members.
2. In the organization, create a private repository named `access-demo` with a README.
3. Open the organization's **Teams** tab, select **New team** and create a team named `web`. Create a second team named `web-frontend` and set **Parent team** to `web`.
4. Open `access-demo`, then **Settings > Collaborators and teams > Add teams**. Choose `web` and give it the **Write** role. Open the role list and read the five options.
5. Open the organization's **Settings > Member privileges** and look at **Base permissions**. Set it to **Read** or **No permission**.
6. Clean up: open the organization's **Settings > General**, scroll to the danger zone, select **Delete this organization** and follow the prompts.

## Common mistakes

- Setting the base permission to Write or Admin for convenience, which gives every member that access to every repository.
- Giving Admin when Maintain or Write is enough.
- Expecting a team role of Read to limit someone whose base permission is higher. The highest role always wins.
- Making a short-term contractor an organization member, so the base permission gives them every repository, instead of adding them as an outside collaborator.
- Granting access person by person, then forgetting to remove it when someone leaves. Teams make this one change.

## Key terms

- **Least privilege**: giving each person only the access they need.
- **Organization**: a shared GitHub account that owns repositories for a group.
- **Team**: a group of organization members that can be given a role on repositories.
- **Nested team**: a child team that inherits its parent team's repository access.
- **Repository role**: Read, Triage, Write, Maintain or Admin.
- **Base permission**: the default role every organization member gets on every repository.
- **Outside collaborator**: a non-member with access to specific organization repositories.
- **Collaborator**: a person invited to a personal repository, with read and push access.
