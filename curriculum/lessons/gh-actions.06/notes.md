# pull_request vs pull_request_target, and choosing the right event safely

A stranger forks your public repository, changes a test file and opens a pull request. Your workflow starts straight away. Two questions decide whether that is safe: whose code is running, and what can it reach? The answer depends on which pull request event you trigger on.

## Why it matters

A pull request from a fork contains code written outside your team, so you should treat it as untrusted. Your workflows, though, can hold valuable things:

- **Secrets**, such as cloud keys or package registry tokens.
- A **`GITHUB_TOKEN`**, the automatic token for each job, which may be able to push commits, create releases or edit issues.

If untrusted code runs in a job that holds those, the author of the pull request can read them or use them. GitHub offers two events for pull request activity. They look alike in YAML, but they run different code with different access.

## How each event runs

| | `pull_request` | `pull_request_target` |
|---|---|---|
| Workflow file and default checkout | The pull request's merge commit (the change merged into the base branch) | Your repository's own code (the default branch), not the pull request |
| `GITHUB_TOKEN` on a fork pull request | Read-only | Can have write access |
| Secrets on a fork pull request | Not passed (only `GITHUB_TOKEN`) | Available |
| Good for | Building, installing and testing the change | Labelling, commenting and triage that never runs the pull request's code |

Some points to note:

- With `pull_request`, a fork can even edit the workflow file, and the edited file is what runs. That is acceptable, because the run has a read-only token and no secrets.
- The restrictions are about forks. A pull request from a branch in your own repository already gets secrets and the normal token under `pull_request`, because only people with write access can push branches there.
- Under `pull_request_target`, `github.ref` and `github.sha` point at your repository's code, while `github.event.pull_request.head.sha` still tells you the pull request's latest commit. GitHub has adjusted exactly which ref this event uses over time, so check the current "Events that trigger workflows" documentation for the details.
- Both events accept the same activity `types`, such as `opened`, `synchronize` and `labeled`.

## The classic mistake

`pull_request_target` is safe by default, because `actions/checkout` fetches your own trusted code. The trouble starts when someone wants to test the contribution and tells checkout to fetch the pull request instead:

```yaml
# DANGEROUS: do not use
on: pull_request_target

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          ref: ${{ github.event.pull_request.head.sha }}
      - run: npm ci
      - run: npm test
        env:
          API_KEY: ${{ secrets.API_KEY }}
```

Read it line by line:

1. The trigger gives the job secrets and a token that can write.
2. `ref:` swaps your trusted code for the fork's code.
3. `npm ci` runs install scripts defined in `package.json`, and `npm test` runs the test files. Both now come from the fork.

That code can send `API_KEY` somewhere else, or use the token to push changes to your repository. This pattern is often called a "pwn request". Removing the `env:` line is not enough on its own: the token is still in the job (checkout saves it in the Git configuration by default), and code from an earlier step can change what later steps do.

## Safe patterns

1. **Build and test untrusted code with `pull_request`.** Fork runs get no secrets and a read-only token, which is exactly what you want.
2. **Keep `pull_request_target` for jobs that never run the pull request's code**, such as adding a label or posting a welcome comment. Don't check out the pull request's head.
3. **Split privileged work.** A `pull_request` workflow builds and uploads its results as an artifact. A second workflow triggered by `workflow_run` runs from your default branch with access to secrets, downloads the artifact and acts on it. Treat that artifact as data: read it and check it, never execute it.
4. **Grant the least permissions.** Add a `permissions:` block that gives each workflow only what it needs.
5. **Pass event fields through `env:`.** Pull request titles and branch names are written by the contributor. Never place them straight into a `run:` script.
6. **If you truly must run contributed code with secrets,** put a person in the loop with an environment that has required reviewers, and review the exact commit before you approve.

## Worked example: a safe pair

The test workflow runs the contribution with no secrets:

```yaml
name: CI
on:
  pull_request:
    branches: [main]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: npm ci
      - run: npm test
```

The welcome workflow uses `pull_request_target`, but never checks out or runs the pull request's code:

```yaml
name: Welcome
on:
  pull_request_target:
    types: [opened]
permissions:
  pull-requests: write
jobs:
  welcome:
    runs-on: ubuntu-latest
    steps:
      - run: gh pr comment "$PR_URL" --body "Thanks for the pull request. A maintainer will review it soon."
        env:
          GH_TOKEN: ${{ github.token }}
          PR_URL: ${{ github.event.pull_request.html_url }}
```

## Try it

1. Create a new public test repository and tick **Add a README file**.
2. Choose **Add file > Create new file**, name it `.github/workflows/compare.yml`, paste the YAML below and commit it to `main`. A `pull_request_target` workflow only runs when it exists on the default branch.

```yaml
name: Compare events
on:
  pull_request:
  pull_request_target:
permissions:
  contents: read
jobs:
  show:
    runs-on: ubuntu-latest
    steps:
      - run: |
          echo "Event: $EVENT"
          echo "Ref: $REF"
          echo "SHA: $SHA"
          echo "PR head SHA: $HEAD_SHA"
        env:
          EVENT: ${{ github.event_name }}
          REF: ${{ github.ref }}
          SHA: ${{ github.sha }}
          HEAD_SHA: ${{ github.event.pull_request.head.sha }}
```

3. Open `README.md`, select the pencil icon, change a line, choose **Commit changes**, select **Create a new branch**, then **Propose changes** and **Create pull request**.
4. Open the **Actions** tab. You should see two runs. In the `pull_request` run, the ref looks like `refs/pull/1/merge`. In the `pull_request_target` run, the ref is `refs/heads/main`, and its SHA differs from the PR head SHA.
5. Clean up: **Settings > General > Danger Zone > Delete this repository**.

## Exam tips

- A fork pull request under `pull_request` gets a read-only `GITHUB_TOKEN` and no secrets. Under `pull_request_target`, it runs in your repository's context with secrets and a token that can write.
- A question showing `pull_request_target` plus a checkout of `github.event.pull_request.head.sha` plus a build or test step is describing the vulnerability. The fix is `pull_request`, or a split with `workflow_run`.
- Labelling and commenting on fork pull requests is the legitimate use of `pull_request_target`.
- A `workflow_run` workflow also runs with access to secrets, so treat artifacts from the pull request run as untrusted data.
- A tight `permissions:` block limits the damage if something goes wrong.

## Key terms

- **Fork pull request**: a pull request opened from a copy of the repository owned by someone else.
- **Merge commit (for a pull request)**: a temporary commit of the change merged into the base branch, used by `pull_request` runs.
- **`pull_request_target`**: a pull request event that runs in the target repository's context, with secrets and a token that can write.
- **Pwn request**: the attack where a privileged workflow checks out and runs code from a pull request.
- **`workflow_run`**: an event that starts one workflow after another finishes, in the default branch's context.
