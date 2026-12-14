# The CodeQL advanced setup workflow, line by line

You switch a repository from CodeQL default setup to advanced setup, and GitHub gives you a workflow file full of comments. Before you change it, you need to know what each part does and which small mistakes stop it from working. These notes walk through the file from top to bottom.

## What it is and why it matters

**Default setup** is managed by GitHub: you turn it on in the repository settings and GitHub decides how and when to scan. **Advanced setup** is an ordinary GitHub Actions workflow that lives in your repository, usually as `.github/workflows/codeql.yml`. Because it is a file, you control:

- **when** it runs (triggers)
- **what** its token may do (permissions)
- **which** languages are analyzed and **how** each is built (the matrix and build modes)
- **how** results are labelled (the category)

## How the workflow is organised

| Section | What it sets |
|---|---|
| `on:` | The events that start a scan |
| `permissions:` | What the job's `GITHUB_TOKEN` may read and write |
| `strategy.matrix` | One analysis job per language, each with a build mode |
| `steps:` | Checkout, `init`, an optional build, `analyze` |
| `category` | A label that keeps separate analyses apart |

## Triggers

- `push` to the default branch keeps the alerts for that branch up to date.
- `pull_request` targeting the default branch scans the proposed change, so problems appear before the code is merged. Reading those results is covered when we look at code scanning in pull requests.
- `schedule` runs a scan even when nobody pushes. The `cron` time is in UTC. A scheduled scan picks up newer CodeQL queries for code that has not changed.

## Permissions

- `security-events: write` is required to upload results to code scanning. Without it, the upload fails with a permissions error.
- `contents: read` lets the job check out your code.
- `actions: read` is needed in private repositories, so the action can read details about the workflow run.

The generated workflow sets these on the job and also adds `packages: read`, which lets CodeQL download query packs from a registry. Permissions can be set at workflow level or job level.

## The language matrix and build modes

Each matrix entry is one language, and each runs as its own job. `fail-fast: false` means that if one language fails, the other jobs keep going and still produce results.

| Build mode | What happens | Use it when |
|---|---|---|
| `none` | CodeQL reads the source without building it | Interpreted languages such as Python and JavaScript (the only mode for them), and some compiled languages |
| `autobuild` | CodeQL detects your build system and tries to build the code | A standard build that works without special steps |
| `manual` | You write the build commands between `init` and `analyze` | Autobuild fails, or the build needs special steps |

Which compiled languages support `none` changes over time, so check the current CodeQL documentation for your language.

## The three CodeQL action steps

1. `actions/checkout` checks out the code.
2. `github/codeql-action/init` starts CodeQL. It takes the language and build mode from the matrix, and can also take extra query suites or a config file.
3. For `manual` mode only, your own build commands run while CodeQL traces the build.
4. `github/codeql-action/analyze` runs the queries and uploads the results to code scanning as a SARIF file (SARIF is a standard format for static analysis results).

In older workflows you will often see a separate `github/codeql-action/autobuild` step between `init` and `analyze`. It does the same job as build mode `autobuild`.

## Category

The `analyze` step sets a `category`. In the generated workflow it is `/language:` followed by the language name. Code scanning uses the category to tell analyses of the same commit apart. If two analyses upload with the same category and tool, the newer results replace the older ones.

This matters in a monorepo. If an `api` folder and a `web` folder are scanned by separate jobs, give each its own category, such as `/app:api` and `/app:web`, and both sets of alerts appear side by side.

## Switching from default setup

While default setup is turned on, code scanning does not accept results from an advanced setup workflow, and the upload fails with an error. Only one setup can own CodeQL for a repository. In the repository's code security settings, open the menu next to CodeQL default setup, choose **Switch to advanced** and confirm. GitHub turns default setup off and gives you a workflow to edit. Commit it, then check the **Actions** tab: you should see one analysis job per language.

## Worked example

A repository with JavaScript and Python. Check the file GitHub generates for the current action major versions.

```yaml
name: "CodeQL Advanced"

on:
  push:
    branches: [ "main" ]
  pull_request:
    branches: [ "main" ]
  schedule:
    - cron: "30 2 * * 1"

jobs:
  analyze:
    name: Analyze (${{ matrix.language }})
    runs-on: ubuntu-latest
    permissions:
      security-events: write
      packages: read
      actions: read
      contents: read
    strategy:
      fail-fast: false
      matrix:
        include:
          - language: javascript-typescript
            build-mode: none
          - language: python
            build-mode: none
    steps:
      - name: Checkout repository
        uses: actions/checkout@v5
      - name: Initialize CodeQL
        uses: github/codeql-action/init@v4
        with:
          languages: ${{ matrix.language }}
          build-mode: ${{ matrix.build-mode }}
      - name: Perform CodeQL Analysis
        uses: github/codeql-action/analyze@v4
        with:
          category: "/language:${{ matrix.language }}"
```

For a Go service built by hand, add a matrix entry with `language: go` and `build-mode: manual`, and a step between `init` and `analyze`:

```yaml
      - if: matrix.build-mode == 'manual'
        run: go build ./...
```

## Try it

1. Use a public test repository that contains some JavaScript or Python code.
2. Open **Settings**, then the code security page. If CodeQL default setup is on, open its menu, choose **Switch to advanced** and confirm. If it is off, choose the advanced option for CodeQL analysis.
3. In the editor, read the `on:`, `permissions:` and `matrix` sections. Remove any language your repository does not contain.
4. Commit the workflow to `main`.
5. Open the **Actions** tab and confirm there is one analysis job per language.
6. Open **Security > Code scanning** and check that results arrived for each category.
7. Clean up: delete `.github/workflows/codeql.yml` and turn default setup back on, or delete the test repository.

## Exam tips

- An upload that fails with a permissions error points to a missing `security-events: write`. Remember `actions: read` for private repositories.
- Interpreted languages use build mode `none`. When `autobuild` fails for a compiled language, switch that entry to `manual` and add build steps.
- Several analyses of one commit, such as in a monorepo, need different `category` values; the same category means newer results replace older ones.
- If advanced setup results are rejected, check whether default setup is still on.
- A `schedule` trigger finds issues from newer queries in code that has not changed.

## Key terms

- **Advanced setup**: CodeQL run from a workflow file you own and edit.
- **Language matrix**: the list of languages, one analysis job each.
- **Build mode**: how CodeQL gets code to analyze: `none`, `autobuild` or `manual`.
- **Category**: a label that keeps separate analyses of the same commit apart.
- **SARIF**: the standard file format for static analysis results that code scanning accepts.
