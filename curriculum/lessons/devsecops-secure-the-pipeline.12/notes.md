# Auditing workflows with actionlint and zizmor

You open a pull request that changes a workflow file. It is forty lines of YAML. Somewhere in it there could be a script injection, an action pinned to a branch that anyone with write access can move, or a token with far more scopes than the job needs. Reading every workflow by eye does not scale. Two free, open source tools can do the reading for you: **actionlint** and **zizmor**.

## Two tools, two questions

| Tool | Question it answers | Typical findings |
|---|---|---|
| actionlint | Will this workflow run the way I think it will? | Bad keys, broken `${{ }}` expressions, unknown runner labels, wrong `needs:`, shell errors in `run:` |
| zizmor | How could an attacker abuse this workflow? | Template injection, unpinned actions, broad permissions, dangerous triggers, persisted credentials |

**actionlint** is a static checker for GitHub Actions workflow files. It checks syntax and expression types. When **shellcheck** (a linter for shell scripts) is installed, it also checks the scripts inside `run:` steps. It can also warn about some untrusted inputs used in inline scripts.

**zizmor** is a static security auditor for GitHub Actions. It groups its checks into **audits**. Each finding names the audit that raised it, with a severity, a confidence level, the file and line, and a link to the audit's documentation.

Use both. actionlint keeps workflows correct. zizmor keeps them safe.

## The zizmor audits that matter most

| Audit | What it means | Usual fix |
|---|---|---|
| `template-injection` | An attacker-controlled value, such as a pull request title, is expanded with `${{ }}` directly inside a script | Pass the value through `env:` and use a quoted shell variable |
| `unpinned-uses` | An action is referenced by a branch or tag that can be moved | Pin to a full commit SHA, keep the version in a comment |
| `excessive-permissions` | The token has more scopes than needed, often because there is no `permissions:` block | `permissions: {}` at the top, minimal scopes per job |
| `dangerous-triggers` | Events such as `pull_request_target` or `workflow_run` run with the base repository's secrets and token | Use `pull_request`, or split privileged work into a separate workflow |
| `artipacked` | `actions/checkout` leaves the token on disk (credential persistence) | `persist-credentials: false` |

zizmor has more audits than these, and some of them call the GitHub API. Locally you can skip those with `--offline`. In CI, give zizmor a token through the `GH_TOKEN` variable. You can also filter by severity with `--min-severity`. Audit names and flags change between releases, so check the zizmor documentation for the current list.

## Worked example: a vulnerable workflow

```yaml
name: greet
on:
  pull_request_target:

jobs:
  greet:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          ref: ${{ github.event.pull_request.head.sha }}
      - run: echo "Title: ${{ github.event.pull_request.title }}"
      - uses: my-org/label-action@main
```

zizmor reports all five audits on this file:

- **dangerous-triggers** on `pull_request_target`.
- **artipacked**, because checkout keeps the token on disk.
- **template-injection**, because a title containing a semicolon and a command would run that command.
- **unpinned-uses**, because `@main` is a branch.
- **excessive-permissions**, because there is no `permissions:` block.

actionlint may also warn about the untrusted title in the script.

The fixed version:

```yaml
name: greet
on:
  pull_request:
permissions: {}

jobs:
  greet:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - env:
          PR_TITLE: ${{ github.event.pull_request.title }}
        run: echo "Title: $PR_TITLE"
```

The third-party step is removed. If you need it, pin it by SHA. Replace each tag with the full commit SHA and keep the tag as a comment (`@<sha> # v5`). You can look up the SHA with:

```bash
gh api repos/actions/checkout/commits/v5 --jq .sha
```

The command prints one 40-character commit SHA. Run zizmor again, and the findings you fixed are gone.

## Running both locally and in CI

Locally, for example in a Codespace:

```bash
pipx install zizmor
zizmor --offline .github/workflows/
docker run --rm -v "$(pwd):/repo" --workdir /repo rhysd/actionlint:latest -color
```

