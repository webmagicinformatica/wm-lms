# Build a JavaScript action with the toolkit

Imagine the same check running in five repositories. It reads a pull request title, compares it with a limit, and fails with a clear message when the title is too long. If each repository keeps its own copy of a shell script, the copies slowly drift apart. A JavaScript action lets you write that logic once, version it, and call it from any workflow with one `uses:` line.

## What a JavaScript action is

A JavaScript action is a small Node.js program. The runner starts it directly on its own Node runtime, with no container to build or pull. Because of that:

- it starts quickly;
- it runs on Linux, Windows and macOS runners;
- it needs only two files to work: an `action.yml` metadata file and a JavaScript entry file.

GitHub publishes the **Actions toolkit**, a set of npm packages that handle the plumbing between your code and the runner. The two you will use most are `@actions/core` and `@actions/github`.

## How it works

1. A workflow step says `uses:` and points at your action.
2. The runner reads `action.yml`. Its `runs` section names the Node runtime (`using:`) and the file to start (`main:`).
3. Your code uses `@actions/core` to read inputs, set outputs, write logs and mark the step as failed.
4. Your code uses `@actions/github` to read the run context and, when needed, call the GitHub REST API.
5. Everything the toolkit writes appears on the run page as log lines, annotations and step outputs.

### `@actions/core`

| Function | What it does |
|---|---|
| `getInput(name)` | Reads an input. Inputs always arrive as **strings**. |
| `setOutput(name, value)` | Sets a step output (written to the `GITHUB_OUTPUT` file). |
| `setFailed(message)` | Logs an error and sets the exit code so the step fails. It does **not** stop your code. |
| `info`, `debug` | Log lines. `debug` shows only when step debug logging is on. |
| `error`, `warning`, `notice` | Annotations; pass `file` and `startLine` to pin them to a line. |
| `setSecret(value)` | Masks a value in later logs. |
| `startGroup`, `endGroup` | Fold log lines into an expandable section. |
| `exportVariable(name, value)` | Sets an environment variable for later steps (written to `GITHUB_ENV`). |

### `@actions/github`

- `github.context` holds the run context: `eventName`, `sha`, `ref`, `actor`, `repo` (owner and name) and the full event `payload`.
- `github.getOctokit(token)` returns an authenticated REST API client. Pass it a token as an input, often `${{ github.token }}`, and give the job the `permissions:` the call needs.

## Workflow commands from code

Many toolkit functions are wrappers around **workflow commands**, the special log lines the runner understands:

| Toolkit call | What the runner sees |
|---|---|
| `core.error()` | `::error file=...,line=...::message` |
| `core.setSecret()` | `::add-mask::value` |
| `core.startGroup()` | `::group::title` |
| `core.setOutput()` | a line in the `GITHUB_OUTPUT` file |

Using the toolkit means you don't have to format these lines or escape special characters yourself.

## Bundling

The runner **never runs `npm install`** for a JavaScript action. It downloads your action's repository at the ref you chose and starts the `main` file as it is. So the toolkit packages must travel with the action. You have two choices:

- commit the whole `node_modules` folder (works, but it is large and noisy), or
- use a **bundler**, such as esbuild, `@vercel/ncc` or rollup, to pack your code and its dependencies into one file, and commit that file in `dist/`.

Rebuild `dist/` whenever your code or a dependency changes, and always before you tag a release. Many teams add a CI check that fails when `dist/` is out of date.

## Worked example: a pull request title check

`action.yml` at the root of the action's repository:

```yaml
name: Check PR title
description: Fails when a pull request title is too long
inputs:
  max-length:
    description: Longest title allowed
    required: false
    default: '72'
outputs:
  length:
    description: Length of the title
runs:
  using: node24
  main: dist/index.js
```

GitHub has been moving JavaScript actions from Node 20 to Node 24. Check the documentation for the runtimes currently supported in `runs.using`.

`src/index.js`:

```javascript
import * as core from '@actions/core';
import * as github from '@actions/github';

try {
  const max = parseInt(core.getInput('max-length'), 10);
  const title = github.context.payload.pull_request?.title ?? '';
  core.setOutput('length', title.length);

  if (title.length > max) {
    core.setFailed(`Title is ${title.length} characters; limit is ${max}`);
  }
} catch (error) {
  core.setFailed(error.message);
}
```

The `try`/`catch` turns any unexpected error into a clean failure with a readable message. If code after `setFailed` must not run, `return` from your function right after calling it.

To call the API from the same action, add a `token` input and, inside an async function:

```javascript
const octokit = github.getOctokit(core.getInput('token'));
const { owner, repo } = github.context.repo;
await octokit.rest.issues.createComment({
  owner,
  repo,
  issue_number: github.context.issue.number,
  body: 'Please shorten the title.'
});
```

## Try it

1. Create a new public test repository named `title-check-action` and open it in a Codespace.
2. Run `npm init -y`, then `npm install @actions/core @actions/github` and `npm install --save-dev esbuild`.
3. Add a `.gitignore` containing `node_modules/`.
4. Create `action.yml` and `src/index.js` from the worked example.
5. Bundle: `npx esbuild src/index.js --bundle --platform=node --target=node24 --outfile=dist/index.js`. You should see `dist/index.js` created, with its size printed.
6. Add `.github/workflows/title.yml`:

```yaml
name: Title check
on:
  pull_request:
    types: [opened, edited, synchronize]
jobs:
  title:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - id: check
        uses: ./
        with:
          max-length: 40
      - if: always()
        run: echo "Title length was ${{ steps.check.outputs.length }}"
```

7. Commit everything (including `dist/`) to `main`.
8. Create a branch, change any file, and open a pull request with a title longer than 40 characters. The check fails with your message. Edit the title to be shorter; the `edited` event runs it again and it passes.
9. Clean up: delete the test repository (Settings > General > Danger Zone > Delete this repository) and stop the Codespace.

## Exam tips

- A JavaScript action's `runs` section needs `using:` set to a Node runtime and `main:` pointing at the entry file.
- The runner does not install dependencies: commit a bundled `dist/` file (or `node_modules`).
- `core.setFailed` fails the step but does not stop execution; `core.getInput` always returns a string.
- `@actions/github` gives `context` and `getOctokit`; `@actions/core` handles inputs, outputs, logs, masking and annotations.
- JavaScript actions run on Linux, Windows and macOS runners, unlike Docker container actions.

## Key terms

- **Actions toolkit**: GitHub's npm packages for writing actions.
- **`@actions/core`**: inputs, outputs, logging, masking and failure.
- **`@actions/github`**: run context and an authenticated REST API client (Octokit).
- **Bundler**: a tool that packs code and dependencies into one file.
- **Workflow command**: a special log line, such as `::error::`, that the runner acts on.
