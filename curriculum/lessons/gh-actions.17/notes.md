# Job summaries and status badges

Your tests fail, and a teammate asks which ones. To answer, you open the run, expand the test step and scroll through hundreds of log lines. A **job summary** fixes this. The job writes a short Markdown report, and GitHub shows that report on the run's summary page. A **status badge** fixes a related problem. It shows the latest result of a workflow in your README, so people can see the state of the build without opening the Actions tab.

## What a job summary is

A job summary is a report that a job writes while it runs. You write it in GitHub Flavored Markdown, so headings, lists, links and tables all work. GitHub displays it on the summary page of the workflow run, so people can read it without opening any logs.

Typical content:

- a table of test results, with passed and failed counts per suite
- a link to a deployed preview, or to the commit that was built
- the version number or image tag the job produced

A summary is for people. It does not pass data to other steps or jobs. To pass data, use step and job outputs or artifacts.

## How GITHUB_STEP_SUMMARY works

For every step, the runner creates a temporary file. It puts the path of that file in an environment variable called `GITHUB_STEP_SUMMARY`. Your step writes Markdown into that file.

- `>>` appends to the file. This is what you normally use.
- `>` overwrites the file and replaces anything this step wrote earlier.
- `rm "$GITHUB_STEP_SUMMARY"` removes the step's summary completely.

When the step finishes, GitHub collects the file. GitHub keeps each step's content separately. The job summary is the content of all the steps together, in step order. Every job in a run gets its own summary, and all of them appear on the run's summary page.

On Windows runners, the default shell is PowerShell. The same idea works there with PowerShell's environment variable syntax:

```powershell
"## Test results" >> $env:GITHUB_STEP_SUMMARY
```

Each step summary has a size limit. Check the current documentation before you write very large reports. For long output, upload an artifact and write a short summary that tells people where to find it.

## Worked example: a test results table

This workflow simulates a test run and then writes a results table:

```yaml
name: Summary demo

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  report:
    runs-on: ubuntu-latest
    steps:
      - name: Run tests (simulated)
        run: echo "Pretend the tests ran here"

      - name: Write test summary
        if: always()
        run: |
          echo "## Test results" >> "$GITHUB_STEP_SUMMARY"
          echo "| Suite | Passed | Failed |" >> "$GITHUB_STEP_SUMMARY"
          echo "| --- | --- | --- |" >> "$GITHUB_STEP_SUMMARY"
          echo "| unit | 42 | 0 |" >> "$GITHUB_STEP_SUMMARY"
          echo "| api | 17 | 1 |" >> "$GITHUB_STEP_SUMMARY"
          COMMIT_URL="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/commit/$GITHUB_SHA"
          echo "" >> "$GITHUB_STEP_SUMMARY"
          echo "Built from [this commit]($COMMIT_URL)." >> "$GITHUB_STEP_SUMMARY"
```

What to notice:

- `if: always()` makes the step run even when an earlier step fails. A failed run is exactly when you need the report.
- A Markdown table needs a header row, then a separator row of dashes, then one row for each line of data.
- The `echo ""` line adds a blank line, which ends the table. Without it, Markdown treats the next line as another table row.
- `GITHUB_SERVER_URL`, `GITHUB_REPOSITORY` and `GITHUB_SHA` are default environment variables on every runner. Because of them, the link always points to the commit that was built.
- The numbers are only examples. In a real pipeline, you read them from your test tool's report instead of typing them.

## Status badges

A status badge is a small image that shows whether a workflow's latest run passed or failed. Most teams put it at the top of the README.

To create one in the UI, open the **Actions** tab and select the workflow in the left list. Then open the **...** menu, choose **Create status badge**, pick a branch and an event, and copy the Markdown.

The badge is a URL built from the owner, the repository and the workflow file name:

```text
https://github.com/my-org/octo-app/actions/workflows/ci.yml/badge.svg
```

| Query parameter | Example | What the badge shows |
|---|---|---|
| none | `badge.svg` | the latest run on the default branch |
| `branch` | `badge.svg?branch=release` | the latest run on that branch |
| `event` | `badge.svg?event=push` | the latest run triggered by that event |
| both | `badge.svg?branch=main&event=push` | the latest push run on `main` |

Wrap the image in a link to the workflow page. A click on the badge then takes people to the runs:

```markdown
[![CI](https://github.com/my-org/octo-app/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/my-org/octo-app/actions/workflows/ci.yml)
```

Badges for private repositories can't be accessed from outside sites. You can't embed them or link to them from a site outside GitHub.

## Logs vs job summaries

| | Logs | Job summary |
|---|---|---|
| Content | everything a step prints | only what you choose to write |
| Format | plain text | rendered Markdown |
| Where you read it | expand each step | shown on the run's summary page |
| Who can see it | anyone who can see the run | the same, so never write secrets into it |

## Try it

1. Open a test repository you own, or create a new one with a README.
2. Select **Add file > Create new file**. Name: `.github/workflows/summary-demo.yml`. Paste the worked example, then select **Commit changes** and commit to the default branch.
3. Open the **Actions** tab, select **Summary demo** in the left list, open **Run workflow** and select **Run workflow**.
4. Open the run. The test results table and the commit link appear on the run's summary page.
5. Edit the workflow and change the first step's command to `exit 1`. Run it again. The run fails, but the summary still appears because of `if: always()`.
6. Back in **Actions > Summary demo**, open the **...** menu, choose **Create status badge**, and copy the Markdown. Paste it at the top of your README and commit. The badge shows the failed state of the latest run.
7. Clean up: delete `.github/workflows/summary-demo.yml` and remove the badge line from the README. If you created the repository only for this, delete it instead from **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- `GITHUB_STEP_SUMMARY` holds the path of a file that is unique to each step. Write to it with `>>` to append. `>` overwrites what that step wrote.
- The step summaries in a job combine, in step order, into one job summary on the run's summary page.
- Summaries use GitHub Flavored Markdown, so tables and links work. They are for people and do not pass data between jobs.
- The badge URL is `.../actions/workflows/<file>/badge.svg`. Without parameters, it shows the default branch. Use `?branch=` and `?event=` to narrow it.

## Key terms

- **Job summary**: a Markdown report written by a job and shown on the run's summary page.
- **`GITHUB_STEP_SUMMARY`**: the environment variable that holds the path of the current step's summary file.
- **Status badge**: an image that shows whether a workflow's latest run passed or failed.
- **Query parameter**: the part of a URL after `?`, such as `branch=main`, that changes what the badge reports.
