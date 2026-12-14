# Lab: Restrict which actions the organization can run

**Goal**

You set the organization Actions policy to allow only your own workflows, GitHub-created actions and one listed third-party action. Then you watch a workflow that uses an unlisted action fail, read the policy error, and add the action to the list.

**Where and cost**

- **Environment:** GitHub web UI, with an optional `gh` CLI fallback.
- **Time:** about 12 minutes.
- **Cost:** nothing on public repositories in your free organization.

**Before you start**

Continue in `my-org` from **Lab: Share an organization secret with two repositories**. You need `app-one` and `app-two` with their green CI workflows.

## Part 1: Restrict which actions can run

An **Actions policy** decides which actions and reusable workflows any repository in the organization may use. Here you allow three things:

- your organization's own actions and reusable workflows,
- actions created by GitHub,
- one listed third-party action.

1. Open the organization settings. Go to your organization's page and select **Settings**, or open `https://github.com/organizations/my-org/settings/actions` with your organization name.
2. In the left sidebar, select **Actions > General**.
3. Under **Policies**, select **Allow my-org, and select non-my-org, actions and reusable workflows**. The label shows your own organization name.
4. Set the options that appear:
   - **Allow actions created by GitHub**: checked
   - **Allow actions by Marketplace verified creators**: unchecked
   - **Allow or block specified actions and reusable workflows**: `docker/login-action@*`
   - If you see **Require actions to be pinned to a full-length commit SHA**, leave it unchecked for this lab.
5. Select **Save** in that section.
6. Confirm that your own organization's reusable workflow is still allowed:
   - In `app-one`, select **Actions > CI**, open the latest run and select **Re-run all jobs**.
   - The run is still green. `actions/checkout` and `actions/setup-node` are created by GitHub, and `ci-workflows` belongs to your organization.

In the pattern box, separate several patterns with commas. A pattern that starts with `!` blocks a match instead of allowing it.

**CLI fallback (optional).** Your `gh` login needs the `admin:org` scope. Run `gh auth refresh -s admin:org` first if needed. Both commands print nothing when they succeed.

```bash
gh api --method PUT /orgs/my-org/actions/permissions \
  -f enabled_repositories=all -f allowed_actions=selected

gh api --method PUT /orgs/my-org/actions/permissions/selected-actions \
  -F github_owned_allowed=true -F verified_allowed=false \
  -f 'patterns_allowed[]=docker/login-action@*'
```

## Part 2: Watch an unlisted action fail, then allow it

1. In `app-two`, add `.github/workflows/buildx-check.yml`:

```yaml
name: Buildx check

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  buildx:
    runs-on: ubuntu-latest
    steps:
      - uses: docker/setup-buildx-action@v3
      - run: docker buildx version
```

2. Select **Actions**. In the left list, select **Buildx check**, then select **Run workflow > Run workflow**. The **Run workflow** button appears because the file has a `workflow_dispatch` trigger and is on the default branch.
3. Open the run. It fails almost at once, before any of your steps run.
   - Open the **buildx** job. The error at the top of the log names `docker/setup-buildx-action@v3` and says the action is not allowed in your organization. The same message appears as an annotation on the run summary.
   - Note that `docker/login-action@*` is on the list but `docker/setup-buildx-action` is not. A pattern matches one action, not every action from the same owner.
4. Go back to **organization Settings > Actions > General**. In **Allow or block specified actions and reusable workflows**, change the value to:

```text
docker/login-action@*, docker/setup-buildx-action@*
```

5. Select **Save**.
6. In `app-two`, start **Buildx check** again with **Run workflow**. This time the run is green, and the last step prints the Buildx version.

**Check your work**

- In `app-two`, the first **Buildx check** run failed with an error that `docker/setup-buildx-action@v3` is not allowed.
- The later run passed after you added the action to the list, and printed the Buildx version.
- CI in `app-one` is still green under the new policy.

**Clean up**

Keep the policy as it is for now: the next lab finds this change in the audit log. You set it back at the end of that lab.