zizmor prints each finding with its audit name and location. actionlint prints one line per problem in the form `file:line:col: message [rule]`, and prints nothing when the files are clean.

In CI, run both on pull requests that touch workflow files, and on pushes to `main`. The push run keeps the alerts on the default branch up to date. zizmor writes SARIF, the standard results format that code scanning reads. `github/codeql-action/upload-sarif` sends it to the Security tab. The upload needs `security-events: write`. On private repositories it also needs `actions: read`.

```yaml
name: workflow-audit
on:
  pull_request:
    paths:
      - ".github/workflows/**"
  push:
    branches: [main]
    paths:
      - ".github/workflows/**"

permissions: {}

jobs:
  actionlint:
    runs-on: ubuntu-latest
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Run actionlint
        run: |
          bash <(curl -sSfL https://raw.githubusercontent.com/rhysd/actionlint/main/scripts/download-actionlint.bash)
          ./actionlint -color

  zizmor:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@v5
        with:
          persist-credentials: false
      - name: Run zizmor
        env:
          GH_TOKEN: ${{ github.token }}
        run: pipx run zizmor --format sarif . > results.sarif
      - name: Upload SARIF
        if: always()
        uses: github/codeql-action/upload-sarif@v4
        with:
          sarif_file: results.sarif
          category: zizmor
```

How this job behaves:

- `if: always()` uploads the results even when the zizmor step exits with an error.
- `category: zizmor` keeps these alerts apart from CodeQL and other tools.
- The alerts close on their own when a later run no longer finds them.

Before you use it:

- Pin the tool versions. The download script and `pipx run zizmor==<version>` both accept a version from each project's releases page.
- Replace the action tags with SHAs.
- zizmor also has an official action, `zizmorcore/zizmor-action`, that can do the SARIF upload for you. Check its README for current inputs.

## Fixing vs suppressing

**Fix by default.** A fix removes the risk, and the alert closes as fixed.

**Suppress only a false positive or an accepted risk.** An example is a `pull_request_target` job that never checks out or runs pull request code. zizmor accepts an inline comment on the flagged line that names the audit:

```yaml
on:
  pull_request_target: # zizmor: ignore[dangerous-triggers] labels only, never checks out PR code
```

Rules for suppressions:

- Always write the reason next to the comment.
- Keep `.github/workflows/` under CODEOWNERS, so a reviewer sees every suppression in the pull request.
- zizmor also supports a configuration file for ignores. See its documentation for the format.
- In the Security tab, dismiss an alert with the matching reason rather than leaving it open.

## Try it

1. Open your fork of the sample app in a Codespace.
2. Install the tools: `pipx install zizmor`. Make sure Docker works with `docker version`.
3. Create `.github/workflows/greet.yml` with the vulnerable workflow above. Do not commit it.
4. Run `zizmor --offline .github/workflows/greet.yml` and note the five audit names. Run the actionlint Docker command and read its output.
5. Replace the file with the fixed version and run both tools again. The five findings should be gone.
6. Clean up: delete `greet.yml` with `rm .github/workflows/greet.yml`, confirm `git status` shows no changes, and stop the Codespace.

## Common mistakes

- Running only actionlint and assuming a valid workflow is a safe one.
- Suppressing a template injection instead of moving the value into `env:`.
- Forgetting `security-events: write`, so the SARIF upload fails.
- Uploading without a `category` when several tools write SARIF, so results from different tools get mixed up.
- Running the audit only on pull requests, so alerts on `main` are never marked fixed.

## Key terms

- **actionlint**: a static checker for workflow syntax, expressions and run scripts.
- **zizmor**: a static security auditor for GitHub Actions workflows.
- **Audit**: one named zizmor check, such as `template-injection`.
- **SARIF**: Static Analysis Results Interchange Format, the JSON results format code scanning reads.
- **Suppression**: an ignore marker that hides a finding. It should always carry a reason.
