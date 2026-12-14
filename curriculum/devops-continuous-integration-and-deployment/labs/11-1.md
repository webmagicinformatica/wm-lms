# Lab: Allow only listed actions in your organization

**Goal**

You set an organization Actions policy that allows only GitHub-created actions and the actions you list. Then you watch a workflow that uses an unlisted action get blocked, add that action to the allow list, and re-run it green.

**Where and cost**

- **Environment:** the GitHub web UI for about 90% of the work. There are optional GitHub CLI (`gh`) fallbacks, which you can run in a Codespace or on your own machine.
- **Time:** about 15 minutes.
- **Cost:** free. You use a free organization and **public** repositories. GitHub-hosted runner minutes are free for public repositories.

**Before you start**

- You need a free GitHub account.
- You need a free organization where you are an **owner**. If you created one for the lab on reusable workflows, you can use it here. Otherwise, the first step below shows you how to create one.
- Throughout this lab, replace `my-org` with your organization's name.
- The secret in this lab is a dummy value. Never paste a real password, key or token into a lab.
- **Optional, for the CLI fallbacks:** the GitHub CLI, signed in with the `admin:org` scope. Run `gh auth refresh -s admin:org` once to add that scope.

## Step 1: Prepare the organization and two repositories

1. **Create the organization (skip this if you already have one).**
   1. Click your profile picture (top right), then **Your organizations**.
   2. Click **New organization**, then choose the **Free** plan.
   3. **Organization name:** something unique, such as `yourname-actions-lab`.
   4. **Contact email:** your own email address.
   5. **This organization belongs to:** **My personal account**.
   6. Accept the terms, click **Next**, and then click **Complete setup** without adding members.

2. **Create the first repository.**
   1. On your organization's page, click **Repositories > New repository**.
   2. **Owner:** your organization.
   3. **Repository name:** `policy-lab-a`.
   4. **Visibility:** **Public**.
   5. Select the option to add a README file.
   6. Click **Create repository**.

3. **Create the second repository.** Repeat the same steps with **Repository name:** `policy-lab-b`.

4. **Add a CI workflow to `policy-lab-a`.**
   1. Open `policy-lab-a`, then click **Add file > Create new file**.
   2. **Name your file:** `.github/workflows/ci.yml`
   3. Paste this content:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Check the README exists
        run: test -f README.md && echo "README found"

      - name: Check the shared secret is available
        env:
          LAB_SHARED_SECRET: ${{ secrets.LAB_SHARED_SECRET }}
        run: |
          if [ -n "$LAB_SHARED_SECRET" ]; then
            echo "The organization secret is available to this repository."
          else
            echo "The organization secret is not available to this repository."
          fi
```

   4. Click **Commit changes...**, choose **Commit directly to the `main` branch**, and click **Commit changes**.

5. **Check the CI run.**
   1. Open the **Actions** tab and click the **CI** run.
   2. Wait for the `test` job to turn green, then click the job to open its log.
   3. Expand **Check the README exists**. You should see `README found`.
   4. Expand **Check the shared secret is available**. It says the secret is **not** available. That is expected, because you have not created the secret yet.

## Step 2: Allow only GitHub-created and listed actions

6. Go to your organization's page and click **Settings**.
7. In the left sidebar, click **Actions > General**.
8. Under **Policies**, choose which repositories can run actions. Keep **All repositories** selected.
9. Choose the option **Allow my-org, and select non-my-org, actions and reusable workflows**. The UI shows your organization's name in place of `my-org`.
10. Under that option, set the following:
    - **Allow actions created by GitHub:** ticked. This keeps `actions/checkout` working.
    - **Allow actions by Marketplace verified creators:** **not** ticked. With this unticked, a third-party action runs only if you list it.
    - **Allow or block specified actions and reusable workflows:** leave the box empty for now.
    - If you see an option to require actions to be pinned to a full-length commit SHA, leave it **unticked** for this lab. The workflows here use version tags such as `@v5`, so they would fail with that option turned on.
11. Click **Save** under the policies section.

**CLI fallback** (it does the same as steps 6 to 11):

```bash
gh api --method PUT /orgs/my-org/actions/permissions \
  -f enabled_repositories=all \
  -f allowed_actions=selected

gh api --method PUT /orgs/my-org/actions/permissions/selected-actions \
  -F github_owned_allowed=true \
  -F verified_allowed=false
```

Both commands print nothing when they succeed. If you see a `403` or `404` message, run `gh auth refresh -s admin:org` and check the organization name.

## Step 3: Watch an unlisted action get blocked

12. In `policy-lab-a`, click **Add file > Create new file**.
13. **Name your file:** `.github/workflows/third-party-check.yml`
14. Paste this content:

```yaml
name: Third-party action check

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  buildx:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Show the Buildx version
        run: docker buildx version
```

15. Commit it directly to `main`. Nothing runs yet, because this workflow only has a manual trigger.
16. Open **Actions**, click **Third-party action check** in the left list, then click **Run workflow > Branch: main > Run workflow**.
17. Open the run. It fails before any of your steps run.
18. Read the error on the run summary page, or open the `buildx` job to see it in the set-up stage. The message says that `docker/setup-buildx-action@v3` is not allowed in this repository, and it lists what the organization allows.

This is the **blocked run** that the done-when check asks for. Keep this run in the history; do not delete it.

## Step 4: Add the action to the allow list

19. Go back to **Organization Settings > Actions > General**.
20. In **Allow or block specified actions and reusable workflows**, type:

```text
docker/setup-buildx-action@*
```

The `@*` part allows any version of this one action. To allow every action from the `docker` owner, you would type `docker/*` instead.

21. Click **Save**.
22. Return to the failed **Third-party action check** run in `policy-lab-a`. Click **Re-run jobs > Re-run all jobs**.
23. The new attempt goes green. Expand **Show the Buildx version** in the log. You should see a line that starts with `github.com/docker/buildx`, followed by a version number.

The run page now shows both attempts. You can switch between them with the attempt selector, so the original blocked attempt is still there.

**CLI fallback:**

```bash
gh api --method PUT /orgs/my-org/actions/permissions/selected-actions \
  -F github_owned_allowed=true \
  -F verified_allowed=false \
  -f 'patterns_allowed[]=docker/setup-buildx-action@*'
```

**Check your work**

- [ ] The **Third-party action check** run history contains a **blocked run** whose error says `docker/setup-buildx-action@v3` is not allowed.
- [ ] A later attempt of the same run passes after you added the action to the allow list.

**Clean up**

Nothing to clean up. Keep the organization, both repositories and the policy: the next labs in this section use them, and the audit log step looks for this policy change.
