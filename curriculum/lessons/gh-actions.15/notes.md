# Artifacts: upload, download, retention

Your tests fail on a pull request, and the log shows only the last few lines. You want the full test report, or the build output that the job produced. But each job runs on a fresh runner, and everything on its disk is thrown away when the job ends. Artifacts are how you keep those files.

## What an artifact is

An **artifact** is a file or a set of files that a job saves to GitHub before its runner is cleaned up. GitHub stores it with the workflow run, compressed. Common examples:

- build outputs, such as a compiled binary, a `dist/` folder or a package
- test results and code coverage reports
- logs or screenshots from a failed end-to-end test

Anyone who is signed in to GitHub and has read access to the repository can download a run's artifacts.

Artifacts are for files. To pass a short value, such as a version number, from one job to another, use job outputs instead.

## How upload and download work

Two official actions do the work:

- `actions/upload-artifact` takes a `name` and a `path` (a file, a folder or a glob pattern) and uploads those files to GitHub's artifact storage.
- `actions/download-artifact` fetches an artifact by `name` and unpacks it into the workspace, or into the folder you give in `path`.

Jobs run in parallel by default. A job that downloads an artifact must list the uploading job under `needs`, or it may start before the artifact exists.

Useful inputs on the upload step:

| Input | What it does |
|---|---|
| `name` | The artifact's name in the run |
| `path` | What to upload |
| `retention-days` | How long to keep this artifact |
| `if-no-files-found` | `warn` (the default), `error` or `ignore` when the path matches nothing |
| `overwrite` | Replace an existing artifact with the same name |

If you leave out `name` on the download step, it downloads every artifact from the run, each into its own folder. It can also fetch artifacts from another run when you give it a `run-id` and a token; see the action's README.

The examples here use the `@v4` major version. Newer major versions may exist, so check each action's README and pin the current one.

## Artifacts are immutable

Once uploaded, an artifact can't be changed. You can't add files to it later or edit what it holds. So if two uploads in the same run use the same name, one works and the other fails with an error. You have two ways to handle that:

- Give each upload a unique name. In a matrix, include the matrix values, for example `name: test-report-${{ matrix.os }}`.
- Set `overwrite: true`, which deletes the old artifact and uploads a new one in its place.

An artifact is available for download as soon as its upload finishes, even while the rest of the run is still going.

## Retention

By default, GitHub keeps artifacts and logs for **90 days**. When the retention period ends, they are deleted and can't be downloaded.

- **Per upload:** set `retention-days` on the upload step to keep one artifact for less time.
- **Per repository:** admins set the retention period under **Settings > Actions > General > Artifact and log retention**.
- **Per organization or enterprise:** the same setting exists at those levels.

`retention-days` can't exceed the limit set for the repository, organization or enterprise. A change to the setting applies only to new artifacts and logs, not to existing ones. For the allowed range of values, check the current documentation. In private repositories, artifact storage counts toward your account's storage, so shorter retention can lower costs; check the current pricing page.

## Downloading outside the workflow

**In the browser.** Open the **Actions** tab and select the run. The **Artifacts** section at the bottom of the run summary page lists each artifact with a download button, and you get a zip file. Users with write access can also delete an artifact there.

**With the GitHub CLI.**

```bash
gh run list --limit 5
gh run download 1234567890 --name app-build
```

The first command lists recent runs with their run IDs. The second downloads one artifact and unpacks it into your current folder; add `--dir` to choose another folder. Leave out `--name` to download every artifact from the run, or leave out the run ID and `gh` asks you to pick a run.

**With the REST API.** List a run's artifacts, then download one as a zip:

```bash
gh api repos/my-org/octo-app/actions/runs/1234567890/artifacts --jq '.artifacts[] | {id, name, expired}'
gh api repos/my-org/octo-app/actions/artifacts/ARTIFACT_ID/zip > app-build.zip
```

The list returns JSON with each artifact's ID, name and whether it has expired. Replace `ARTIFACT_ID` with an ID from that list. The zip endpoint redirects to a short-lived download URL. A `DELETE` request to the artifact's endpoint removes it.

## Worked example

This workflow creates two folders of files, uploads them as two artifacts, and downloads one in a second job.

```yaml
name: Artifacts demo
on: workflow_dispatch

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Build
        run: |
          mkdir -p dist reports
          echo "build from $GITHUB_SHA" > dist/app.txt
          echo "all tests passed" > reports/summary.txt
      - name: Upload build output
        uses: actions/upload-artifact@v4
        with:
          name: app-build
          path: dist/
          retention-days: 7
      - name: Upload test report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: test-report
          path: reports/

  verify:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/download-artifact@v4
        with:
          name: app-build
          path: dist
      - run: cat dist/app.txt
```

- The build output is kept for 7 days instead of the default.
- The test report step has `if: always()`, so the report is saved even when an earlier step fails, which is when you need it most.
- The `verify` job has `needs: build`, so the artifact exists when it starts. Its last step prints the line written in the build job.

## Try it

1. In a test repository, create `.github/workflows/artifacts-demo.yml` with the workflow above and commit it. Public repositories use free minutes; private ones use your included minutes.
2. Open **Actions**, select **Artifacts demo**, and choose **Run workflow**.
3. When the run finishes, open it and find `app-build` and `test-report` in the **Artifacts** section. Download one and open the zip.
4. Open the `verify` job log and check that the last step prints `build from` followed by the commit SHA.
5. Optional: in a terminal, run `gh run list --limit 5`, then `gh run download <run-id> --name test-report`.
6. Clean up: delete both artifacts from the run page with the trash icon, then delete the workflow file or the test repository.

## Exam tips

- Upload and download are separate actions. Downloading in another job needs `needs`, because jobs run in parallel by default.
- Default retention is 90 days. `retention-days` overrides it for one artifact but can't exceed the repository or organization limit.
- Artifacts are immutable. A second upload with the same name in a run fails unless you set `overwrite: true`; watch for this in matrix scenarios.
- Know the three download routes: the run summary page, `gh run download`, and the REST API.
- An artifact keeps files produced by a run; a cache reuses dependencies between runs. Don't mix them up.

## Key terms

- **Artifact:** files a job uploads so they outlive the runner, stored with the workflow run.
- **Retention period:** how long GitHub keeps artifacts and logs before deleting them.
- **Immutable:** can't be changed after it is created.
- **Run ID:** the number that identifies one workflow run, used by `gh run download` and the REST API.
