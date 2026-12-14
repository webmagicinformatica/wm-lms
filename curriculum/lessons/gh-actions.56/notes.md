# Operating self-hosted runners: service mode, proxies, updates and troubleshooting

A deploy job has been in **Queued** for twenty minutes. The self-hosted runner showed green yesterday, and nobody changed the workflow. Registering a runner takes a few minutes. Keeping a fleet of runners online, up to date and easy to debug is a separate skill. This page covers the everyday operations: service mode, network and proxy settings, updates, job hooks, runner states and the logs on the machine.

## Run the runner as a service

After you register a runner with `config.sh` (Linux and macOS) or `config.cmd` (Windows), you can start it with `run.sh` or `run.cmd` in a terminal. That is fine for a test. The runner stops as soon as the terminal closes or you log out.

For real use, run it as a service so the operating system starts it at boot.

**Linux** uses the `svc.sh` script in the runner folder, which creates a systemd service:

```bash
cd ~/actions-runner
sudo ./svc.sh install
sudo ./svc.sh start
sudo ./svc.sh status
```

Use `sudo ./svc.sh stop` and `sudo ./svc.sh uninstall` to stop or remove the service. The service name starts with `actions.runner.`, so you can read its system log with `journalctl -u 'actions.runner.*'`.

**Windows:** `config.cmd` asks whether to run the runner as a service. Answer yes, or pass `--runasservice`. It runs under a built-in service account by default, and you can choose another account. Check it with `Get-Service "actions.runner.*"` in PowerShell.

## Network: outbound only, and proxies

A self-hosted runner never needs an inbound port. It opens **outbound HTTPS** connections to GitHub and asks for work. Your firewall must allow those connections out to the GitHub domains. The domain list changes over time, so check the current documentation for the exact list.

If your network sends traffic through a proxy, the runner reads these environment variables:

| Variable | Purpose |
|---|---|
| `https_proxy` | Proxy for HTTPS traffic |
| `http_proxy` | Proxy for HTTP traffic |
| `no_proxy` | Comma-separated hosts the runner should reach directly |

You can set them in the environment, or add them to the `.env` file in the runner folder. `config.sh` creates that file with a few values, so add your lines to it. The runner reads these values **only when it starts**, so restart the service after any change.

## Automatic updates

By default the runner **updates itself** when GitHub releases a new version. You can turn this off with the `--disableupdate` option of `config.sh`, for example when you build runner images yourself. Updating is then your job. If a runner falls too far behind the current release, GitHub stops queueing jobs to it. It looks idle while work waits. Check the documentation for the current update window.

## Pre-job and post-job scripts

Job hooks let a runner clean up around every job. Set two variables, for example in `.env`, to the full path of a script:

- `ACTIONS_RUNNER_HOOK_JOB_STARTED` runs before each job.
- `ACTIONS_RUNNER_HOOK_JOB_COMPLETED` runs after each job.

Use a bash script on Linux and macOS and a PowerShell script on Windows. The output appears in the job log in the **Set up runner** and **Complete runner** steps. A script that exits with a non-zero code fails the job. Scripts have no built-in timeout, so keep them short.

## Runner states and automatic removal

The **Runners** page (Settings > Actions > Runners, at repository or organization level) shows each runner's state.

| State | Meaning |
|---|---|
| Idle | Connected and waiting for a job |
| Active | Running a job now |
| Offline | GitHub cannot hear from it: machine off, service stopped, or network blocked |

Each runner takes one job at a time. GitHub automatically removes a runner that stays offline for long enough. The period is shorter for ephemeral runners. Check the documentation for the current values.

## Logs: the `_diag` folder

The runner folder contains `_diag`. `Runner_*.log` files record the runner application and its connection to GitHub. A `Worker_*.log` file is written for each job. When a job is picked up, it appears in these logs and on the Runners page at the same moment.

## Worked example: a runner that never picks up jobs

A Linux runner sits behind a proxy and needs a clean scratch folder before every job. The `.env` file in the runner folder gets these lines:

```bash
https_proxy=http://proxy.example.com:8080
no_proxy=localhost,127.0.0.1,.corp.example.com
ACTIONS_RUNNER_HOOK_JOB_STARTED=/opt/runner-hooks/cleanup.sh
```

The hook script, made executable with `chmod +x`:

```bash
#!/bin/bash
rm -rf /tmp/job-scratch
echo "Cleanup finished on $(hostname)"
```

Then restart the service and read the log:

```bash
sudo ./svc.sh stop
sudo ./svc.sh start
tail -n 20 _diag/Runner_*.log
```

If a job still stays queued, work through the usual causes in order:

1. **Labels**: every label in `runs-on` must match a label on the runner.
2. **Runner group**: the group must give the repository access.
3. **State**: an offline runner points to a stopped service, a blocked network or a wrong proxy. The Runner log usually says which.
4. **Version**: an outdated runner with updates turned off gets no jobs.
5. **Busy**: the runner is already running another job.

## Try it

You need a Linux machine or VM you control for service mode, because `svc.sh` needs systemd. A Codespace works for the other steps with `./run.sh`.

1. In a test repository, open **Settings > Actions > Runners > New self-hosted runner**, choose **Linux** and run the download and `config.sh` commands shown.
2. Create `/opt/runner-hooks/cleanup.sh` as above, run `chmod +x` on it, and add the `ACTIONS_RUNNER_HOOK_JOB_STARTED` line to `.env`.
3. Start the runner: `sudo ./svc.sh install` then `sudo ./svc.sh start`, or `./run.sh` in a Codespace.
4. Run a workflow with `runs-on: [self-hosted]`. Open the job and expand **Set up runner** to see the hook output.
5. Run `tail -n 20 _diag/Runner_*.log` and find the line where the job was picked up.
6. Clean up: run `sudo ./svc.sh stop` and `sudo ./svc.sh uninstall` (if installed), then `./config.sh remove --token <TOKEN>` using the token from the runner's **Remove** dialog, and stop the Codespace if you used one.

## Exam tips

- A runner needs only outbound HTTPS. An answer that opens an inbound port is almost always wrong.
- Proxy settings go in `https_proxy`, `http_proxy` and `no_proxy`, often in `.env`, and take effect after a restart.
- With automatic updates turned off, an outdated runner stops receiving jobs. Updating becomes your responsibility.
- For a job stuck in Queued, check labels, runner group access, runner state and version before anything else.
- Runner and job logs live in the `_diag` folder in the runner directory.

## Key terms

- **Service mode**: running the runner as an operating system service so it starts at boot.
- **`.env` file**: a file in the runner folder whose variables the runner reads at start.
- **Job hooks**: scripts set by `ACTIONS_RUNNER_HOOK_JOB_STARTED` and `ACTIONS_RUNNER_HOOK_JOB_COMPLETED`.
- **Idle, Active, Offline**: the states shown for a runner on the Runners page.
- **`_diag`**: the folder holding `Runner_*.log` and `Worker_*.log` files.
