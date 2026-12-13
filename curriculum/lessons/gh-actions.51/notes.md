# Managing runners, secrets and variables across an organization

Picture an organization with fifty repositories and four teams. Each team has pasted the same deploy token into a dozen repos, nobody is sure which repos can send jobs to the team's build machines, and the Actions bill is a surprise every month. GitHub gives you organization-level controls for all three problems. This lesson shows how to use them so each team gets exactly what it needs and nothing more.

## Why manage these at organization level

Repository settings work well for one repo. At fifty repos they cause three problems:

- **Copies drift.** A token rotated in one repo is still old in another.
- **Access is unclear.** You can't easily answer "which repos can use this runner or read this secret?"
- **Costs are hidden.** Spend is spread across many places.

At organization level you manage four things: **runner groups**, **organization secrets**, **organization variables**, and **usage and billing**.

## Runner groups by team

A *runner group* is a named set of self-hosted runners with its own access rules. Every organization has a group called **Default**. A new self-hosted runner joins Default unless you choose another group.

To create a group, go to **Organization Settings > Actions > Runner groups > New runner group**. Whether you can create extra groups depends on your GitHub plan, so check the current documentation. For each group you set:

- **Group name**, for example `payments-runners`.
- **Repository access**: all repositories, or **selected repositories** only.
- **Allow public repositories**: off by default. Leave it off. A public repo accepts pull requests from forks, and those could run untrusted code on your machines.
- **Workflow access**: on some plans you can also limit a group to selected workflows.

A common pattern is one group per team, each limited to that team's repos. A job from a web repo then can't land on a payments machine, even if the labels match.

To register a runner straight into a group, add `--runnergroup` when you configure it (the rest of the command is copied from the New self-hosted runner page):

```bash
./config.sh --url https://github.com/my-org --token <registration-token> --runnergroup payments-runners --labels linux
```

In a workflow, target the group with the `group` key under `runs-on`. Labels narrow the choice further:

```yaml
jobs:
  deploy:
    runs-on:
      group: payments-runners
      labels: [self-hosted, linux]
    steps:
      - run: echo "Running on $RUNNER_NAME"
```

The job runs only on a runner that is in the group and has both labels. If the repository is not allowed to use the group, no runner can pick the job up, so check the group's repository access first.

## Organization secrets and variables

Create them at **Organization Settings > Secrets and variables > Actions**, on the **Secrets** or **Variables** tab. Each one has a **repository access** setting:

| Access setting | Who can read it |
|---|---|
| All repositories | Every repo in the organization |
| Private repositories | Private and internal repos, not public ones |
| Selected repositories | Only the repos on an explicit list |

**Selected repositories** is the least-privilege choice. You update the list as teams and repos change, instead of editing fifty repos.

Points to remember:

- If a repository has its own secret or variable with the same name, the **repository value wins**. An environment value wins over both.
- Workflows read variables through the `vars` context (`${{ vars.REGISTRY }}`) and secrets through `secrets`.
- Secret values are write-only: you can replace them, but no UI or API returns them. Variable values can be read back.
- Managing organization secrets needs an organization owner, or a role or token with permission for organization secrets.
- Which plans can use organization secrets in private repositories can change; check the current documentation.

## Automating with gh and the REST API

Clicking through settings for fifty repos doesn't scale, so script it. The `gh` command line tool covers the common cases:

```bash
# Org secret for two selected repos, value read from a file
gh secret set NPM_TOKEN --org my-org --visibility selected --repos octo-app,octo-api < npm-token.txt

# Org variable for every repo
gh variable set REGISTRY --org my-org --visibility all --body "registry.example.com"

# List org secrets with their visibility (values are never returned)
gh api /orgs/my-org/actions/secrets --jq '.secrets[] | {name, visibility}'
```

Reading the secret from a file keeps it out of your shell history. The useful REST endpoints are:

| Task | Endpoint |
|---|---|
| List or create org secrets | `GET` / `PUT /orgs/{org}/actions/secrets/{secret_name}` |
| Get the key to encrypt a secret | `GET /orgs/{org}/actions/secrets/public-key` |
| Set a secret's selected repos | `PUT /orgs/{org}/actions/secrets/{secret_name}/repositories` |
| Create or update org variables | `POST /orgs/{org}/actions/variables`, `PATCH /orgs/{org}/actions/variables/{name}` |
| List runner groups and runners | `GET /orgs/{org}/actions/runner-groups`, `GET /orgs/{org}/actions/runners` |

When you call the secrets API yourself, you must first encrypt the value with the organization's public key. The `gh` tool does that step for you.

## Monitoring usage and billing

In organization settings, the billing and usage pages show Actions minutes and storage for the whole organization. You can break usage down by repository and runner type, and download a report. Windows and macOS hosted runners use minutes faster than Linux ones. Set a budget with alerts so a runaway workflow can't surprise you. Menu names, how self-hosted minutes are counted, and prices change, so check the current documentation and pricing page.

## Try it

1. In a test organization you own, create two public test repos, `octo-app` and `octo-api`.
2. Go to **Organization Settings > Secrets and variables > Actions > Variables > New organization variable**. Name: `GREETING`. Value: `hello`. Repository access: **Selected repositories**, then choose `octo-app` only.
3. In both repos, add `.github/workflows/show-var.yml`:

```yaml
name: Show org variable
on: workflow_dispatch
jobs:
  show:
    runs-on: ubuntu-latest
    steps:
      - run: echo "GREETING is '${{ vars.GREETING }}'"
```

4. Run it from the **Actions** tab in each repo. In `octo-app` the log shows `GREETING is 'hello'`. In `octo-api` it shows `GREETING is ''`, because that repo is not on the list.
5. Clean up: delete the `GREETING` variable and the two workflow files, or delete the test repos.

## Exam tips

- Know the three access settings for organization secrets and variables, and that **Selected repositories** is the least-privilege answer.
- A repository secret or variable with the same name overrides the organization one; an environment one overrides both.
- Runner groups control **which repositories** can use which self-hosted runners; new runners go to the **Default** group.
- Public repository access for a runner group is off by default, and should stay off.
- Target a group with `runs-on: group:`, optionally with `labels`.

## Key terms

- **Runner group**: a named set of self-hosted runners with its own repository access rules.
- **Organization secret**: an encrypted value defined once and shared with chosen repositories.
- **Organization variable**: a non-sensitive value shared the same way and read with `vars`.
- **Repository access**: the setting that decides which repositories can use a group, secret or variable.
- **Budget**: a spending limit with alerts for metered usage such as Actions minutes.
