# Calling the Actions REST API and gh CLI

A teammate asks which workflow runs failed on `main` last night and wants the logs. You can click through the Actions tab for one run. For twenty runs, or for many repositories, you need commands you can type, repeat and script.

## What it is and why it matters

Everything on the Actions tab is also available through the **GitHub REST API**: runs, jobs, logs, artifacts and settings. The **GitHub CLI** (`gh`) gives you two ways to use it:

- `gh run` is a group of short commands for everyday work: list runs, read logs, re-run jobs and download artifacts.
- `gh api` sends an authenticated request to any REST endpoint. Use it for anything `gh run` does not cover, such as retention settings or deleting artifacts.

You sign in once with `gh auth login`. After that, every call uses your token, so you can only do what your own account is allowed to do. On GitHub-hosted runners `gh` is preinstalled. Inside a workflow, you give it the job's token through the `GH_TOKEN` environment variable.

## Everyday commands with gh run

| Command | What it does |
|---|---|
| `gh run list` | Lists recent runs. Filter with `--workflow`, `--branch`, `--status`, `--event` and `--limit` |
| `gh run view RUN_ID` | Shows a run's jobs and their status |
| `gh run view RUN_ID --log` | Prints the full log of the run |
| `gh run view RUN_ID --log-failed` | Prints only the steps that failed |
| `gh run rerun RUN_ID` | Re-runs the whole run as a new attempt |
| `gh run rerun RUN_ID --failed` | Re-runs only the failed jobs |
| `gh run rerun --job JOB_ID` | Re-runs one job, for example one failed matrix variant |
| `gh run rerun RUN_ID --debug` | Re-runs with debug logging turned on |
| `gh run download RUN_ID` | Downloads the run's artifacts |

Add `--repo OWNER/REPO` to target a repository other than the one in your current folder.

## REST endpoints for runs, logs and artifacts

Every path starts with `/repos/{owner}/{repo}/actions/`.

| Method and path | Purpose |
|---|---|
| `GET /repos/{owner}/{repo}/actions/runs` | List runs, with filters such as `branch`, `status` and `event` |
| `GET /repos/{owner}/{repo}/actions/runs/{run_id}/logs` | Download all logs for a run |
| `DELETE /repos/{owner}/{repo}/actions/runs/{run_id}/logs` | Delete a run's logs |
| `POST /repos/{owner}/{repo}/actions/runs/{run_id}/rerun` | Re-run the whole run |
| `POST /repos/{owner}/{repo}/actions/runs/{run_id}/rerun-failed-jobs` | Re-run only failed jobs |
| `POST /repos/{owner}/{repo}/actions/jobs/{job_id}/rerun` | Re-run one job |
| `GET /repos/{owner}/{repo}/actions/artifacts` | List artifacts with size and expiry |
| `GET /repos/{owner}/{repo}/actions/artifacts/{artifact_id}/zip` | Download one artifact |
| `DELETE /repos/{owner}/{repo}/actions/artifacts/{artifact_id}` | Delete one artifact |

The logs endpoint does not return the logs directly. It answers with a redirect to a short-lived link, and that link downloads all the logs as one zip file.

## Retention by API

Retention is how long artifacts and logs are kept. The default is 90 days. You can change it at enterprise, organization and repository level. A repository cannot go above its organization's limit, and an organization cannot go above its enterprise's limit.

- `GET /repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention` reads the current setting and the maximum allowed.
- `PUT` on the same path with a `days` field changes it. You need admin access to the repository.
- The organization has a matching endpoint under `/orgs/{org}/actions/permissions/`.

A change applies only to new artifacts and logs, not to ones that already exist. The same setting is in the web UI under **Settings > Actions > General > Artifact and log retention**. Check the current REST API documentation for the full response fields.

## Worked example: triage last night's failure

Run these from a local clone of the repository, or add `--repo my-org/octo-app`.

```bash
# The last five failed runs of the CI workflow on main
gh run list --workflow ci.yml --branch main --status failure --limit 5

# Store the ID of the newest failed run
RUN_ID=$(gh run list --workflow ci.yml --status failure --limit 1 --json databaseId --jq '.[0].databaseId')

# Read only the steps that failed
gh run view "$RUN_ID" --log-failed

# Re-run only the failed jobs, with debug logging
gh run rerun "$RUN_ID" --failed --debug
```

Then use `gh api` for what `gh run` does not cover. `gh api` fills `{owner}` and `{repo}` from the repository in your current folder.

```bash
# List artifacts: id, name, size, expired
gh api repos/{owner}/{repo}/actions/artifacts --jq '.artifacts[] | [.id, .name, .size_in_bytes, .expired] | @tsv'

# Read, then change, the retention setting
gh api repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention
gh api -X PUT repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention -F days=30
```

The `PUT` prints nothing when it succeeds. Read the setting again to confirm it.

## Try it

Use a repository you own that already has some workflow runs, for example a fork with a CI workflow. Re-running a workflow uses Actions minutes; runs in public repositories on GitHub-hosted runners are free.

1. Run `gh auth status`. You should see your account name and that you are logged in.
2. In a local clone of the repository, run `gh run list --limit 5`. You should see up to five rows with status, name, branch and ID.
3. Store the newest ID: `RUN_ID=$(gh run list --limit 1 --json databaseId --jq '.[0].databaseId')`.
4. Run `gh run view "$RUN_ID" --log | head -n 40` to see the first lines of the log.
5. Run `gh run rerun "$RUN_ID"`, then `gh run watch "$RUN_ID"` to follow the new attempt until it finishes.
6. Run `gh api repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention` and note the `days` value.
7. Run `gh api -X PUT repos/{owner}/{repo}/actions/permissions/artifact-and-log-retention -F days=30`, then repeat step 6. It should now show 30.
8. Clean up: set retention back to the value you noted in step 6, for example `-F days=90`.

## Exam tips

- `gh run view --log-failed` shows only failed steps; `--log` shows the whole log.
- `gh run rerun --failed` re-runs only failed jobs, `--job` re-runs one job, and `--debug` adds debug logging. Each re-run is a new attempt of the same run.
- Retention defaults to 90 days, is set at enterprise, organization or repository level, cannot exceed the level above, and applies only to new artifacts and logs.
- The run logs endpoint returns a redirect to a zip file, not plain text.
- `gh api` reaches any REST endpoint with your own permissions; changing retention needs admin access.

## Key terms

- **gh CLI**: GitHub's command line tool. `gh run` covers runs; `gh api` calls any REST endpoint.
- **Run ID**: the number that identifies one workflow run, shown by `gh run list`.
- **Attempt**: each re-run of a run is a new attempt with its own logs.
- **REST endpoint**: a method and URL path in the GitHub API, such as `GET /repos/{owner}/{repo}/actions/runs`.
- **Retention period**: how many days artifacts and logs are kept before they are deleted.
