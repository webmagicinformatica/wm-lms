# Responding to a compromised pipeline: contain, rotate, investigate

A security advisory arrives in your team chat. An action that your workflows run every day has been changed by an attacker, and it has been printing secrets into build logs. You need a clear plan for the next hour. Doing things in the right order matters more than doing them fast.

## What it is and why it matters

A compromised pipeline is a pipeline that has run code you did not intend to run. The cause might be a malicious third-party action, a stolen token, or a self-hosted runner that leaked its secrets. The bad code ran with the same access as your jobs. It could read their secrets, their files and their tokens.

The **exposure window** is the time during which the bad code could run. Everything those jobs touched during that window is in question: secrets, artifacts and container images.

## The first hour, in order

| Step | What you do | Where |
|---|---|---|
| Contain | Disable affected workflows, block the action, delete logs that show secrets | Actions tab, organization Actions policy |
| Rotate | Revoke and replace every secret the jobs could reach | Repository, environment and organization secrets; your cloud and registry accounts |
| Investigate | Find affected runs, changes and use of leaked keys | Run logs, audit log, cloud logs |
| Check builds | Treat artifacts and images from the window as suspect and rebuild them | Packages, releases, registries |
| Write up | Record the timeline and add the missing control | Your incident notes and pipeline |

## Contain

Stop the bad code from running again.

- **Disable affected workflows.** In the **Actions** tab, select the workflow in the left sidebar, open the menu with three dots and choose **Disable workflow**.
- **Block the action by policy.** At organization level, go to **Settings > Actions > General** and use the Actions permissions policy to allow only actions you trust. This stops every repository from calling the bad action, including ones you forgot about. Current plans can also block a named action in this policy; check the Actions policy documentation for the exact syntax.
- **Delete logs that show secrets.** Logs of a public repository can be read by anyone. On the run page, open the three-dot menu and choose **Delete all logs**. Deleting logs limits further exposure, but treat every secret in them as already stolen.

## Rotate

Revoke and replace every secret the affected workflows could reach, not only the ones you saw in a log. The bad code could read anything passed to the job.

- Repository, environment and organization secrets used by those jobs: cloud keys, package registry tokens and personal access tokens.
- Put long-lived secrets first. The built-in `GITHUB_TOKEN` expires when its job finishes, or after 24 hours at most.
- Update every system that uses the new secret, then confirm the old one is refused.

## Investigate

Use the evidence the platform already keeps.

1. **Run logs**: list every run that used the bad action, and when.
2. **Audit log**: for an organization, **Settings > Archive > Logs > Audit log** shows who changed workflows, secrets and settings during the window.
3. **Cloud logs**: CloudTrail in AWS, or the sign-in logs in Microsoft Entra ID, show each use of a key or an assumed role.

Calls from unknown addresses, or at times you cannot explain, tell you that a leaked secret was actually used, and what it touched.

## Check what was built during the window

Any artifact or image built by an affected run may have been changed. Treat it as suspect. Rebuild it from a clean pipeline, and replace what you published.

## Write up and add the missing control

Write down the timeline, what was exposed and what you changed. Write it to learn from, not to blame anyone. Then add the control that would have stopped the attack, so the same attack cannot work twice.

## Worked example: the tj-actions/changed-files case

In March 2025 an attacker moved the version tags of `tj-actions/changed-files` to a malicious commit (CVE-2025-30066; check the official advisory for the exact window). Every workflow that referenced the action by a tag got the new code. It read secrets from the runner's memory and printed them, encoded, into the run logs.

Applying the checklist:

1. **Contain**: disable workflows that use the action, block it by policy, delete the exposed logs.
2. **Rotate**: revoke every secret those jobs could reach.
3. **Investigate**: find runs inside the window, read the audit log, check cloud logs for use of the leaked keys.
4. **Check builds**: rebuild artifacts and images from that window in a clean pipeline.
5. **Missing control**: pin actions to a full commit SHA, so a moved tag cannot change the code you run.

The GitHub CLI speeds up the first steps. Replace `my-org`, `octo-app` and `RUN_ID` with your own values:

```bash
# Find every workflow that uses the action
gh search code "tj-actions/changed-files" --owner my-org

# Stop the workflow from running
gh workflow disable ci.yml --repo my-org/octo-app

# List recent runs to find the exposure window
gh run list --workflow ci.yml --repo my-org/octo-app --limit 50

# Delete the logs of one affected run
gh api -X DELETE repos/my-org/octo-app/actions/runs/RUN_ID/logs
```

The search prints the repository and file path of each match. `gh workflow disable` confirms the workflow is disabled. `gh run list` shows each run with its status, branch and age. The API call prints nothing when it succeeds.

## Try it

A short tabletop exercise on your fork of the sample app:

1. Open your fork on GitHub and look at each file in `.github/workflows/`. List every third-party action in a `uses:` line.
2. Pick one action and imagine it is compromised. In the **Actions** tab, select a workflow that uses it, open the three-dot menu and choose **Disable workflow**.
3. Open **Settings > Secrets and variables > Actions** and list which secrets that workflow could reach.
4. Write a short response plan for that workflow: what to disable, what to rotate and which logs to read.
5. Clean up: back in the **Actions** tab, select the same workflow and choose **Enable workflow**.

## Common mistakes

- Deleting logs or commits and treating the incident as closed. Anything already printed may have been copied.
- Rotating only the secrets you saw in a log, not every secret the job could reach.
- Forgetting artifacts and images built during the window.
- Fixing one repository and missing others that call the same action. Search the whole organization and block the action by policy.
- Ending without a new control, so the same attack can work again.

## Key terms

- **Containment**: stopping bad code from running again.
- **Exposure window**: the time during which the bad code could run.
- **Rotation**: revoking a secret and replacing it with a new one.
- **Audit log**: the record of who changed settings, secrets and workflows.
- **Full commit SHA**: the complete commit hash; a reference that cannot be moved like a tag.
