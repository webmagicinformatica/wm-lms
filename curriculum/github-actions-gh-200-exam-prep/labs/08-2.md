# Lab: Share an organization secret with two repositories

**Goal**

You create an organization secret that only `app-one` and `app-two` can read, then read it from a workflow in `app-one` and see it masked in the log.

**Where and cost**

- **Environment:** GitHub web UI, with an optional `gh` CLI fallback.
- **Time:** about 8 minutes.
- **Cost:** nothing on public repositories in your free organization.
- **Safety:** the repositories are public. The secret in this lab is a made-up value; never use a real token.

**Before you start**

Continue in `my-org` from **Lab: A central reusable workflow called from two repositories**. Add files in the web UI the same way, committing directly to `main`.

## Part 1: Share an organization secret with two repositories

An **organization secret** is stored once at organization level. You then choose which repositories can read it.

1. Go to **organization Settings > Secrets and variables > Actions**.
2. On the **Secrets** tab, select **New organization secret**.
3. Fill in the form:
   - Name: `LAB_SHARED_TOKEN`
   - Secret: `not-a-real-token-123`
   - Repository access: **Selected repositories**
4. Select the gear icon next to **Selected repositories**. Check `app-one` and `app-two`, then select **Update selection**.
5. Select **Add secret**. The secret list shows `LAB_SHARED_TOKEN` with access for 2 repositories.
6. In `app-one`, add `.github/workflows/secret-check.yml`:

```yaml
name: Secret check

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  read-secret:
    runs-on: ubuntu-latest
    steps:
      - name: Read the organization secret
        env:
          LAB_SHARED_TOKEN: ${{ secrets.LAB_SHARED_TOKEN }}
        run: |
          if [ -n "$LAB_SHARED_TOKEN" ]; then
            echo "Secret is available. Length: ${#LAB_SHARED_TOKEN} characters."
            echo "Masked value: $LAB_SHARED_TOKEN"
          else
            echo "Secret is NOT available in this repository."
          fi
```

7. Select **Actions > Secret check > Run workflow > Run workflow** and open the run's log. You see two lines:
   - `Secret is available. Length: 20 characters.`
   - `Masked value: ***`. GitHub replaces secret values with `***` in logs.
8. Optional: add the same file to `ci-workflows` and run it there. It prints `Secret is NOT available in this repository.` because `ci-workflows` is not in the selected list.

**CLI fallback (optional).** This command creates the same secret. It prints a confirmation that the secret was set for the organization.

```bash
gh secret set LAB_SHARED_TOKEN --org my-org \
  --visibility selected --repos app-one,app-two \
  --body "not-a-real-token-123"
```

**Check your work**

- The organization secret list shows `LAB_SHARED_TOKEN` with access for 2 repositories.
- The **Secret check** run in `app-one` prints `Secret is available. Length: 20 characters.` and `Masked value: ***`.

**Clean up**

Keep `LAB_SHARED_TOKEN` for now: the last lab of this section finds its creation in the audit log and then deletes it.
