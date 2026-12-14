# Lab: Switch CodeQL to advanced setup

**Goal**

You move CodeQL from default setup to advanced setup, read the workflow file GitHub generates, and trim its language matrix to the two languages in the sample app. The first run on `main` gives code scanning the baseline that later pull requests are compared against.

**Where and cost**

- **Environment:** the GitHub web UI in your browser.
- **Time:** about 12 minutes. Part of this is waiting for the scan to finish.
- **Cost:** nothing, as long as the repository stays **public**. Code scanning and GitHub-hosted Actions runners are free for public repositories.
- **Warning:** if you make the repository private, code scanning needs a GitHub Code Security licence and Actions minutes start to count. Keep the repository public for the labs in this section.

**Before you start**

- Sign in to your GitHub account.
- You need your public fork of the course sample repository from **Lab: Fork the sample repository and turn on GHAS features**. That fork contains a deliberately vulnerable Node.js API and a small Python service, and it has CodeQL default setup turned on. The labs in this section call it `<your-username>/<repo>`. Replace that with your fork's real owner and name.
- Open the fork's **Actions** tab. If a banner says that workflows aren't being run on this forked repository, click the button to enable them.

## Switch CodeQL to advanced setup

1. In your fork, click **Settings**. In the sidebar, under **Security**, click **Advanced Security**. Some accounts still label this page **Code security**.
2. Scroll to the **Code scanning** section. Find the **CodeQL analysis** row, which shows default setup as enabled.
3. Click the **...** (more options) button on that row and choose **Switch to advanced**.
4. A dialog explains that default setup will be turned off. Advanced setup can't take over while default setup is still on. Click **Disable CodeQL**.
5. GitHub opens the file editor with a new workflow at `.github/workflows/codeql.yml`, named `CodeQL Advanced`. If GitHub returns you to the settings page instead, click **Set up** next to **CodeQL analysis** and choose **Advanced**.
6. Read the generated file before you change anything. Look for these parts:
   - `on:` with `push`, `pull_request` and `schedule` triggers. Keep the `cron` value GitHub generated for you.
   - `permissions:` with `security-events: write`. Without it, the workflow can't upload results.
   - `strategy: matrix: include:` with one entry per detected language.
   - The steps `github/codeql-action/init` and `github/codeql-action/analyze`, with a `category` input.

## Limit the matrix to two languages

7. In the editor, find the `matrix:` block under `strategy:`.
8. Keep only the `javascript-typescript` and `python` entries, both with `build-mode: none`. Delete any other entries, for example `actions`. Both languages are interpreted, so they don't need a build. The block should look like this, with the indentation the template already uses:

   ```yaml
         matrix:
           include:
           - language: javascript-typescript
             build-mode: none
           - language: python
             build-mode: none
   ```

9. You can leave the template's comments and the optional `manual` build step as they are. With `build-mode: none` that step is skipped.
10. Click **Commit changes...**. Enter:
    - **Commit message:** `Switch CodeQL to advanced setup`
    - Select **Commit directly to the `main` branch**.

    Then click **Commit changes**.
11. Open the **Actions** tab. A **CodeQL Advanced** run starts with two jobs: **Analyze (javascript-typescript)** and **Analyze (python)**.
12. Wait until both jobs show a green tick. This run on `main` gives code scanning the baseline it needs to compare pull requests against.

**Fallback: the complete workflow file.** Use this if the editor didn't open or you prefer to paste a known-good file. Use the newest major versions of the actions that GitHub's own template shows. The versions below run on the `node24` runtime.

```yaml
name: "CodeQL Advanced"

on:
  push:
    branches: [ "main" ]
  pull_request:
    branches: [ "main" ]
  schedule:
    - cron: '30 3 * * 1'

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

If you commit this file yourself, turn off default setup first (steps 1 to 4).

**Check your work**

You are done when all of these are true:

- **Settings > Advanced Security** shows CodeQL using advanced setup.
- `.github/workflows/codeql.yml` is on `main`, with only `javascript-typescript` and `python` in the matrix.
- The **Actions** tab shows a **CodeQL Advanced** run on `main` with both **Analyze** jobs green.

**Clean up**

Nothing to remove. Keep the repository and `.github/workflows/codeql.yml`: the next lab opens a pull request that this workflow scans.
