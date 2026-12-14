# Lab: Fork the vulnerable workflows and run a first audit

**Goal**

You start with a repository whose GitHub Actions workflows have four classic weaknesses: script injection from a pull request title, a `pull_request_target` job that runs code from the pull request, actions referenced by movable tags, and broad token permissions with credentials left on disk. In this lab you fork it, switch off the two workflows strangers could trigger, read each workflow, and run a first audit with actionlint and zizmor. The next labs fix each weakness.

**Where and cost**

- **Where:** the GitHub web UI and a GitHub Codespace (a cloud development environment that opens VS Code in your browser).
- **Time:** about 10 minutes.
- **Cost:** free on a free GitHub account if you follow these steps. The repository is public, so standard GitHub-hosted runners and code scanning SARIF uploads are free. The Codespace uses your account's free monthly Codespaces allowance; if you have raised your Codespaces spending limit, usage beyond the allowance is billed.

**Before you start**

- You need a free GitHub account, signed in, and basic Git commands: `add`, `commit` and `push`.
- You need the link to the `vulnerable-workflows` repository from the lab resources on the lesson page. If it is not available, recreate the repository from the starting files in the appendix at the end of this lab.
- actionlint and zizmor are covered in depth in "Auditing workflows with actionlint and zizmor" later in this section. Here you only run them to record what is wrong before you change anything.

> **Safety note.** The starting workflows are deliberately unsafe. You will turn off the two workflows that strangers could trigger with a pull request before you do anything else. Do not add any real secrets to this repository.

## Open the repository in a Codespace

1. Open the `vulnerable-workflows` repository link from the lab resources.
2. Select **Fork** (top right).
3. On the **Create a new fork** page:
   - **Owner:** your account.
   - **Repository name:** `vulnerable-workflows`.
   - Leave **Copy the `main` branch only** ticked.
   - Select **Create fork**.
4. In your fork, open the **Actions** tab. GitHub shows "Workflows aren't being run on this forked repository". Select **I understand my workflows, go ahead and enable them**.
5. Turn off the two workflows that a pull request can trigger:
   - In the left sidebar of the **Actions** tab, select **PR tests**. Open the **...** menu at the top right of the run list and select **Disable workflow**.
   - Repeat for **PR title check**.
6. Go back to the **Code** tab. Select the green **Code** button, open the **Codespaces** tab and select **Create codespace on main**. A browser tab opens with VS Code. Wait until the terminal at the bottom is ready.
7. In the Explorer on the left, open `.github/workflows/` and read each file. Here is what each workflow is for and what is wrong with it.

| File | Workflow name | What it does | What is wrong |
|---|---|---|---|
| `ci.yml` | CI | Runs `npm test` on every push to `main` | No `permissions:` block; checkout leaves the token on disk; actions pinned by tag |
| `pr-title.yml` | PR title check | Fails a pull request whose title starts with `WIP` | Puts the pull request title straight into a shell script |
| `pr-test.yml` | PR tests | Tests pull requests and comments the result | Uses `pull_request_target`, checks out the pull request's code and runs it with `permissions: write-all` |

## Run actionlint and zizmor, and save the findings

**actionlint** checks workflow syntax, expressions and shell scripts. **zizmor** is a security auditor for GitHub Actions.

1. Install actionlint with its official download script, then move the binary onto your `PATH`. Run this in the Codespace terminal:

   ```bash
   cd /tmp
   bash <(curl -sSfL https://raw.githubusercontent.com/rhysd/actionlint/main/scripts/download-actionlint.bash)
   sudo mv ./actionlint /usr/local/bin/actionlint
   cd /workspaces/vulnerable-workflows
   actionlint -version
   ```

   You should see the installed version number printed.

2. Install zizmor with pipx:

   ```bash
   pipx install zizmor
   zizmor --version
   ```

   You should see the zizmor version. Write it down; you can pin it in CI later. If `pipx` is not found, use `python3 -m pip install --user zizmor` instead.

3. Create a folder for the results and run both tools, saving their output:

   ```bash
   mkdir -p audit
   actionlint 2>&1 | tee audit/actionlint-before.txt
   zizmor . 2>&1 | tee audit/zizmor-before.txt
   ```

   What to expect:
   - **actionlint** prints lines in the form `file:line:column: message [rule]`. One of them warns that `github.event.pull_request.title` is potentially untrusted and should be passed through an environment variable.
   - **zizmor** prints one block per finding, each with a severity and an audit name. Expect names such as `template-injection` in `pr-title.yml`, `dangerous-triggers` in `pr-test.yml`, `excessive-permissions` and `artipacked` (checkout credentials left on disk). It ends with a summary line counting findings by severity. The exact list and severities depend on the zizmor version.

4. List only the high-severity findings. These are the ones you must clear:

   ```bash
   zizmor --min-severity=high . 2>&1 | tee audit/zizmor-high-before.txt
   ```

## Appendix: starting files

Use this only if the provided repository is not available.

1. Create a public repository named `vulnerable-workflows`:
   - **+ > New repository**.
   - **Repository name:** `vulnerable-workflows`.
   - **Visibility:** Public.
   - Tick **Add a README file**.
   - Select **Create repository**.
2. Before adding any workflow, go to **Settings > Actions > General**. Under **Actions permissions**, select **Disable actions** and then **Save**.
3. Open a Codespace on `main` and create the files below.
4. Commit and push them.
5. Return to **Settings > Actions > General**, select **Allow all actions and reusable workflows**, and then **Save**.
6. Continue with step 5 of "Open the repository in a Codespace" to disable **PR tests** and **PR title check**.

`package.json`:

```json
{
  "name": "vulnerable-workflows",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "test": "node --test"
  }
}
```

`test/app.test.js`:

```javascript
const test = require('node:test');
const assert = require('node:assert');

test('adds numbers', () => {
  assert.strictEqual(1 + 1, 2);
});
```

`.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: lts/*
      - run: npm test
```

`.github/workflows/pr-title.yml`:

```yaml
name: PR title check

on:
  pull_request:
    types: [opened, edited, synchronize]

jobs:
  check-title:
    runs-on: ubuntu-latest
    steps:
      - name: Check the title
        run: |
          echo "Checking title: ${{ github.event.pull_request.title }}"
          if [[ "${{ github.event.pull_request.title }}" == WIP* ]]; then
            echo "Remove WIP from the title before merging."
            exit 1
          fi
```

`.github/workflows/pr-test.yml`:

```yaml
name: PR tests

on:
  pull_request_target:
    types: [opened, synchronize, reopened]

permissions: write-all

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
        with:
          ref: ${{ github.event.pull_request.head.sha }}
      - uses: actions/setup-node@v5
        with:
          node-version: lts/*
      - run: npm test
      - uses: actions/github-script@v7
        with:
          script: |
            await github.rest.issues.createComment({
              owner: context.repo.owner,
              repo: context.repo.repo,
              issue_number: context.issue.number,
              body: 'Tests passed.'
            });
```

**Check your work**

You are done when all of these are true:

- **PR tests** and **PR title check** show as disabled in the **Actions** tab of your fork.
- `audit/actionlint-before.txt`, `audit/zizmor-before.txt` and `audit/zizmor-high-before.txt` exist in the Codespace, and the zizmor files list findings such as `template-injection` and `dangerous-triggers`.

**Clean up**

Keep the Codespace, the fork and your local commits: the next lab continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**). Stopping keeps unpushed commits. The `audit` folder is not committed yet; the next lab commits it.
