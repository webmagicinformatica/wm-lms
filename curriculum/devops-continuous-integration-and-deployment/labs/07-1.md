# Lab: Write the metadata for a composite action

**Goal**

You package the "set up Node.js, install, test" steps of the course sample app into a composite action named `setup-and-test`. You write its `action.yml`: an input for the Node.js version, an output for the number of tests, and the composite steps, each with its `shell`.

**Where and cost**

- **Where:** GitHub Codespaces, writing the file in the browser editor.
- **Time:** about 10 minutes.
- **Cost:** a free GitHub account is enough. The repositories are public, so workflow runs on GitHub-hosted runners are free. The Codespaces use your free monthly allowance; stop them when you take a break.

**Before you start**

- You have your fork of the course sample app (the small Node.js API with tests) from the first CI lab. Its default branch is `main`, and Actions are enabled on it.
- `npm test` passes on `main`. Your last CI run is green.
- Open `package.json` in your fork and look at the `test` script. It tells you which test runner the app uses: the Node.js test runner (`node --test`), Jest or Mocha. The action below can read the test count from all three.
- Know your GitHub username. Wherever you see `<you>`, type your username instead, for example `octo-dev`.
- About the action versions: the examples use `actions/checkout@v4` and `actions/setup-node@v4`. If an action's Marketplace page shows a newer major version, you can use that version instead. The inputs used here are the same.

## Step 1: Open the sample app in a Codespace

1. On GitHub, open your fork of the sample app.
2. Select the green **Code** button, then the **Codespaces** tab.
3. Select **Create codespace on main**. If you still have a Codespace for this repository from an earlier lab, you can select it from the list instead.
4. Wait for the browser editor to load. The terminal at the bottom opens in `/workspaces/<repository name>`.
5. In the terminal, confirm that you are on `main` and up to date:

   ```bash
   git switch main
   git pull
   ```

   Expected: `Already on 'main'` and `Already up to date.` You may also see a short list of pulled changes.

## Step 2: Write the composite action

A composite action is a list of steps in an `action.yml` file. Every `run:` step in a composite action must say which `shell` to use.

1. In the Explorer on the left, right-click an empty area and select **New File...**.
2. Type the full path `.github/actions/setup-and-test/action.yml` and press Enter. The editor creates the folders for you.
3. Paste this content and save it with Ctrl+S (Cmd+S on macOS):

   ```yaml
   name: 'Setup and test'
   description: 'Set up Node.js, install dependencies, run npm test and report how many tests ran.'
   branding:
     icon: 'check-circle'
     color: 'green'

   inputs:
     node-version:
       description: 'Node.js version to install, for example 20, 22 or 24'
       required: false
       default: '22'

   outputs:
     test-count:
       description: 'Number of tests reported by the test runner, or "unknown"'
       value: ${{ steps.count.outputs.count }}

   runs:
     using: 'composite'
     steps:
       - name: Set up Node.js
         uses: actions/setup-node@v4
         with:
           node-version: ${{ inputs.node-version }}

       - name: Install dependencies
         shell: bash
         run: |
           if [ -f package-lock.json ]; then
             npm ci
           else
             npm install
           fi

       - name: Run tests
         shell: bash
         run: npm test 2>&1 | tee "$RUNNER_TEMP/test-output.txt"

       - name: Count tests
         id: count
         shell: bash
         run: |
           out="$RUNNER_TEMP/test-output.txt"
           # Node.js test runner: "# tests 5" (TAP) or "ℹ tests 5" (spec)
           count=$(grep -Eo '(# tests|ℹ tests) [0-9]+' "$out" | grep -Eo '[0-9]+' | tail -n 1 || true)
           # Jest: "Tests: 5 passed, 5 total"
           if [ -z "$count" ]; then
             count=$(grep -E 'Tests:' "$out" | grep -Eo '[0-9]+ total' | grep -Eo '[0-9]+' | tail -n 1 || true)
           fi
           # Mocha: "5 passing"
           if [ -z "$count" ]; then
             count=$(grep -Eo '[0-9]+ passing' "$out" | grep -Eo '[0-9]+' | tail -n 1 || true)
           fi
           echo "count=${count:-unknown}" >> "$GITHUB_OUTPUT"
   ```

Take a minute to match each part of the file to what you learned about `action.yml`:

| Part | What it does |
|---|---|
| `name`, `description` | Required metadata. Marketplace also shows them. |
| `branding` | The icon and colour used on a Marketplace listing. |
| `inputs.node-version` | Read inside the action as `${{ inputs.node-version }}`. |
| `outputs.test-count` | Maps a step output (`steps.count.outputs.count`) to an action output. |
| `runs.using: 'composite'` | Marks this as a composite action. |
| `shell: bash` | Required on every `run:` step in a composite action. |

The **Run tests** step copies the test output to a temporary file. `RUNNER_TEMP` is a temporary folder on the runner. The **Count tests** step reads the number from that file and writes `count=<number>` to `GITHUB_OUTPUT`, the file that stores step outputs.

**Check your work**

- The file `.github/actions/setup-and-test/action.yml` is saved in your Codespace.
- It has `name`, `description`, `branding`, one input (`node-version`), one output (`test-count`) and `runs.using: 'composite'`.
- Every `run:` step in it has `shell: bash`.

**Clean up**

Keep the Codespace (stop it if you take a break, but do not delete it) and the new `action.yml`, which is not committed yet: the next lab commits it and calls it from a workflow.
