# Who sees and acts on alerts: roles, the security manager role and notifications

A developer pushes a commit that contains a cloud access key. Secret scanning raises an alert, and the developer gets an email. But a contractor with read access opens the **Security** tab and sees nothing. This is not a bug. It is GitHub's access model for security alerts, working as designed. When you understand that model, you can give the right people the right access.

## Why alert access is limited

A security alert describes a weakness that an attacker could use before you fix it. A secret scanning alert is even more sensitive, because it shows part of the leaked credential. So GitHub follows the principle of **least privilege**: each role sees only the alerts it needs.

The roles involved:

- **Repository base roles**: Read, Triage, Write, Maintain and Admin.
- **Organization owners**: full control of every repository in the organization, including all alerts.
- **Security managers**: an organization-level role for security teams.
- **Custom repository roles**: roles that an organization owner builds from a base role plus extra permissions.

## Default access by feature

This table summarizes the access requirements table in the GitHub documentation. GitHub adjusts it from time to time, so check the current version before you rely on a detail.

| Action | Read | Triage | Write | Maintain | Admin |
|---|---|---|---|---|---|
| See code scanning results on pull requests | Yes | Yes | Yes | Yes | Yes |
| See dependency review results on pull requests | Yes | Yes | Yes | Yes | Yes |
| List and dismiss code scanning alerts | No | No | Yes | Yes | Yes |
| View and close secret scanning alerts | No | No | Own commits only | Own commits only | Yes |
| View and dismiss Dependabot alerts | No | No | No | No | Yes |
| Give others access to alerts, change security settings | No | No | No | No | Yes |

The pattern is simple to remember:

- **Code scanning** follows write access. The people who change the code fix its alerts.
- **Secret scanning** is the strictest. Writers and maintainers see alerts only for secrets in their own commits.
- **Dependabot alerts** belong to admins by default.

If someone needs more, a repository admin can give extra people or teams access to alerts from the repository's code security settings.

## The security manager role

A central application security team often needs to see every repository. Making its members organization owners would give them far too much power. The **security manager** role is the least-privilege answer.

- An organization owner assigns it to users or teams, at organization level.
- It gives **read** access to every repository in the organization.
- Security managers can **view and manage security alerts** across those repositories.
- They can **manage security settings** for the organization's repositories and use **security overview**.
- They get **no write access** to code and cannot change other repository settings.

## Custom repository roles

When no base role fits, an organization owner can create a **custom repository role**. It starts from a base role (Read, Triage, Write or Maintain) and adds **fine-grained permissions**. Security permissions include, for example, viewing Dependabot alerts, dismissing or reopening Dependabot alerts, and viewing, dismissing or resolving secret scanning results.

A typical use is an "AppSec reviewer" role based on Read that can also view Dependabot alerts and secret scanning results, without being able to push code.

Custom repository roles are a GitHub Enterprise Cloud feature. Check the documentation for the current permission names and plan availability.

## Who gets notified

Seeing an alert and being told about it are different things.

| Feature | Who is notified |
|---|---|
| Secret scanning | The author of the commit that contains the secret, unless they ignore the repository, plus people with access to the alerts who watch the repository with security alerts (or all activity) turned on |
| Dependabot alerts | People with access to Dependabot alerts (by default, admins) who watch the repository with security alerts turned on |
| Code scanning | Results mainly appear as pull request checks and annotations, and in the Security tab |

## Notification and digest settings

You control how alerts reach you in two places:

- **The repository's Watch button**: choose **Watch > Custom**, tick **Security alerts** and select **Apply**. You get security alerts without every issue and pull request event.
- **Your personal settings**: profile picture > **Settings > Notifications**. The **Dependabot alerts** section lets you choose where alerts arrive, such as on GitHub or by email, and whether to get an email digest that summarizes alerts. Check the documentation for the current options.

A digest helps when many repositories raise alerts at once and single emails turn into noise.

## Worked example

One push to an organization repository:

1. A developer with **Write** access pushes a commit that contains a token. Secret scanning raises an alert. The developer, as commit author, gets an email and can see the alert because it came from their own commit.
2. The repository **admin** can see this alert and every other secret alert, and is emailed if they watch the repository with security alerts turned on.
3. The same push adds a vulnerable package. The Dependabot alert is visible to admins, organization owners and security managers. The developer sees it only if an admin has granted access.
4. CodeQL finds a problem in the same code. The developer can list and dismiss that code scanning alert, because write access covers code scanning.

## Try it

1. Open a repository you administer and select the **Security** tab. As an admin, you see all three alert types.
2. If the repository belongs to an organization, open **Settings > Collaborators and teams** and note each person's role. Use the table above to predict what each person can see.
3. Select **Watch > Custom**, tick **Security alerts** and select **Apply**.
4. Open your profile picture > **Settings > Notifications** and read the **Dependabot alerts** section. Choose your delivery options.
5. If you are an organization owner, open the organization's settings and find where organization roles are assigned. Read the security manager role's description, but don't assign it.
6. Clean up: set the repository's **Watch** setting back to what it was before step 3.

## Exam tips

- Read access shows code scanning and dependency review results on pull requests only. Listing and dismissing code scanning alerts needs **write**.
- Admins see all secret scanning alerts; writers and maintainers see only alerts from **their own commits**. The **commit author** is notified.
- "Manage alerts across the organization without write access to code" points to the **security manager** role, not organization owner.
- Custom repository roles add **fine-grained security permissions** to a base role.
- Read the wording carefully: being able to see an alert is not the same as being notified about it.

## Key terms

- **Least privilege**: giving each person only the access their work needs.
- **Security manager**: an organization role with read access to all repositories plus management of alerts and security settings.
- **Custom repository role**: a role built from a base role plus extra permissions.
- **Fine-grained permission**: one specific right, such as viewing Dependabot alerts, added to a custom role.
- **Watching**: following a repository so you receive its notifications; **Custom** lets you pick security alerts only.
- **Email digest**: one email that summarizes alerts instead of one email per alert.
