# Lab: Fork the sample app and inventory its workflows

**Goal**

You will copy the course sample app into your own GitHub account and record how secure it is today, before you change anything. You will record which security features are on, and list every secret, permission block and action that the workflows use, with their triggers.

This record is the start of your baseline. The next lab adds OpenSSF Scorecard results and your top five risks, and later labs harden the same fork.

**Where and cost**

- **Environment:** the GitHub web UI. One optional step uses a terminal.
- **Time:** about 12 minutes.
- **Cost:** free. A fork of a public repository is public. You need no paid plan and no cloud account.

**Before you start**

- You need a free GitHub account, and you must be signed in.
- Open the sample app link from the course page. In these steps, the original repository is called `my-org/octo-app` and your fork is `<your-username>/octo-app`. Replace these with the real names you see.
- Open a second browser tab. You will switch between the workflow files and `THREATS.md`.

## Fork the repository

1. Open the sample app repository.
2. In the top right, select **Fork**.
3. On the **Create a new fork** page, set these fields:
   - **Owner:** your personal account
   - **Repository name:** `octo-app`
   - **Copy the `main` branch only:** leave this checked
4. Select **Create fork**. After a few seconds, GitHub opens `<your-username>/octo-app`.
5. Check that the repository header shows **Public** and the line "forked from my-org/octo-app".

Do not open the **Actions** tab yet. GitHub disables workflows on a new fork until you enable them. You will read the workflows first, which is good practice before you let any code run.

## Record the security features

1. In your fork, select the **Security** tab.
2. The page lists the security features and shows whether each one is set up. These include the security policy, advisories, Dependabot alerts, code scanning and secret scanning. Write down what each one says.
3. Select **Settings**. In the left sidebar, under **Security**, select **Code security**. On older pages this is called **Code security and analysis**.
4. For each item on the page, write down whether it is enabled, disabled or not available. The items include:
   - private vulnerability reporting
   - dependency graph
   - Dependabot alerts
   - Dependabot security updates
   - code scanning
   - secret scanning
   - push protection

   Labels and grouping change from time to time, so record what you see.
5. Do not change anything here. Later labs turn these features on one at a time.
6. In the left sidebar, select **Actions > General**. Scroll to **Workflow permissions** and note which option is selected:
   - **Read repository contents and packages permissions**, or
   - **Read and write permissions**

   This is the default access of `GITHUB_TOKEN` for any workflow that has no `permissions:` block.
7. In the left sidebar, select **Secrets and variables > Actions**. The list is probably empty, because repository secrets are not copied when you fork. The secret names in the workflow files still matter: they show what the original repository's pipeline can reach.

## Inventory the workflows

1. Select the **Code** tab, then open the `THREATS.md` file at the repository root. It contains the tables you will fill in. If it is missing in your copy, create it in step 9 of this part using the template below.
2. Open the `.github/workflows/` folder. Open each `.yml` or `.yaml` file in turn.
3. For each file, find every **secret**. Search the page for `secrets.` (use Ctrl+F, or Cmd+F on macOS). Record:
   - the workflow file,
   - the secret name (for example `secrets.DEPLOY_TOKEN`),
   - the job that uses it,
   - what you think it gives access to.

   Also record `secrets.GITHUB_TOKEN` and `github.token` when they appear.
4. Find every **permission block**. Search for `permissions:`. Record:
   - whether it is at the workflow level (top of the file) or the job level,
   - the scopes it grants, for example `contents: write` or `id-token: write`.

   If a workflow has no `permissions:` block anywhere, write "none: uses the default" and add the default you noted in Settings.
5. Find every **action**. Search for `uses:`. For each one, record:
   - **the action**, for example `actions/checkout` or `some-owner/some-action`.
   - **the ref after the `@`**, and whether it is a **tag** (`v4`), a **branch** (`main`) or a **full commit SHA** (40 hexadecimal characters).
   - **whether it is GitHub-owned** (`actions/...` or `github/...`) **or third-party** (any other owner). Local actions (`./...`) and reusable workflows (`owner/repo/.github/workflows/file.yml@ref`) count too, so list them as well.
6. Also note the triggers at the top of each file (`on:`), for example `push`, `pull_request` or `pull_request_target`. You will need them when you rank risks.
7. Optional: press the `.` key on the repository page to open the github.dev web editor. Use **Search** (Ctrl+Shift+F) across the `.github/workflows` folder to check that you missed nothing.
8. Optional terminal fallback: if you have a local clone or a Codespace, these commands list every match with its file and line number.

   ```bash
   grep -rn "secrets\." .github/workflows/
   grep -rn "permissions:" .github/workflows/
   grep -rn "uses:" .github/workflows/
   grep -rn -A3 "^on:" .github/workflows/
   ```

   Each command prints lines like `.github/workflows/ci.yml:12: uses: actions/checkout@v4`. If a command prints nothing, the pattern does not appear in any workflow.
9. Open `THREATS.md` and select the pencil icon (**Edit this file**). If the file does not exist, select **Add file > Create new file** on the **Code** tab instead, and name it `THREATS.md`. Fill in the tables with what you found. If you need a template, use this one:

   ```markdown
   # Threat baseline: octo-app

   ## Repository security features

   | Feature | State (on / off / not available) |
   |---|---|
   | Private vulnerability reporting | |
   | Dependency graph | |
   | Dependabot alerts | |
   | Dependabot security updates | |
   | Code scanning | |
   | Secret scanning | |
   | Push protection | |
   | Default GITHUB_TOKEN permissions | |

   ## Secrets

   | Workflow file | Secret | Job | What it can reach |
   |---|---|---|---|

   ## Permissions

   | Workflow file | Level (workflow or job) | Permissions granted |
   |---|---|---|

   ## Actions

   | Workflow file | Action | Ref | Ref type (tag, branch, SHA) | GitHub-owned or third-party |
   |---|---|---|---|---|

   ## Scorecard: three lowest checks

   | Check | Score | Reason |
   |---|---|---|

   ## Top five risks

   | Rank | Asset | Threat | OWASP CI/CD risk | Impact (1-3) | Likelihood (1-3) | Score | Control | Owner |
   |---|---|---|---|---|---|---|---|---|
   ```

10. Select **Commit changes...**. In the dialog:
    - **Commit message:** `Add workflow inventory to THREATS.md`
    - Choose **Commit directly to the `main` branch**
    - Select **Commit changes**

**Check your work**

You are done when all of these are true:

- **Features:** the **Repository security features** table in `THREATS.md` has a state for every feature, plus the default `GITHUB_TOKEN` permissions.
- **Inventory:** `THREATS.md` on `main` lists every secret, permission block and action from every file in `.github/workflows/`. To check this, count the matches for `secrets.`, `permissions:` and `uses:`, either with github.dev search or with the `grep` commands. Compare the counts with the rows in your tables.
- **Committed:** open `THREATS.md` and select **History**. Your commit `Add workflow inventory to THREATS.md` is listed.

**Clean up**

Nothing to clean up. Keep your fork and `THREATS.md`: the next lab adds the Scorecard results and your top risks to the same file. Leave workflows disabled on the fork for now; the next lab enables them.
