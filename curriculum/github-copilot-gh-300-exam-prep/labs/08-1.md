# Lab: Review your Copilot settings and create a free organization

**Goal**

You review your personal Copilot settings the way an administrator would before setting up a team. Then you create a free GitHub organization, add the sample app to it and add two files with fake secrets for later content exclusion tests.

**Where and cost**

- **Where:** the GitHub web UI.
- **Time:** about 10 minutes.
- **Cost:** a GitHub organization on the Free plan costs nothing. A later lab in this section uses a Copilot Business trial, which is explained there.

**Before you start**

- A GitHub account that you can sign in to on github.com.
- Your fork of the course sample app, the small Python FastAPI to-do API.
- An email address you can use as the organization's contact email.
- Write down two values you will use throughout this section's labs:
  - your GitHub username (shown below as `YOUR-USERNAME`)
  - an organization name that is free on GitHub, for example `octo-lab-` followed by your username (shown below as `my-org`)
- Optional, for the command-line fallbacks: the GitHub CLI (`gh`), signed in with `gh auth login`. A Codespace already has it installed.

GitHub changes its settings pages often. If a menu name below does not match what you see, look for the closest match on the same page, or search the GitHub Docs for the setting name.

## Review your personal Copilot settings

1. On github.com, select your profile picture (top right), then **Settings**.
2. In the left sidebar, select **Copilot**. On some layouts this opens a sub-menu; if so, select **Features**.
3. Find **Suggestions matching public code**. Note whether it is set to **Allowed** or **Blocked**.
   - **Blocked** means Copilot hides completions that match public code.
   - **Allowed** means Copilot can show them, and code referencing gives you details about the matching code and its licence.
4. Find the list of models. Each model has its own control to enable or disable it. Note which ones are enabled. You do not need to change anything.
5. Find the setting that lets GitHub use your data for product improvements. Read its description and decide whether you want it on. Change it only if you want to.
6. Note what you see. In the next lab you come back to this page and see that some settings now say they are managed by your organization.

What you should see: a page of Copilot features and options for your personal account. If you already have Copilot through another organization, some options may show as controlled by that organization.

## Create a free organization and add the sample app

7. Select the **+** menu (top right), then **New organization**. You can also go to **Settings > Organizations > New organization**.
8. Under the plan choices, select **Create a free organization**.
9. Fill in the form:
   - **Organization name:** `my-org` (your own unique name)
   - **Contact email:** your email address
   - **This organization belongs to:** **My personal account**
10. Complete the verification puzzle if one appears, accept the terms, and select **Next**.
11. On the page that invites members, select **Skip this step** or **Complete setup**. You are the only member and the owner.
12. Now add the sample app to the organization. Use **one** of these two options.

    **Option A: fork into the organization**

    1. Open the original sample app repository (the one you first forked).
    2. Select **Fork**.
    3. **Owner:** choose `my-org`. **Repository name:** keep the default or type `octo-app`.
    4. Select **Create fork**.

    **Option B: transfer your existing fork**

    1. Open your fork, then **Settings > General**.
    2. Scroll to **Danger Zone** and select **Transfer ownership**.
    3. Choose **Select one of my organizations**, pick `my-org`, type the repository name to confirm, and select **I understand, transfer this repository**.

    Option A keeps your personal fork as it is. Choose it if you are not sure.

**CLI fallback for step 12, option A.** Replace the three values on the first lines, then run:

```bash
SOURCE_REPO="SAMPLE-OWNER/SAMPLE-REPO"   # the original sample app repository
ORG="my-org"                             # your organization name
NEW_NAME="octo-app"

gh repo fork "$SOURCE_REPO" --org "$ORG" --fork-name "$NEW_NAME" --clone=false
```

Expected output: a line saying the fork was created, with its full name `my-org/octo-app`.

## Add two files with fake secrets

13. Open the repository in the organization. Check whether `config/secrets.py` exists. If it does not, create it:
    1. Select **Add file > Create new file**.
    2. **Name your file:** `config/secrets.py` (typing the `/` creates the folder).
    3. Paste this content. The values are fake and only exist so the file has something to hide:

    ```python
    # Fake values for the content exclusion lab. These are not real secrets.
    DATABASE_URL = "postgresql://todo_user:example-password@db.example.com:5432/todo"
    API_TOKEN = "example-token-not-real"
    ```

    4. Select **Commit changes**, keep **Commit directly to the main branch**, and select **Commit changes** again.
14. Create a second file the same way, so the `*.env` pattern has something to match:
    - **Name your file:** `config/local.env`
    - Content:

    ```text
    DATABASE_URL=postgresql://todo_user:example-password@db.example.com:5432/todo
    DEBUG=true
    ```

    Never put real secrets in these files. The lab only needs fake ones.

**Check your work**

You are done when all of these are true:

- You have noted your personal public code matching setting and which models are enabled.
- The organization `my-org` exists, with you as its owner.
- The repository `my-org/octo-app` (or your chosen name) contains `config/secrets.py` and `config/local.env`.

**Clean up**

Nothing to remove. Keep the organization and its repository: the next lab gives it a Copilot plan and policies.
