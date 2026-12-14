# Self-hosted runners: when, how, and the risks

Your tests need a GPU. Or they must reach a database that only exists inside your company network. A GitHub-hosted runner can't do either of these things. The answer is to bring your own machine: a **self-hosted runner**.

## What a self-hosted runner is

A runner is the machine that executes a job. A self-hosted runner is a machine you own and manage, such as a physical server, a virtual machine or a container. It runs GitHub's open source runner application, and it picks up jobs from GitHub in the same way a hosted runner does.

Once registered, the runner connects **outbound** to GitHub over HTTPS and waits for work. You don't need to open any inbound ports to it.

## When it makes sense

Teams usually choose a self-hosted runner for one of these reasons:

| Reason | Example |
|---|---|
| Special hardware | A GPU or a particular processor |
| Private network access | Jobs that call internal servers or databases |
| Control over software | You decide what is installed; tools and caches can stay on the machine between jobs |

The price is responsibility. You patch the operating system, secure the machine and add capacity when jobs start to queue. For how self-hosted runner usage is billed, check the current GitHub Actions pricing page.

## Where you register a runner

| Level | Who can use it |
|---|---|
| Repository | Jobs in that one repository |
| Organization | Many repositories in the organization |
| Enterprise | Many organizations in the enterprise |

To add one, open the settings at the level you want, then **Actions > Runners**, and choose **New self-hosted runner**. GitHub shows the exact download and configuration commands for your operating system and architecture. These commands include a short-lived registration token. Organization and enterprise runners are usually shared through runner groups, which control which repositories can use them.

Setup has two parts. `config.sh` registers the runner (`config.cmd` on Windows), and `run.sh` starts it listening for jobs (`run.cmd` on Windows). On Linux and macOS you can also install it as a service with `svc.sh`, so it starts with the machine.

## Labels: how jobs find a runner

Every self-hosted runner gets default labels:

- `self-hosted`
- its operating system: `linux`, `windows` or `macOS`
- its architecture, such as `x64` or `ARM64`

You add your own labels with `--labels` when you configure the runner, or on the runner's page in Settings. In a workflow, `runs-on` can take a list. A job goes only to a runner that has **every** label in that list. If no online runner has all of them, the job waits in the queue. A typo in a label is a common cause.

## Persistent and ephemeral runners

| Persistent (default) | Ephemeral |
|---|---|
| Takes many jobs in a row | Takes exactly one job |
| Files, tools and processes can carry over | Clean start for every job |
| Simple for one fixed machine | Fits autoscaling |

Add `--ephemeral` to `config.sh` and the runner removes its own registration after one job. This is the usual pattern when machines are created and destroyed automatically.

## The public repository risk

GitHub recommends using self-hosted runners only with **private** repositories. On a public repository, anyone can fork it, change the workflow file and open a pull request. That changed workflow can run on your runner. Their code then runs inside your network, with whatever the machine can reach. On a persistent runner, it can also leave something behind that watches later jobs and their secrets.

Settings that require approval before workflows from fork pull requests run reduce the risk. But they depend on a person spotting malicious code. Keep self-hosted runners for private or internal repositories.

## Autoscaling with Actions Runner Controller

When one machine is not enough, you can autoscale. **Actions Runner Controller (ARC)** is a Kubernetes operator that GitHub supports for this. You install it into a Kubernetes cluster and define a **runner scale set**. ARC watches for jobs that are waiting for that scale set. For each one, it starts a runner pod, usually an ephemeral one. When the job ends, the pod is removed, so you only run what you need. You still own the cluster, its security and its network, so the public repository rule applies here too. For installation, see the official ARC documentation.

## Worked example

Register a Linux runner with a custom `gpu` label for the repository `my-org/octo-app`. Use the token shown on the New self-hosted runner page:

```bash
export RUNNER_TOKEN="paste-the-token-from-the-settings-page"
./config.sh --url https://github.com/my-org/octo-app --token "$RUNNER_TOKEN" --labels gpu
./run.sh
```

After `run.sh` starts, the terminal says the runner is connected to GitHub and listening for jobs. The runner appears as Idle in Settings.

Target it from a workflow:

```yaml
name: Train model
on: workflow_dispatch
jobs:
  train:
    runs-on: [self-hosted, linux, gpu]
    steps:
      - run: echo "Running on $RUNNER_NAME"
```

This job lands only on a Linux self-hosted runner labelled `gpu`. `RUNNER_NAME` is a default environment variable that holds the runner's name.

## Try it

Use a **private** repository you own. A Codespace uses your free monthly Codespaces hours.

1. Open the repository and choose **Code > Codespaces > Create codespace on main**.
2. In another tab, go to **Settings > Actions > Runners > New self-hosted runner**. Choose Runner image: **Linux**, Architecture: **x64**.
3. In the Codespace terminal, run the **Download** commands from that page.
4. Run the **Configure** command, adding `--name lab-runner --labels lab`. Press Enter to accept the defaults at any prompt.
5. Run `./run.sh`. Expect a message that it is connected and listening for jobs.
6. Add `.github/workflows/self-hosted-check.yml` with `on: workflow_dispatch`, `runs-on: [self-hosted, lab]` and the `echo` step from the worked example.
7. In the **Actions** tab, select the workflow and choose **Run workflow**. The log should print `Running on lab-runner`.
8. Clean up: press Ctrl+C to stop `run.sh`. In **Settings > Actions > Runners**, open `lab-runner`, choose **Remove runner**, copy the removal command and run it in the terminal (`./config.sh remove --token` with the token it shows). Then stop or delete the Codespace.

## Exam tips

- Know the three registration levels: repository, organization and enterprise. Organization and enterprise runners can serve many repositories.
- A list in `runs-on` matches only a runner with every label. The defaults are `self-hosted`, the operating system and the architecture.
- `--ephemeral` means one job, then the runner removes its own registration. It pairs naturally with autoscaling.
- Self-hosted runners on public repositories: the expected answer is "don't", because fork pull requests can run untrusted code.
- ARC autoscales runners on Kubernetes using runner scale sets.

## Key terms

- **Self-hosted runner**: a machine you own and manage that runs GitHub's runner application.
- **Label**: a tag on a runner that `runs-on` matches against.
- **Ephemeral runner**: a runner that takes one job and then removes its own registration.
- **Registration token**: a short-lived token from the settings page used by `config.sh`.
- **Actions Runner Controller (ARC)**: a Kubernetes operator that autoscales self-hosted runners.
- **Runner scale set**: the group of runners ARC creates and removes based on waiting jobs.
