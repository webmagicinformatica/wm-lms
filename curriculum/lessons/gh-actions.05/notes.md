# Webhook and cross-workflow events: repository_dispatch, workflow_run, issues, release

A teammate merges a documentation change in another repository, and you want your website to rebuild. Nobody pushed to your repository, so a `push` trigger never fires. You need a workflow that starts from a signal outside your own code.

## What these events are and why they matter

Most workflows react to code: `push`, `pull_request`, `schedule` or a manual `workflow_dispatch`. GitHub Actions can also start a workflow from other signals. A **webhook event** is a message GitHub raises when something happens. A workflow listens for it in its `on:` block.

| Event | What starts it | Typical use |
|---|---|---|
| `repository_dispatch` | A POST request to the GitHub REST API | Another system or repository asks for a run |
| `workflow_run` | Another workflow in the same repository is requested, in progress or completed | Deploy after CI finishes |
| `issues` | Issue activity, such as `opened`, `edited`, `labeled` or `closed` | Triage and automatic replies |
| `issue_comment` | A comment on an issue or a pull request is created, edited or deleted | Commands typed in comments |
| `release` | Release activity, such as `published`, `released` or `prereleased` | Publishing packages or uploading assets |

## Where the workflow file comes from

For `repository_dispatch`, `workflow_run`, `issues` and `issue_comment`, GitHub uses the workflow file on the **default branch**. If your new workflow exists only on a feature branch, these events will not start it.

The `release` event is different. It uses the workflow file in the commit that the release tag points to.

## repository_dispatch: start a run from an API call

You list the event types the workflow accepts:

```yaml
name: Rebuild docs
on:
  repository_dispatch:
    types: [docs-updated]

jobs:
  rebuild:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Requested by $SOURCE"
        env:
          SOURCE: ${{ github.event.client_payload.source }}
```

The caller sends a POST request to the repository's `dispatches` endpoint. It includes an `event_type`, which must match one of the `types`, and an optional `client_payload`, a JSON object of extra data. With the GitHub CLI:

```bash
gh api repos/my-org/octo-app/dispatches \
  -f event_type=docs-updated \
  -f 'client_payload[source]=docs-repo'
```

A successful call prints nothing (the API answers with status 204, No Content). The caller needs a token with write access to the repository. Check the REST API documentation for the exact permission a fine-grained token needs.

Two details matter:

- The payload arrives in `github.event.client_payload`. Pass it through `env:`, as shown, so untrusted text never becomes part of your script.
- Events caused by the built-in `GITHUB_TOKEN` usually start no new workflow runs. This prevents loops. `repository_dispatch` and `workflow_dispatch` are the exceptions.

## workflow_run: chain workflows

```yaml
name: Deploy after CI
on:
  workflow_run:
    workflows: [CI]
    types: [completed]
    branches: [main]

jobs:
  deploy:
    if: github.event.workflow_run.conclusion == 'success'
    runs-on: ubuntu-latest
    steps:
      - run: echo "CI passed for $SHA"
        env:
          SHA: ${{ github.event.workflow_run.head_sha }}
```

- `workflows` names the other workflows by their `name:` value.
- `types` can be `requested`, `in_progress` or `completed`.
- **Completed means finished, not passed.** Check `github.event.workflow_run.conclusion` before you deploy.
- `branches` or `branches-ignore` filter on the branch the first workflow ran on.
- Chains have a depth limit. Check the current documentation before you build long chains.

The chained workflow runs from the default branch and can use secrets and a write token, even when the first run came from a pull request in a fork. Treat anything it downloads from that run, such as artifacts, as untrusted.

## Issue, comment and release events

If you leave out `types`, every activity type starts the workflow, including edits, labels and closes. Always narrow it.

- `issue_comment` fires for comments on issues **and** on pull requests, because GitHub treats a pull request as a kind of issue. To tell them apart, check whether the issue has a pull request field: `if: github.event.issue.pull_request` runs only for pull request comments, and `if: github.event.issue.pull_request == null` runs only for issue comments.
- For `release`, the `published` type covers releases and pre-releases. The `released` type skips pre-releases (it also fires when a pre-release becomes a full release). The `prereleased` type is for pre-releases only.
- Issue titles, bodies and comments are written by anyone who can open an issue. Treat that text as untrusted input. Script injection covers this risk in depth.

## Worked example: reply to new issues

```yaml
name: Greet new issues
on:
  issues:
    types: [opened]

permissions:
  issues: write

jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - run: gh issue comment "$NUMBER" --body "Thanks, we will triage this soon."
        env:
          GH_TOKEN: ${{ github.token }}
          GH_REPO: ${{ github.repository }}
          NUMBER: ${{ github.event.issue.number }}
```

- `types: [opened]` means editing or labelling an issue does not run it.
- The job only writes a comment, so `permissions` grants `issues: write` and nothing else.
- The GitHub CLI is preinstalled on GitHub-hosted runners. It reads the token from `GH_TOKEN` and the repository from `GH_REPO`, so no checkout step is needed.
- The issue number comes from the event context through `env:`.

## Try it

Actions minutes on public repositories are free.

1. Select **+ > New repository**. Name: `events-lab`. Choose **Public**, tick **Add a README file**, then select **Create repository**.
2. Select **Add file > Create new file**. Name: `.github/workflows/greet.yml`. Paste the worked example and select **Commit changes** to `main`.
3. Open the **Issues** tab, select **New issue**, Title: `Test issue`, then create it.
4. Open the **Actions** tab. You should see a run of "Greet new issues". When it finishes, reload the issue: a comment from `github-actions[bot]` appears.
5. Optional: add the "Rebuild docs" workflow as `.github/workflows/dispatch.yml`. On your computer, sign in with `gh auth login`, then run the `gh api` command with `my-org/octo-app` replaced by your user name and `events-lab`. A "Rebuild docs" run appears, and its log prints `Requested by docs-repo`.
6. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- `workflow_run` with `types: [completed]` fires whatever the result. Expect a question where the fix is checking `github.event.workflow_run.conclusion`.
- For `repository_dispatch`, the API's `event_type` must match `types`, and extra data is read from `github.event.client_payload`.
- `issue_comment` also fires for comments on pull requests.
- `repository_dispatch`, `workflow_run`, `issues` and `issue_comment` run the workflow file from the default branch.
- Events caused by `GITHUB_TOKEN` start no new runs, except `repository_dispatch` and `workflow_dispatch`.

## Key terms

- **Webhook event**: a message GitHub raises when something happens, which a workflow can listen for.
- **Activity type**: a sub-kind of an event, such as `opened` or `published`, chosen with `types`.
- **client_payload**: the optional JSON data sent with a `repository_dispatch` call.
- **Conclusion**: the result of a finished run, such as `success` or `failure`.
- **Default branch**: the repository's main branch, usually `main`.
