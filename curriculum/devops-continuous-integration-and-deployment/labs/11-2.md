# Lab: Require CI before merge with a ruleset

**Goal**

You add a branch ruleset to `policy-lab-a` so that a pull request cannot merge into `main` until the CI check passes, then open a pull request and see the check marked **Required**.

**Where and cost**

- **Environment:** the GitHub web UI, with an optional `gh api` fallback.
- **Time:** about 10 minutes.
- **Cost:** free. You use a free organization and **public** repositories. GitHub-hosted runner minutes are free for public repositories.

**Before you start**

Continue in your organization from **Lab: Allow only listed actions in your organization**. `policy-lab-a` must have a recent green **CI** run, so that its `test` check can be selected. Replace `my-org` with your organization's name.

## Step 1: Require CI before merge with a ruleset

1. In `policy-lab-a`, click **Settings**. In the sidebar, click **Rules > Rulesets**.
2. Click **New ruleset > New branch ruleset**.
3. Fill in the top of the form:
    - **Ruleset Name:** `Require CI on main`
    - **Enforcement status:** **Active**
    - **Bypass list:** leave it empty.
4. Under **Targets**, click **Add target > Include default branch**.
5. Under **Rules**, set the following:
    - Keep **Restrict deletions** and **Block force pushes** ticked.
    - Tick **Require a pull request before merging**. Set **Required approvals** to `0`, because you are working alone.
    - Tick **Require status checks to pass**. Click **Add checks**, type `test`, and select the `test` check. It is listed because the CI job ran recently.
6. Click **Create**.

> Organization rulesets can also include a rule that requires a workflow to pass in many repositories at once. Which plans include organization rulesets changes over time, so check the current documentation. For a free organization, a repository ruleset like this one is the reliable choice.

7. **Open a pull request.**
    1. In `policy-lab-a`, open `README.md` and click the pencil icon (**Edit**).
    2. Add the line `Governed by an organization policy.`
    3. Click **Commit changes...** and choose **Create a new branch for this commit and start a pull request**. **Branch name:** `update-readme`.
    4. Click **Propose changes**, then **Create pull request**.
8. **Look at the checks area of the pull request.** While CI runs, the **CI / test** check is labelled **Required**, and merging is blocked. When it goes green, the merge button becomes available.

This is the **required check** that the done-when check asks for. You can merge the pull request or leave it open.

**CLI fallback** (it creates the same ruleset as steps 1 to 6):

```bash
gh api --method POST /repos/my-org/policy-lab-a/rulesets --input - <<'EOF'
{
  "name": "Require CI on main",
  "target": "branch",
  "enforcement": "active",
  "conditions": {
    "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] }
  },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": false,
        "required_status_checks": [ { "context": "test" } ]
      }
    }
  ]
}
EOF
```

The command prints the new ruleset as JSON. It includes an `id` and `"enforcement": "active"`.

**Check your work**

- [ ] The pull request from `update-readme` in `policy-lab-a` shows the **CI / test** check marked **Required**, and merging was blocked until it went green.

**Clean up**

Nothing to clean up. Keep the ruleset and the pull request: the next lab works in the same organization.
