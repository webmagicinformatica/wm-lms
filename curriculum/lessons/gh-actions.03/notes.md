# Repository events: push, pull_request and filters

You fix a typo in a README file, push it, and the whole test suite starts again. No code changed, yet you waited for a build and used runner minutes. The usual cause is a trigger with no filters. Here you'll see how the `push` and `pull_request` events work, and how to make a workflow run only for the branches, tags and files that matter.

## The two everyday events

A workflow starts when an **event** happens in the repository. You list events under the `on:` key.

- `push` fires when commits or tags are pushed to the repository.
- `pull_request` fires when there is activity on a pull request, such as opening it or pushing new commits to its branch.

With no filters, `on: [push, pull_request]` runs the workflow for a push to any branch and for every pull request. A push to a branch that has an open pull request then starts two runs of the same workflow: one for the push and one for the pull request. Filters trim this down.

## Filters: branches, tags and paths

Filters sit under the event name and use **glob patterns**: `*` matches any characters except `/`, and `**` matches across folder levels.

| Filter | What it matches | Example |
|---|---|---|
| `branches` / `branches-ignore` | Branch names. For `pull_request`, the **base** branch (the one you merge into) | `main`, `releases/**` |
| `tags` / `tags-ignore` | Names of pushed tags (`push` only) | `v*` matches `v1.0.0` |
| `paths` / `paths-ignore` | Files changed by the commits | `docs/**`, `'**.md'` |

Rules to remember:

- With `paths`, the workflow runs if at least one changed file matches. With `paths-ignore`, it is skipped only if every changed file matches an ignore pattern.
- You can't use a filter and its `-ignore` form on the same event (for example `branches` with `branches-ignore`). To include and exclude together, use a `!` pattern inside the filter. A later pattern overrides an earlier one.
- When you set both a branch filter and a path filter, both must match.
- For `push`, if you set only `tags`, pushes to branches don't run the workflow; if you set only `branches`, pushed tags don't. Set neither and both run.
- Path filters are not evaluated for pushes of tags.
- A workflow skipped by a filter leaves its checks **Pending**. If that check is required for merging, the pull request is blocked, so be careful with path filters on required checks.

```yaml
on:
  push:
    branches:
      - 'releases/**'
      - '!releases/**-alpha'
```

This runs for pushes to any branch under `releases/`, except branches whose names end in `-alpha`.

## Activity types

Some events have **activity types**: the specific things that happened. `push` has none. `pull_request` has many, including `opened`, `synchronize` (new commits pushed to the pull request's branch), `reopened`, `labeled`, `ready_for_review` and `closed`.

If you leave out `types`, a `pull_request` workflow runs on `opened`, `synchronize` and `reopened`. List `types` when you need something else, for example `labeled` to react when a label is added. Only the types you list start the workflow, so include the defaults if you still want them.

## Pull requests from forks

A **fork** is another account's copy of your repository. In a public repository, anyone can open a pull request from a fork, and that pull request contains code you haven't reviewed. So a `pull_request` run from a fork gets a **read-only** `GITHUB_TOKEN`, and your repository secrets are not passed to the runner. The tests still run, but the code can't use the token to push changes, and it can't read your secrets. Depending on your repository settings, a maintainer may also need to approve runs from outside contributors before they start. The `pull_request_target` event behaves differently and needs extra care; see the comparison of `pull_request` and `pull_request_target`.

## Worked example: one commit, two workflows

Two workflows live in the same repository.

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push:
    branches: [main]
    paths-ignore: ['docs/**', '**.md']
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened, labeled]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Running tests"
```

```yaml
# .github/workflows/docs.yml
name: Docs
on:
  push:
    branches: [main]
    paths: ['docs/**']
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - run: echo "Checking the docs"
```

You push one commit to `main` that changes only `docs/guide.md`:

- **CI** is skipped, because every changed file matches `docs/**`.
- **Docs** runs, because a changed file matches its `paths` filter.

The same commit triggers one workflow but not the other. A pull request into `main` still runs CI, even for docs changes, because its `pull_request` trigger has no path filter. The `labeled` type also starts a run when someone adds a label.

## Try it

Use a public test repository, so the runs on GitHub-hosted runners stay free.

1. Create a new public repository named `trigger-filters-demo` and tick **Add a README file**.
2. Select **Add file > Create new file**, name it `.github/workflows/ci.yml`, paste the CI workflow above and select **Commit changes**. On the **Actions** tab, CI runs.
3. Create `.github/workflows/docs.yml` the same way with the Docs workflow. CI runs again, because this change is outside `docs/`. Docs does not run.
4. Create `docs/guide.md` with one line of text and commit it. Only **Docs** runs.
5. Edit `README.md` and commit. No workflow runs: CI ignores `**.md`, and Docs watches only `docs/`.
6. Clean up: open **Settings > General**, scroll to **Danger Zone** and select **Delete this repository**.

## Exam tips

- For `pull_request`, `branches` matches the **base** branch, not the branch the work was done on.
- A filter and its `-ignore` form can't be used together on one event; use `!` patterns instead.
- With both branch and path filters, both must match. On `push` with only `tags` set, branch pushes don't trigger the workflow.
- Default `pull_request` types are `opened`, `synchronize` and `reopened`.
- Fork `pull_request` runs get a read-only `GITHUB_TOKEN` and no repository secrets.

## Key terms

- **Event**: something that happens in the repository and can start a workflow.
- **Filter**: a list of patterns under an event that limits when it triggers.
- **Glob pattern**: a name pattern using `*` (within one folder level) and `**` (across levels).
- **Base branch**: the branch a pull request merges into.
- **Activity type**: the specific action within an event, such as `opened` or `labeled`.
- **Fork**: another account's copy of a repository.
