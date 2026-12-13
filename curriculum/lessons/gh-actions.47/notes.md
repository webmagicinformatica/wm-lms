# Retention and housekeeping with the REST API

A repository that runs CI on every push builds up a lot of material over time. Old test reports, build outputs and logs from runs that nobody will open again all stay in storage. Housekeeping means deciding how long GitHub keeps these things, and then removing what you no longer need.

## What builds up over time

Every workflow run leaves four kinds of material behind:

- **Logs**: the output of every step in the run.
- **Artifacts**: files a job uploads, such as test reports or a built package. In private repositories, artifacts count toward the storage included in your plan. Check the current pricing page for the details.
- **Caches**: saved dependencies that later runs restore. Caches are **not** controlled by the retention setting. GitHub removes caches that have not been used for a while, and removes the oldest ones when a repository goes over its cache limit. See the caching documentation for the current rules.
- **Run history**: the list of runs you see on the **Actions** tab.

| What | Removed automatically? | How you remove it yourself |
|---|---|---|
| Logs | Yes, after the retention period | API: delete a run's logs |
| Artifacts | Yes, after the retention period | UI, API, or a shorter `retention-days` |
| Caches | Yes, by disuse and size limit | `gh cache delete` or the API |
| Runs | No, they stay in the list | `gh run delete` or the API |

## Retention: how long logs and artifacts stay

The **retention period** is how many days GitHub keeps logs and artifacts before it deletes them automatically. The default is **90 days**.

Retention is set at several levels, and each level can only go lower than the one above it:

1. **Enterprise and organization**: an owner sets the limit under **Settings > Actions > General**, in the section **Artifact and log retention**.
2. **Repository**: a repository admin can set a shorter period in the same place in the repository settings, but never longer than the organization allows.
3. **One artifact**: inside a workflow, the `retention-days` input of `actions/upload-artifact` shortens the life of a single artifact. It cannot go past the repository limit either.

One detail matters a lot: a new retention period applies **only to logs and artifacts created after the change**. Existing ones keep their original expiry date. To remove them sooner, you delete them yourself.

## Setting retention with the REST API

Clicking through settings works for one repository. For many repositories, the REST API is faster. The `gh api` command calls it with your signed-in identity.

```bash
# Read the current setting
gh api repos/my-org/octo-app/actions/permissions/artifact-and-log-retention

# Lower it to 30 days
gh api --method PUT \
  repos/my-org/octo-app/actions/permissions/artifact-and-log-retention \
  -F days=30
```

The GET request returns a small JSON object that includes the current number of days. The PUT request changes it; `-F` sends `days` as a number rather than a string. You need admin rights on the repository for this call. There is a matching endpoint for organizations at `orgs/my-org/actions/permissions/artifact-and-log-retention`, which needs organization owner rights. Check the REST API reference for the exact response fields and the maximum your plan allows.

## Cleaning up old runs, artifacts and caches

Retention removes logs and artifacts, but old runs stay in the list. To clear them, use the runs endpoints:

- `gh run delete <run-id>` removes one run. A deleted run cannot be restored, and its logs and artifacts go with it.
- `DELETE /repos/{owner}/{repo}/actions/runs/{run_id}/logs` deletes only the logs and keeps the run record.
- `DELETE /repos/{owner}/{repo}/actions/artifacts/{artifact_id}` deletes one artifact.
- `gh cache list` shows a repository's caches, and `gh cache delete <key-or-id>` removes one. This helps when a cache has gone stale.

## Worked example: delete runs older than 30 days

```bash
cutoff=$(date -u -d '30 days ago' +%Y-%m-%d)

ids=$(gh api --method GET repos/my-org/octo-app/actions/runs \
  -f created="<$cutoff" -F per_page=100 --paginate \
  --jq '.workflow_runs[].id')

for id in $ids; do
  gh api --method DELETE repos/my-org/octo-app/actions/runs/$id
done
```

- The first line works out a cut-off date (this `date` syntax is for Linux).
- The second block lists runs created before that date. The `created` filter takes a less-than sign and the date, and `--paginate` fetches every page. With `--method GET`, the `-f` and `-F` fields become query parameters.
- The loop deletes each run. Collect all the IDs first: deleting while you are still paging can shift the pages and skip runs.
- Filtered listings return a limited number of results per search (see the REST reference), so on a very large history you may need to run it more than once.

Always run the list step on its own first and check the IDs before you delete anything.

You can also run this as a scheduled workflow. Give the job `actions: write`, because a read-only token cannot delete runs.

```yaml
name: Housekeeping

on:
  schedule:
    - cron: '0 3 * * 0'
  workflow_dispatch:

permissions:
  actions: write

jobs:
  prune-runs:
    runs-on: ubuntu-latest
    steps:
      - name: Delete runs older than 30 days
        env:
          GH_TOKEN: ${{ github.token }}
          REPO: ${{ github.repository }}
        run: |
          cutoff=$(date -u -d '30 days ago' +%Y-%m-%d)
          ids=$(gh api --method GET "repos/$REPO/actions/runs" \
            -f created="<$cutoff" -F per_page=100 --paginate \
            --jq '.workflow_runs[].id')
          for id in $ids; do
            gh api --method DELETE "repos/$REPO/actions/runs/$id"
          done
```

## Retention setting vs API clean-up

| Retention setting | API clean-up |
|---|---|
| Automatic, by age | On demand, with your own filter |
| Logs and artifacts | Runs, logs, artifacts and caches |
| Affects new files only | Removes what exists now |

## Try it

Use a test repository you own that has a few old runs, and a terminal where `gh` is signed in as you (`gh auth status`).

1. Open **Settings > Actions > General** and find **Artifact and log retention**. Write down the current value.
2. Change it to `30` and select **Save**.
3. Run `gh api repos/<you>/<repo>/actions/permissions/artifact-and-log-retention`. The JSON shows 30 days.
4. Run `gh run list --limit 5` and copy the ID of an old run you do not need.
5. Run `gh run delete <run-id>`, then `gh run list --limit 5` again. The run is gone.
6. Clean up: set the retention back to the value you wrote down, in the UI or with the PUT request. The deleted run cannot be restored.

## Exam tips

- Logs and artifacts are kept for **90 days** by default. The organization or enterprise sets the maximum; repositories and `retention-days` can only go lower.
- Changing the retention period affects only logs and artifacts created **after** the change.
- Caches are not governed by retention. They are evicted by disuse and the size limit, or cleared with `gh cache delete` or the API.
- A workflow that deletes runs or artifacts needs `permissions: actions: write`.
- Deleting a run removes its logs and artifacts too; to keep the run record, delete only its logs.

## Key terms

- **Retention period**: the number of days GitHub keeps logs and artifacts before deleting them.
- **Artifact**: a file or folder a job uploads so people or later jobs can download it.
- **Workflow run**: one execution of a workflow, shown in the Actions tab with its logs and artifacts.
- **Cache**: saved files, usually dependencies, that later runs restore to save time.
- **`gh api`**: a GitHub CLI command that sends authenticated requests to the REST API.
