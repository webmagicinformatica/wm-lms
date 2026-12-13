# Managing workflows: disable vs delete, and run history

A scheduled job starts failing every night because a partner service it calls is down for maintenance. You want it to stop for a few days. You do not want to lose the workflow file, and you do not want to raise a pull request just to switch it off. GitHub Actions has a direct answer for this: **disable** the workflow. This page explains how disabling differs from deleting the file, how to clean up run history, and how to find workflows and runs from the command line and the REST API.

## Why pause a workflow

Disabling a workflow tells GitHub to stop starting new runs of it. The workflow file stays in the repository exactly as it is. Common reasons:

- The workflow is **failing for an outside reason**, such as an external service that is down.
- It sends **too many requests or notifications** while something is being fixed.
- It uses **runner minutes** you don't need right now.
- You want to keep the **file and its run history**, so deleting is too heavy.

Because nothing in the file changes, you need no commit and no pull request. You need write access to the repository.

## Disabling in the web UI

1. Open the repository's **Actions** tab.
2. In the left sidebar, select the workflow by name.
3. At the top right of the workflow page, open the three-dot menu and choose **Disable workflow**.

The workflow is now marked as disabled, and a banner on its page offers an **Enable workflow** button. While it is disabled, no event starts it: pushes, schedules and manual runs all stay quiet. When the problem is fixed, click **Enable workflow**, and the next matching event starts a run as normal.

## Disabling with the GitHub CLI

The GitHub CLI (`gh`) does the same from a terminal. You can name a workflow by its file name, its `name:` or its numeric ID.

```bash
gh workflow list --all
gh workflow disable ci.yml
gh workflow enable ci.yml
```

By default `gh workflow list` leaves out disabled workflows, so add `--all` to see everything. The `disable` and `enable` commands print a short confirmation.

## Disable vs delete the workflow file

Deleting the workflow file is a different decision.

| | Disable | Delete the file |
|---|---|---|
| How | A setting (UI, CLI or API) | A commit that removes the YAML file |
| Branches | Stops runs on every branch | Other branches that still have the file can still run it |
| Run history | Kept | Kept until you delete the runs |
| Undo | Click **Enable workflow** | Restore the file with another commit |
| Use it to | Pause | Retire the workflow for good |

The branch point matters. A push-triggered workflow runs from the file in the pushed commit, so deleting the file on `main` does not stop runs on a branch that still contains it. Disabling stops the workflow everywhere.

## Deleting runs and their logs

Run history is separate from the workflow itself.

- **UI:** in the workflow's run list, open the three-dot menu next to a run and choose **Delete workflow run**.
- **CLI:** `gh run delete <run-id>`.
- **REST API:** `DELETE /repos/{owner}/{repo}/actions/runs/{run_id}` deletes a run; `DELETE /repos/{owner}/{repo}/actions/runs/{run_id}/logs` deletes only its logs.

Deleting a run also removes its logs and artifacts, so download anything you need first. When you delete a workflow file and then delete all of its runs, the workflow disappears from the Actions sidebar.

## Finding workflows and runs with the API

The `gh api` command is a quick way to call the REST API with your existing login. This lists every workflow in a repository with its state and path:

```bash
gh api repos/my-org/octo-app/actions/workflows \
  --jq '.workflows[] | [.state, .path] | @tsv'
```

Each output line shows a state and a file path, for example `active` and `.github/workflows/ci.yml`. The `state` field tells you why a workflow is or isn't running:

| State | Meaning |
|---|---|
| `active` | Running normally |
| `disabled_manually` | Someone disabled it |
| `disabled_inactivity` | A scheduled workflow switched off because the repository was quiet |
| `disabled_fork` | Workflows in a fork that haven't been enabled yet |
| `deleted` | The file was removed, but runs remain |

`disabled_inactivity` surprises people: in a public repository, scheduled workflows are disabled automatically after 60 days with no repository activity. Re-enable them in the same way.

To disable or enable through the API, send a `PUT` request. It returns no output when it succeeds.

```bash
gh api --method PUT repos/my-org/octo-app/actions/workflows/ci.yml/disable
gh api --method PUT repos/my-org/octo-app/actions/workflows/ci.yml/enable
```

To see the recent runs of one workflow:

```bash
gh run list --workflow ci.yml --limit 5
```

The same data comes from `GET /repos/{owner}/{repo}/actions/workflows/{workflow_id}/runs`. For the full list of endpoints, check the current GitHub REST API documentation for Actions.

## Worked example

The `nightly-sync.yml` workflow in `my-org/octo-app` calls an external service that is down for a week.

1. Run `gh workflow disable nightly-sync.yml`. No commit, no pull request.
2. Check with `gh workflow list --all`: the workflow shows as disabled.
3. Delete the failed runs you don't want to keep with `gh run delete <run-id>`, after downloading any logs you need.
4. When the service is back, run `gh workflow enable nightly-sync.yml`. The next schedule runs as normal.

## Try it

1. Create a new public repository named `workflow-pause-lab` with a README. Public repositories don't use your included minutes.
2. Choose **Add file > Create new file**, name it `.github/workflows/hello.yml`, paste the YAML below and commit to `main`. A run starts.

```yaml
name: Hello
on:
  push:
  workflow_dispatch:
jobs:
  hello:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Hello from ${{ github.ref_name }}"
```

3. Go to **Actions**, select **Hello**, open the three-dot menu and choose **Disable workflow**. Read the banner.
4. Edit the README and commit. Check the Actions tab: no new run appears.
5. In a terminal, run `gh workflow list --all --repo <your-user>/workflow-pause-lab` and find the disabled state.
6. Click **Enable workflow**, then use **Run workflow** to start a manual run.
7. In the run list, open the three-dot menu next to the first run and choose **Delete workflow run**.
8. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- Disabling is a setting, not a code change: no commit, it stops every trigger, and it is reversed with one click or `gh workflow enable`.
- Deleting a workflow file does not delete its runs; the workflow stays in the sidebar until its runs are deleted.
- Know the workflow states, especially `disabled_manually`, `disabled_inactivity` and `disabled_fork`.
- `gh workflow list` hides disabled workflows unless you add `--all`.
- Deleting a run also removes its logs and artifacts.

## Key terms

- **Disabled workflow:** a workflow that GitHub will not start for any event until it is enabled again.
- **Workflow state:** the REST API field that says whether a workflow is active, disabled (and why) or deleted.
- **Run history:** the list of past runs, with their logs and artifacts, kept separately from the workflow file.
- **`gh api`:** a GitHub CLI command that calls the REST API with your logged-in credentials.
