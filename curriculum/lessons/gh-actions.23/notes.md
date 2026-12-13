# Runner groups, networking and IP allow lists

Your organization has a powerful self-hosted runner with access to the internal network. A test repository someone created last week should not be able to run jobs on it. You need a way to say which repositories may use which runners. You also need to know how runners get through your firewall, and what to check when something stops working.

## What a runner group is

A **runner group** is a set of self-hosted runners that share one access policy. You don't decide access runner by runner. You decide it once for the group.

- At the **organization** level, a group's policy lists the repositories that may send jobs to its runners: all repositories, or only selected ones.
- At the **enterprise** level, a group is shared with organizations instead. Each organization can then narrow repository access further for the group it inherits.
- Every runner sits in **exactly one group** at a time. New runners go into the group called **Default** unless you choose another one. You can move a runner between groups later.
- Runners in a group are **not available to public repositories** unless you tick the option that allows them. This protects you from jobs started by strangers through fork pull requests.

Every organization has a Default group. Whether you can create extra groups, and whether you can limit a group to selected workflows (for example one reusable workflow), depends on your plan. Check the current documentation.

You manage organization groups under **Settings > Actions > Runner groups**.

| Level | Managed by | Grants access to |
|---|---|---|
| Enterprise runner group | Enterprise owners | Selected organizations |
| Organization runner group | Organization owners | All or selected repositories |
| Repository runner | Repository admins | Only that repository (no groups) |

## Worked example: three repositories, one group

An organization owner creates a group named `build-runners` and sets its repository access to **Selected repositories**: `payments` and `storefront`. A third repository, `sandbox`, is not on the list.

- Jobs from `payments` and `storefront` can run on the group's runners.
- Jobs from `sandbox` can never land on those runners, even if they ask for the right labels.

If the enterprise also shares a group with this organization, the owner sees it as an inherited group and can set repository access for it in the same way.

## Sending a job to a group

In a workflow, you write `runs-on` as a mapping. The `group` key names the runner group. The `labels` key narrows the choice: the runner must be in that group and carry every label in the list.

```yaml
on: push
jobs:
  build:
    runs-on:
      group: build-runners
      labels: [self-hosted, linux]

    steps:
      - uses: actions/checkout@v5
      - run: npm test
```

After that, the steps run as normal once a matching runner picks up the job.

When you register a runner, the config script takes a `--runnergroup` option, so the runner joins the right group from the start. Copy the URL and token from the **New self-hosted runner** page and replace the placeholder:

```bash
./config.sh --url https://github.com/my-org --token <TOKEN-FROM-THE-UI> --runnergroup build-runners --labels linux
```

## Networking: how runners reach GitHub

A self-hosted runner opens **outbound** connections to GitHub over HTTPS (port 443) and asks for work. GitHub never connects in to the runner. So:

- You don't open any **inbound** ports on the runner machine.
- Your firewall or proxy only needs to allow the GitHub domains listed in the documentation for self-hosted runner communication. Check the current list there, because it changes.

## IP allow lists and GitHub-hosted runners

Some enterprises turn on an **IP allow list**. Then only listed IP addresses can reach the organization's resources, and that includes your runners. Each self-hosted runner's outgoing address must be on the list.

**GitHub-hosted runners** use large, shared address ranges that change over time. GitHub publishes them through the meta API endpoint, but they are hard to keep in an allow list. You can look at them with the GitHub CLI:

```bash
gh api meta --jq '.actions | length'
```

This prints the number of address ranges currently listed for Actions. It is usually a large number, which is why it is a poor fit for an allow list.

When you need fixed addresses, the documentation points you to **larger runners** with static IP ranges, or to **private networking** that places hosted runners inside your own cloud network. Availability depends on your plan, so check the current documentation.

## Troubleshooting: offline runner vs queued job

Two problems look alike but have different causes: a runner that shows as **Offline** on the Runners page, and a job that stays **Queued** with a message that it is waiting for a runner.

| Runner shows Offline | Job stuck in Queued |
|---|---|
| The machine or runner service has stopped | No online runner has every label in `runs-on`, often a typo |
| A firewall or proxy blocks traffic to GitHub | The repository is not allowed in the runner group |
| Connection errors appear in the `_diag` logs | The group does not allow public repositories |
| Outdated runner software that cannot update itself | Every matching runner is busy, so the job waits its turn |

Useful checks on the runner machine:

- On Linux, if you installed the runner as a service, run `sudo ./svc.sh status` in the runner folder.
- Read `Runner_*.log` and `Worker_*.log` in the `_diag` folder inside the runner folder.
- If you turned off automatic updates, keep the runner version current. GitHub stops sending jobs to runners that are too old.

GitHub also removes a self-hosted runner automatically if it has not connected for a long period. Check the current documentation for the exact period.

## Try it

You can see a queued job in any personal repository on a free account.

1. Open a test repository you own and add the file `.github/workflows/queue-test.yml`:

```yaml
name: Queue test
on: workflow_dispatch
jobs:
  wait:
    runs-on: [self-hosted, no-such-label]
    steps:
      - run: echo "This step never runs"
```

2. Commit it to the default branch.
3. Go to **Actions > Queue test > Run workflow** and start a run.
4. Open the job. You'll see it waiting for a runner to pick it up, because no runner has the label `no-such-label`.
5. Select **Cancel workflow**.
6. If you own an organization, open **Settings > Actions > Runner groups**, select **Default** and read its repository access and the option for public repositories. Change nothing.
7. Run `gh api meta --jq '.actions | length'` and note how many ranges are listed.
8. Clean up: delete `queue-test.yml`, and delete the cancelled run from the Actions tab if you want a clean history.

## Exam tips

- A runner belongs to one group at a time. New runners land in the Default group unless you pick another.
- Organization groups grant access to repositories; enterprise groups grant access to organizations.
- Runner groups block public repositories by default. A public repo's job waiting forever is a classic exam scenario.
- A job stuck in Queued: check labels, group repository access and runner availability. A runner shown as Offline: check the machine, the service, the network and the `_diag` logs.
- Hosted runner IPs change. For an IP allow list, think larger runners with static IPs, private networking or self-hosted runners.

## Key terms

- **Runner group**: a set of self-hosted runners with one access policy.
- **Default group**: the group new runners join unless you choose another.
- **Repository access policy**: the list of repositories (or organizations) a group serves.
- **IP allow list**: a setting that only lets listed IP addresses reach an organization's resources.
- **Meta API**: the endpoint where GitHub publishes its IP ranges.
- **Larger runner**: a GitHub-hosted runner with more resources and options such as static IP ranges.
- **`_diag` folder**: where a self-hosted runner writes its diagnostic logs.
