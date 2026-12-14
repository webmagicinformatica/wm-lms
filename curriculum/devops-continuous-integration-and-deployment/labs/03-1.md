# Lab: A job graph with lint, test and build

**Goal**

You turn the sample app's CI into a small pipeline with a real shape. A `lint` job and a `test` job run side by side, and a `build` job waits for both with `needs`. Then you push and read the graph on the run page.

**Where and cost**

- **Where:** GitHub Codespaces (about 60%: the editor, Source Control view and the Actions tab) and YAML (about 40%).
- **Time:** about 12 minutes.
- **Cost:** none if you stay inside the free plans. Your fork of the sample app is public, so GitHub-hosted runner minutes are free. Codespaces gives personal accounts a free monthly allowance; this lab uses a small part of it, as long as you stop the Codespace when the section is done.

**Before you start**

- You need a free GitHub account.
- You need your fork of the course sample app (the small Node.js API with tests), with workflows enabled in the Actions tab. You set this up in the section 1 labs.
- Use a desktop browser. The Codespace opens VS Code in a browser tab.

---

## Step 1: Open the sample app in a Codespace

1. On GitHub, open your fork of the sample app, for example `https://github.com/<your-username>/<sample-app>`.
2. Click the green **Code** button, then the **Codespaces** tab.
3. Click **Create codespace on main**. Keep the default machine type.
4. Wait for the editor to load in a new tab. You should see the repository files in the **Explorer** on the left.
5. Open a terminal from the menu (the three-line icon, top left) with **Terminal > New Terminal**. Run:

   ```bash
   git status
   ```

   You should see `On branch main` and `nothing to commit, working tree clean`.
6. Open `package.json` and read the `"scripts"` section. Note whether there are `test`, `lint` and `build` scripts. The workflow below runs `npm test`. It runs `lint` and `build` only if they exist (`--if-present`), so it works either way.
7. Optional: open the **Extensions** view, search for `GitHub Actions` (publisher: GitHub) and click **Install**. This extension gives you schema completion and validation while you type the workflow. If it asks you to sign in to GitHub, allow it.

## Step 2: Write the three jobs

8. In the **Explorer**, right-click the `.github/workflows` folder and choose **New File...**. Name it `integration.yml`.
9. Paste this first version of the workflow:

   ```yaml
   name: Integration tests

   on:
     push:
       branches: [main]
     pull_request:
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read

   jobs:
     lint:
       runs-on: ubuntu-latest
       steps:
         - name: Check out the code
           uses: actions/checkout@v5
         - name: Set up Node.js
           uses: actions/setup-node@v5
           with:
             node-version: 22
         - name: Install dependencies
           run: npm ci
         - name: Lint
           run: npm run lint --if-present

     test:
       runs-on: ubuntu-latest
       steps:
         - name: Check out the code
           uses: actions/checkout@v5
         - name: Set up Node.js
           uses: actions/setup-node@v5
           with:
             node-version: 22
         - name: Install dependencies
           run: npm ci
         - name: Run tests
           run: npm test

     build:
       needs: [lint, test]
       runs-on: ubuntu-latest
       steps:
         - name: Check out the code
           uses: actions/checkout@v5
         - name: Set up Node.js
           uses: actions/setup-node@v5
           with:
             node-version: 22
         - name: Install dependencies
           run: npm ci
         - name: Build
           run: npm run build --if-present
   ```

10. Notice the difference between the jobs:
    - `lint` and `test` have no `needs`, so they start at the same time.
    - `build` lists both in `needs`, so it starts only after both succeed. If either fails, `build` is skipped.
    - Newer major versions of `actions/checkout` and `actions/setup-node` may exist when you do this lab. `@v5` works; check each action's README for the current major version.

    Save the file with **Ctrl+S** (**Cmd+S** on macOS).

## Step 3: Push and read the graph

11. Click the **Source Control** icon in the left Activity Bar.
12. In the **Message** box, type `Add lint, test and build jobs`.
13. Click **Commit**. If it asks whether to stage all changes, choose **Yes**.
14. Click **Sync Changes**. If a dialog asks to push and pull, confirm with **OK**.

    Terminal fallback:

    ```bash
    git add .github/workflows/integration.yml
    git commit -m "Add lint, test and build jobs"
    git push
    ```

    You should see a line ending in `main -> main`. If the push is refused with a message about the `workflow` scope or permission, copy the file contents, create the same file in the GitHub web editor (**Add file > Create new file**, name `.github/workflows/integration.yml`), and commit it to `main` there. Then run `git pull` in the Codespace.
15. In your browser, open the repository's **Actions** tab. In the left sidebar, click **Integration tests**. The workflow from your earlier labs also runs on this push; you can ignore it here.
16. Open the newest run. On the **Summary** page, read the graph:
    - `lint` and `test` sit side by side. They started together.
    - Lines join both of them to `build`, which started only after both finished.

**Check your work**

- [ ] The graph of an **Integration tests** run shows `lint` and `test` side by side, and `build` connected after both.
- [ ] All three jobs are green.

**Clean up**

Keep the Codespace and `integration.yml`: the next lab adds conditions to this workflow. If you take a break first, stop the Codespace (see the last lab of this section for how) and start it again from **Code > Codespaces** when you come back.
