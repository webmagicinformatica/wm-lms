# Scheduled and manual runs: schedule and workflow_dispatch inputs

It is two in the morning, and nobody is pushing code. You still want your tests to run against the latest build every night. Sometimes you also want the opposite: a button that runs a workflow right now, with a few choices filled in. GitHub Actions has two triggers for these cases. `schedule` runs a workflow on a clock. `workflow_dispatch` runs it on request.

## What they are and why they matter

Most workflows start because code changed, through `push` or `pull_request`. These two triggers start a workflow for a different reason.

- **`schedule`** runs a workflow at repeating times, written as a cron expression. Use it for nightly tests, weekly dependency checks or a daily report.
- **`workflow_dispatch`** adds a **Run workflow** button in the Actions tab. You can also start it from the GitHub CLI or the REST API. Use it for smoke tests, one-off maintenance or a manual deploy.

Both go under the `on:` key. One workflow can have a schedule, a button and a push trigger at the same time.

## How schedule works

A cron expression has five fields, separated by spaces:

| Field | Allowed values | Example |
|---|---|---|
| Minute | 0 to 59 | `17` |
| Hour | 0 to 23 | `2` |
| Day of the month | 1 to 31 | `*` |
| Month | 1 to 12 | `*` |
| Day of the week | 0 to 6 (0 is Sunday) | `*` |

A `*` means every value. So `17 2 * * *` means 02:17 every day, and `0 6 * * 1` means 06:00 every Monday.

Things to remember:

- **Times are always UTC** (Coordinated Universal Time), not your local time. For a team in India (UTC plus 5:30), `17 2 * * *` runs at 07:47 local time.
- A scheduled run uses the **latest commit on the default branch**. Changing the schedule on a feature branch has no effect until you merge it.
- The shortest interval is once every five minutes.
- You can list several `cron` entries. The `github.event.schedule` value tells a step which one fired.

## When schedules surprise you

- **Delays at busy times.** A schedule is a request, not a promise. Under heavy load, scheduled runs can start late. The busiest moment is the start of every hour. If load is high enough, some queued runs can be dropped. Pick a minute away from the top of the hour, such as `:17` or `:43`.
- **Inactive public repositories.** In a public repository, scheduled workflows are disabled automatically after 60 days with no repository activity. GitHub notifies you. You can turn the workflow back on from the Actions tab (select the workflow, then **Enable workflow**) or with `gh workflow enable`.
- **Minutes.** On GitHub-hosted runners, public repositories run for free. Private repositories use your included minutes, so a frequent schedule adds up. Check the current billing documentation.

## How workflow_dispatch works

The **Run workflow** button only appears when the workflow file is on the default branch. To run it, open the **Actions** tab, select the workflow in the left list and choose **Run workflow**. Pick a branch, fill in the inputs, and select the green **Run workflow** button.

Each input has a type, and the type decides what the form shows:

| Type | Form control | Notes |
|---|---|---|
| `string` | Text box | Accepts any text |
| `number` | Text box | Must be numeric |
| `boolean` | Checkbox | `true` or `false` |
| `choice` | Dropdown | Needs an `options` list |
| `environment` | Dropdown | Lists the repository's environments |

Each input can also have `description` (the label in the form), `required` and `default`. There is a limit on how many inputs one workflow can have; check the current documentation.

Read inputs with the `inputs` context, for example `inputs.verbose`. In the `inputs` context a boolean stays a boolean. The older `github.event.inputs` context turns every value into a string.

## Validating inputs

The form helps, but it is not a full check.

- A `choice` input limits the values. This is the simplest validation you have.
- A `string` input accepts any text, and callers using the CLI or the API never see your form.
- Add an early step that checks the format, prints a clear error and exits with a non-zero code, so the job stops before doing real work.
- Pass inputs into scripts through `env:` rather than writing `${{ inputs.x }}` straight into `run:`. This protects you from script injection, which is covered in its own topic.

## Worked example

This workflow runs every night at 02:17 UTC and also has a button with three inputs.

```yaml
name: Nightly and manual smoke test

on:
  schedule:
    - cron: '17 2 * * *'
  workflow_dispatch:
    inputs:
      environment:
        description: 'Where to test'
        type: choice
        options: [staging, production]
        default: staging
      verbose:
        description: 'Print extra detail'
        type: boolean
        default: false
      version:
        description: 'Version to check, like 1.4.0 (optional)'
        type: string
        required: false

jobs:
  smoke:
    runs-on: ubuntu-latest
    steps:
      - name: Validate version input
        env:
          VERSION: ${{ inputs.version }}
        run: |
          if [[ -z "$VERSION" || "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
            echo "Version input is fine"
          else
            echo "::error::version must look like 1.4.0"
            exit 1
          fi
      - name: Smoke test
        env:
          TARGET: ${{ inputs.environment || 'staging' }}
          VERBOSE: ${{ inputs.verbose }}
        run: echo "Testing $TARGET (verbose=$VERBOSE)"
```

On a scheduled run there are no inputs, so `inputs.environment` is empty. The expression `inputs.environment || 'staging'` gives a safe fallback.

From a terminal, the GitHub CLI does the same as the button:

```bash
gh workflow run nightly-smoke.yml --ref main -f environment=staging -f verbose=true -f version=1.4.0
```

The CLI confirms that it created a `workflow_dispatch` event. The run then appears in the Actions tab.

## Try it

1. In a public test repository you own, select **Add file > Create new file** and name it `.github/workflows/nightly-smoke.yml`.
2. Paste the worked example and commit it to the default branch.
3. Open **Actions**, select **Nightly and manual smoke test**, choose **Run workflow**, keep the defaults and start the run.
4. Open the run and check the smoke test log line shows `staging`.
5. Run it again with **version** set to `abc`. The validation step fails and shows the error as an annotation on the run page.
6. Optional: run the `gh workflow run` command above from a terminal or Codespace.
7. Clean up: delete `.github/workflows/nightly-smoke.yml`, or select the workflow and choose **... > Disable workflow** so the nightly run stops.

## Exam tips

- Cron in GitHub Actions is always UTC and has five fields: minute, hour, day of month, month, day of week.
- Scheduled runs use the latest commit on the default branch. The Run workflow button only appears when the file is on the default branch.
- Know the five input types: `string`, `number`, `boolean`, `choice` (needs `options`) and `environment`.
- In a public repository, scheduled workflows are disabled after 60 days with no repository activity.
- `inputs.<name>` keeps booleans as booleans; `github.event.inputs.<name>` gives strings.

## Key terms

- **Cron expression**: a five-field line that describes repeating times.
- **UTC**: Coordinated Universal Time, the time zone every GitHub Actions schedule uses.
- **`schedule` event**: a trigger that starts a workflow from a cron expression.
- **`workflow_dispatch` event**: a trigger that starts a workflow on request, from the UI, the CLI or the API.
- **`inputs` context**: the values a person or caller supplied for a manual run.
