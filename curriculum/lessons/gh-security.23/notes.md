# GHAS on GitHub Enterprise Server and enterprise policies

Your company runs GitHub on its own servers. A team turns on code scanning. The CodeQL workflow starts, and then it waits in the queue and never runs. The settings look right. What is missing is something GitHub.com provides without asking: a machine to run the job.

GitHub Advanced Security (GHAS) works on GitHub Enterprise Server (GHES), but you supply several pieces yourself. This page covers those pieces and how enterprise policies control who can use the features.

## What changes when you host GitHub yourself

GitHub Enterprise Server is the edition of GitHub that your organization installs and runs in its own data centre or cloud account. Compared with GitHub Enterprise Cloud:

- **You choose when to upgrade.** New security features reach you with each GHES release, not continuously. Always read the documentation for your server version.
- **A site administrator turns features on.** This is the person who manages the instance itself.
- **You provide the runners.** GHES cannot use GitHub-hosted runners.
- **Advisory data has to be synced in** from GitHub.com.

On recent GHES versions, the features may appear as two products, GitHub Secret Protection and GitHub Code Security. Older versions show a single GitHub Advanced Security option. Check the documentation for your version.

## Step 1: the licence and the Management Console

The Management Console is the administration site for the instance (for example `https://ghes.example.com/setup`).

1. The instance needs a licence file that includes GHAS (or Secret Protection and Code Security).
2. In the Management Console, under the **Security** settings, select the features to enable, such as secret scanning, code scanning and the dependency graph.
3. Click **Save settings**.

Saving settings can restart services on the instance, which users may notice, so plan the change for a maintenance window.

Enabling a feature here only makes it **available**. Organizations and repositories still turn it on, for example with security configurations.

## Code scanning on Enterprise Server

CodeQL code scanning runs as a GitHub Actions workflow, with default setup or advanced setup. On GHES that means:

- **GitHub Actions must be enabled** on the instance. Actions on GHES needs external storage for logs and artifacts.
- **Self-hosted runners** must be registered and online. Without them, scanning jobs stay queued.
- **The CodeQL action must be available.** GHES ships with its own copy of the CodeQL action, tied to its release. To use newer versions, let the instance use actions from GitHub.com through GitHub Connect, or copy them in with the `actions-sync` tool.

If you run CodeQL in another CI system, you can upload the results as SARIF instead. Code scanning still has to be enabled.

## Dependabot on Enterprise Server

Dependabot alerts depend on the GitHub Advisory Database, which lives on GitHub.com. GHES reaches it through **GitHub Connect**, a link between your instance and a GitHub Enterprise Cloud account.

- An enterprise owner enables GitHub Connect and its Dependabot option.
- The instance then downloads advisory data regularly. Your code is not sent to GitHub.com.
- With the dependency graph enabled, the server matches the advisories against your manifests and raises Dependabot alerts.
- Dependabot security updates and version updates run on GitHub Actions, using self-hosted runners set up for Dependabot, and open pull requests. Check the documentation for the runner requirements.

## Enterprise policies

The enterprise account sits above organizations. Enterprise owners set policies that every organization must follow. For code security, a policy can:

- allow the features in all organizations, in selected organizations, or in none;
- decide whether repository administrators may enable the features themselves.

The policy page names have changed over time (look under **Policies** in the enterprise settings), so check the documentation for your version.

## The active committers report

GHAS licences are counted by **active committers**: unique people whose commits were pushed to a repository with the licensed features enabled in the last 90 days. Each person counts once across the enterprise, however many repositories they work in.

From the enterprise licensing or billing pages you can download the active committers report as a CSV file. Read it before you widen a rollout, to see who would be counted.

## Enterprise Cloud, Enterprise Server and Enterprise Managed Users

| | Enterprise Cloud | Enterprise Server |
|---|---|---|
| Hosting | By GitHub | By you |
| Runners | GitHub-hosted or self-hosted | Self-hosted only |
| Advisory data | Built in | Through GitHub Connect |
| New features | Arrive continuously | Arrive with upgrades |

**Enterprise Managed Users (EMU)** is not a third product. It is a mode of Enterprise Cloud where your identity provider creates and controls the user accounts. Managed users cannot create public repositories, so their code lives in private or internal repositories, where most GHAS features need a licence.

## Worked example: a readiness checklist

A team on GHES wants CodeQL and Dependabot. The administrator checks, in order:

1. The licence includes the features.
2. Management Console, **Security**: code scanning, secret scanning and the dependency graph are selected and saved in a maintenance window.
3. GitHub Actions is enabled, with external storage.
4. Self-hosted runners are online for scanning jobs and for Dependabot.
5. The CodeQL action is current enough, through GitHub Connect or `actions-sync`.
6. GitHub Connect is enabled with its Dependabot option.
7. The enterprise policy allows the features in the team's organization.
8. The active committers report shows the expected licence use.

## Try it

You probably do not have a GHES instance. You can practise the policy and licence parts in an enterprise account, for example a GitHub Enterprise Cloud trial.

1. Open your enterprise account settings and go to **Policies**.
2. Find the code security policy page. Read the options for organizations and for repository administrators. Do not change them.
3. Open the licensing or billing page and find the active committers report. Download it and read the columns.
4. Open the GitHub Enterprise Server documentation for the newest release. Find the pages on enabling GHAS, GitHub Connect and Dependabot, and compare them with the checklist above.
5. Clean up: delete the downloaded CSV file if it contains real names. If you started a trial only for this, it ends on its own when the trial period finishes.

## Exam tips

- A queued CodeQL job on GHES usually means no self-hosted runner is online. GHES cannot use GitHub-hosted runners.
- Dependabot alerts on GHES need GitHub Connect and the dependency graph. GitHub Connect does not send your code to GitHub.com.
- The site administrator enables features in the Management Console. That makes them available; organizations and repositories still turn them on.
- Active committers are unique people over the last 90 days, counted once across the enterprise.
- Enterprise Managed Users is a mode of Enterprise Cloud, not a separate deployment.

## Key terms

- **GitHub Enterprise Server (GHES):** GitHub installed and run by your organization.
- **Management Console:** the administration site for a GHES instance.
- **Site administrator:** the person who manages the GHES instance.
- **GitHub Connect:** a link between a GHES instance and a GitHub Enterprise Cloud account.
- **actions-sync:** a tool that copies actions from GitHub.com to a GHES instance.
- **Active committer:** a unique person whose commits were pushed to a repository with licensed features in the last 90 days.
- **Enterprise Managed Users:** an Enterprise Cloud mode where your identity provider controls the accounts.
