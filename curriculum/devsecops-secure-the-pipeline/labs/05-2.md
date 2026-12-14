# Lab: Switch CodeQL to advanced setup with security-extended

**Goal**

You move CodeQL from default setup to a workflow file you control, and run the broader `security-extended` query suite. You then compare the alert count with what default setup found.

**Where and cost**

- Environment: the GitHub web UI.
- Time: about 8 minutes, plus a few minutes of waiting for analyses to finish.
- Cost: free. Code scanning is free on public repositories, and GitHub-hosted runner minutes are free for public repositories.

**Before you start**

Continue in your fork `<you>/<repo>` from **Lab: Turn on CodeQL and trace a SQL injection alert**. Note how many CodeQL alerts you see now.

## Switch to advanced setup with the `security-extended` suite

The `security-extended` suite adds more security queries to the default set. Some of them have lower precision, which means you'll find more issues but also see more false positives.

1. Go to **Settings > Code security**.
2. On the **CodeQL analysis** row, select the **…** (more options) menu, then **Switch to advanced**.
3. In the pop-up, confirm by selecting **Disable CodeQL**. This turns off default setup so that a workflow file can take over.
4. GitHub opens the editor with a template at `.github/workflows/codeql.yml`. The template already lists the languages that default setup detected.
5. Find the step named **Initialize CodeQL**, which uses `github/codeql-action/init`. Under its `with:` block, add this line at the same indentation as `languages:`:

   ```yaml
             queries: security-extended
   ```

   If the template has a commented line such as `# queries: security-extended,security-and-quality`, replace that comment with the line above.
6. Select **Commit changes...**, choose **Commit directly to the `main` branch**, then select **Commit changes**.
7. Open **Actions**. You'll see a **CodeQL** workflow run start, triggered by your push.
8. When the run finishes, go back to **Security > Code scanning**. The SQL injection alert is still there. The extended suite may have added more alerts. Note how many alerts you see now compared with the previous lab.

**Fallback: the complete `codeql.yml`**

If the template looks different, or you prefer to paste the whole file, use this one. It runs on pushes and pull requests to `main` and once a week.

```yaml
name: CodeQL

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  schedule:
    - cron: "27 3 * * 1"

permissions: {}

jobs:
  analyze:
    name: Analyze (${{ matrix.language }})
    runs-on: ubuntu-latest
    permissions:
      actions: read
      contents: read
      packages: read
      security-events: write
    strategy:
      fail-fast: false
      matrix:
        include:
          - language: javascript-typescript
            build-mode: none
          - language: actions
            build-mode: none
    steps:
      - name: Check out code
        uses: actions/checkout@v5
        with:
          persist-credentials: false

      - name: Initialize CodeQL
        uses: github/codeql-action/init@v4
        with:
          languages: ${{ matrix.language }}
          build-mode: ${{ matrix.build-mode }}
          queries: security-extended

      - name: Perform CodeQL analysis
        uses: github/codeql-action/analyze@v4
        with:
          category: "/language:${{ matrix.language }}"
```

This file uses version tags so that you can read it easily. Pin each action to a full commit SHA with a version comment, as you did when you hardened the workflows.

**Check your work**

You are done when both of these are true:

- `.github/workflows/codeql.yml` on `main` contains `queries: security-extended`.
- The **CodeQL** workflow run triggered by your commit is green, and the SQL injection alert is still open.

**Clean up**

Nothing to clean up. Keep everything you added: the next lab builds on it.
