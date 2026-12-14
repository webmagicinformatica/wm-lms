# Set up your practice environment: account, free organization and Codespaces

Picture this. You reach a lab on runner groups, open your settings, and the option you need is not there. That happens when you practise only in a personal account. Some GitHub Actions settings exist only at organization level.

You can avoid that by setting up three things before any lab: a fork of the sample app, a free organization, and a Codespace you know how to stop. All three fit a free GitHub account.

## What you need and why

| Piece | What it is | Used for |
|---|---|---|
| Fork | Your own copy of the sample Node.js API, in your personal account | Trigger, job graph, caching, custom action and security labs |
| Free organization | A shared account that owns repositories and holds settings for many of them | Actions policies, workflow templates, runner groups, organization secrets, reusable workflows called from several repositories |
| Codespace | A cloud development environment that opens in your browser, with an editor and a terminal | Labs that need a terminal, and running your own runner |
| Free allowances | The free Actions minutes and Codespaces hours on your account | Keeping every lab at no cost |

## Fork the sample app and enable Actions

A **fork** is your own copy of someone else's repository. You can change it and run workflows in it freely.

1. Open the sample app repository from the link on this page.
2. Select **Fork**. Owner: your personal account. Leave **Copy the main branch only** as it is.
3. Select **Create fork**.
4. Open the **Actions** tab on your fork.

GitHub disables workflows on a new fork, so you see the message "Workflows aren't being run on this forked repository" instead of a list. This stops someone else's workflows from running on your account before you have read them. Select **I understand my workflows, go ahead and enable them**.

From now on, a push to your fork can start a run. If nothing ever runs, this button is the first thing to check. You can also confirm that **Settings > Actions > General > Actions permissions** allows the actions you need.

## Create a free organization

An **organization** is a shared account that owns repositories. Some labs need settings that only exist there:

- **Actions policies**, which control which actions may run.
- **Organization workflow templates**, which live in a special repository called `.github` inside the organization.
- **Runner groups** and **organization secrets**, which decide which repositories can use a runner or a secret.

To create one:

1. Select your profile picture (top right) > **Your organizations** > **New organization**.
2. Choose the **Free** plan (**Create a free organization**).
3. Organization name: something unique, for example `<your-username>-lab`.
4. Contact email: your own address. This organization belongs to: **My personal account**.
5. Finish the setup. You can skip adding members.

Keep the lab repositories in this organization **public**. Some organization features depend on your plan and on repository visibility. If a setting is missing, check the current GitHub documentation for your plan.

## Codespaces: free hours and stopping

To start a Codespace, open your fork and select **Code > Codespaces > Create codespace on main**. To choose the machine size, use **Code > Codespaces > ... > New with options**.

Personal accounts get a monthly free amount of compute, measured in **core hours**, plus some storage. Check the current billing documentation for the exact amounts. Core hours count every processor core, so a two-core machine lasts twice as long as a four-core one. Choose the smallest machine type.

Closing the browser tab does not stop a Codespace. It keeps running until an idle timeout stops it. You can see that timeout under **Settings > Codespaces > Default idle timeout**. So stop it yourself after every lab:

- Go to `https://github.com/codespaces`, select **...** next to the codespace, then **Stop codespace**.
- A stopped Codespace uses no compute, but its storage still counts until you **Delete** it.

The same from any terminal with the GitHub CLI:

```bash
# See your codespaces and their state
gh codespace list

# Stop one (you choose it from a list)
gh codespace stop

# Delete one you no longer need
gh codespace delete
```

If `gh` reports a missing scope, run `gh auth refresh -h github.com -s codespace` and try again.

## Keep labs inside the free Actions minutes

| Public repository | Private repository |
|---|---|
| Standard GitHub-hosted runners are free | Uses the plan's included monthly minutes |
| Best choice for these labs | Windows and macOS runners use minutes faster than Linux |

Good habits:

- Keep your fork and lab repositories public and use Linux runners.
- Cancel any run that hangs instead of waiting for it.
- Check your usage in **Settings > Billing and licensing**.
- Do not add a payment method or a paid budget for these labs. Check the current pricing page if you are unsure.

Later topics, such as path filters, caching and concurrency, also reduce the minutes a run uses.

## Worked example: one lab session

Asha opens her fork, creates a codespace on main with the smallest machine, edits a workflow and pushes. The run starts on a Linux hosted runner in her public fork, so it uses no paid minutes. When the lab is done, she runs `gh codespace stop`. A week later, after her work is pushed, she deletes that codespace to free the storage.

## Try it

1. Fork the sample app into your personal account.
2. On the fork, open **Actions** and enable workflows.
3. Create a free organization named `<your-username>-lab`.
4. On the fork, create a codespace on main with the smallest machine type.
5. In the codespace terminal, run `gh codespace list`. You should see one codespace with the state **Available**.
6. Open `https://github.com/codespaces` and check the machine type shown.
7. Clean up: stop the codespace. Keep the fork and the organization; the labs use them.

## Common mistakes

- Leaving workflows disabled on the fork, then wondering why pushes start no runs.
- Picking a paid plan or a trial when creating the organization.
- Closing the browser tab and assuming the Codespace has stopped.
- Choosing a larger machine, which uses core hours faster.
- Making lab repositories private, so runs count against included minutes.

## Key terms

- **Fork**: your own copy of another repository.
- **Organization**: a shared account that owns repositories and organization-level settings.
- **Codespace**: a cloud development environment that opens in the browser.
- **Core hours**: Codespaces compute measured as cores multiplied by hours running.
- **GitHub-hosted runner**: a machine GitHub provides to run your jobs.
- **Idle timeout**: the period of inactivity after which a Codespace stops by itself.
