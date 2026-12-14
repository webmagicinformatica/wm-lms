# Lab: A job graph with needs and conditions

**Goal**

You start one workflow that grows across this section's labs. Here you give it three jobs: `lint` and `test` run in parallel, and `build` waits for both with `needs`. You add a step that runs only on `main` and a notify step that runs only when something fails, then read the job graph.

**Where and cost**

- **Environment:** GitHub Codespaces for editing, and the GitHub web UI (the **Actions** tab) for reading runs.
- **Time:** about 15 minutes.
- **Cost:** none within the free allowances. Personal accounts get free monthly Codespaces usage (see the current Codespaces pricing page), and standard GitHub-hosted runners are free for public repositories. A private fork uses your included free Actions minutes.
- **Warning:** a codespace that you leave running keeps using your free hours. Stop it when you take a break.

**Before you start**

- You have a fork of the course sample Node.js API in your own GitHub account, with Actions enabled. You did this when you set up your practice environment. To check, open the fork's **Actions** tab. If you see a banner that asks you to enable workflows, select **I understand my workflows, go ahead and enable them**.
- You don't need a cloud account, a secret or a personal access token.

A note on the sample app: the workflow below calls `npm run lint`, `npm run test` and `npm run build` with `--if-present`. If the app has no script with that name, npm skips the command and the step still passes. This means the lab works even if your copy of the app has fewer scripts.

## Open the sample app in a Codespace

1. In your browser, open your fork of the sample app (for example `https://github.com/<your-username>/<sample-app>`).
2. Select the green **Code** button, then open the **Codespaces** tab.
3. Select the **...** menu next to the **+** button, then **New with options**.
   - **Branch:** `main`
   - **Machine type:** `2-core` (the smallest option is enough)
   - Leave the other fields at their defaults and select **Create codespace**.
4. Wait for the editor to load. You should see the repository files in the **Explorer** on the left and a terminal at the bottom. If no terminal is open, select **Terminal > New Terminal** from the menu (the icon with three lines at the top left).
5. Optional: open the **Extensions** view, search for **GitHub Actions** (published by GitHub) and install it. It checks workflow syntax as you type.

## Write the three jobs

6. In the **Explorer**, find the `.github/workflows/` folder. If it doesn't exist, right-click in the Explorer and select **New Folder** twice to create `.github` and then `workflows` inside it.
7. Right-click the `workflows` folder, select **New File** and name it `graph-lab.yml`. Use a new file so that this lab doesn't change the workflows from your earlier labs.
8. Paste this workflow and save the file (**Ctrl+S**, or **Cmd+S** on macOS):

```yaml
name: Graph lab

on:
  push:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then npm ci; else npm install; fi
      - name: Lint
        run: npm run lint --if-present

  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then npm ci; else npm install; fi
      - name: Run tests
        run: npm run test --if-present
      - name: Notify on failure
        if: failure()
        run: echo "::error::Tests failed. A real workflow would send a message to the team here."

  build:
    needs: [lint, test]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then npm ci; else npm install; fi
      - name: Build
        run: npm run build --if-present
      - name: Main branch only
        if: github.ref == 'refs/heads/main'
        run: echo "This run is on main, so a release step would go here."
```

What to notice:

- `lint` and `test` have no `needs`, so they start at the same time. `build` has `needs: [lint, test]`. If either fails, `build` is skipped.
- `if:` needs no `${{ }}` around the expression.
- `failure()` is true only when an earlier step in the job has failed. On a green run, **Notify on failure** shows as skipped.

The `@v5` action versions work, but newer ones may exist when you take this lab. Check the README of `actions/checkout` and `actions/setup-node` for the current major versions.

## Push and read the job graph

9. Commit and push from the Codespace. Open the **Source Control** view on the left, type the message `Add graph lab workflow`, select **Commit** and then **Sync Changes**. If VS Code asks whether to stage all changes, select **Yes**. As a fallback, run these commands in the terminal:

```bash
git add .github/workflows/graph-lab.yml
git commit -m "Add graph lab workflow"
git push
```

The commit prints one line with the short commit ID and your message. The push ends with a line showing that `main` was updated on GitHub.

10. In your browser, open the fork's **Actions** tab. In the left sidebar, select **Graph lab**, then select the newest run, **Add graph lab workflow**.
11. Read the graph on the run's **Summary** page. `lint` and `test` sit side by side, which shows they run in parallel. `build` sits to the right, with lines from both, and starts only after both have finished.
12. Open the `test` job: **Notify on failure** is skipped. Open the `build` job: **Main branch only** ran and printed its message, because this push was to `main`.

| What you see | Likely cause and fix |
|---|---|
| The run page says the workflow file is invalid | An indentation or spelling error in the YAML. Read the line number in the error, then compare that part with the file above. |
| Push is refused with a message about the `workflow` scope | Your Git credentials can't change workflow files. On github.com, select **Add file > Create new file**, enter the name `.github/workflows/graph-lab.yml`, paste the full file and select **Commit changes**. |
| `build` shows as skipped | One of the jobs it needs failed. Fix that job first. |

## Optional: watch the conditions change

13. **See `failure()` and `needs` at work.** In the `test` job, change the **Run tests** command to `exit 1`. Commit and push. On the run page, `test` fails, **Notify on failure** runs and shows its error annotation, and `build` is skipped. Then change the command back to `npm run test --if-present`, and commit and push again.
14. **See the main-only step skipped.** In the Codespace terminal, run:

```bash
git checkout -b lab-branch
git commit --allow-empty -m "Test a non-main branch"
git push -u origin lab-branch
```

The new run is named **Test a non-main branch**. In the `build` job, **Main branch only** is skipped, because `github.ref` is now `refs/heads/lab-branch`. Switch back with `git checkout main`.

**Check your work**

- The **Add graph lab workflow** run shows `lint` and `test` in parallel and `build` after them, all green.
- In `build`, **Main branch only** ran. In `test`, **Notify on failure** was skipped.

**Clean up**

1. If you did the optional branch exercise, delete the branch with `git push origin --delete lab-branch`, or go to **Code > Branches** and select the delete (bin) icon next to `lab-branch`.
2. Keep the Codespace and `graph-lab.yml`: the next lab adds a database to the `test` job. If you are taking a break, stop the Codespace (Command Palette, `Codespaces: Stop Current Codespace`). It keeps your files and resumes later.
