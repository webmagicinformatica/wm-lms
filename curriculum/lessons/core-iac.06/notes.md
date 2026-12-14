# IaC in a pipeline: plan, review, apply and policy

Imagine a teammate runs `terraform apply` from a laptop late in the day. Because one resource was renamed, the command deletes and recreates a database. Nobody else saw the plan, and the only record is in that person's terminal. When you put every infrastructure change through a pipeline, this kind of accident is much harder to cause.

## What it is and why it matters

Infrastructure as code (IaC) means you describe cloud resources, such as networks, servers and permissions, in text files. A tool such as Terraform or OpenTofu reads the files and compares them with what really exists. It then works out the difference. That difference is the **plan**: a list of the resources it will create, change or destroy.

A plan can delete production data or open a network to the internet. It deserves the same care as application code: a pull request, a reviewer, automated checks and a controlled release. A pipeline makes this happen on every change, not only when someone remembers.

## How it works

A common flow has five steps:

1. **Pull request.** A change to the infrastructure files opens a pull request.
2. **Plan.** The pipeline runs `fmt -check`, `init`, `validate` and `plan`, using credentials that can only read.
3. **Policy checks.** Scanners read the files, and policy-as-code rules read the plan. A failed check blocks the merge.
4. **Review.** The plan summary is shown in the pull request. The reviewer sees what will change in the cloud, not only which lines of code changed.
5. **Apply.** After the merge, an apply job with write access waits for a human approval. Then it applies the plan.

| Stage | What runs | Access it needs |
|---|---|---|
| Pull request | format, validate, plan, policy checks | read |
| Merge to main | plan again and save the plan file | read |
| Apply | apply the saved plan after approval | write |

The plan made at merge time can differ from the one in the pull request. For example, another change may have merged first, or someone may have changed a resource by hand. The approval step is where a person reads the final plan before it runs.

## Key options and limits

- **Saved plans.** `terraform plan -out=tfplan` saves the plan to a file. `terraform apply tfplan` applies exactly that plan, without asking for confirmation. If the state changed after the plan was made, Terraform refuses to apply it and reports that the saved plan is stale. Run a new plan instead.
- **Plan as JSON.** `terraform show -json tfplan` prints the saved plan as JSON. Policy tools read this output to test the real, computed values.
- **One apply at a time.** Keep state in a remote backend that supports locking. Make the pipeline queue infrastructure runs instead of running them in parallel.
- **Separate credentials.** The plan job only reads. Only the apply job can write. Prefer short-lived credentials from OIDC federation over stored keys.
- **Sensitive data.** Terraform hides values marked as sensitive in its output. However, the saved plan file and the state can hold secrets in plain text. Keep plan artifacts private and short-lived.
- **Drift detection.** `terraform plan -detailed-exitcode` exits with 0 when there are no changes, 1 on an error and 2 when there are changes. If a scheduled plan on an unchanged branch returns 2, someone changed the infrastructure outside the code. This is called drift.
- **Review rules.** Use branch protection or a ruleset to require an approving review. Add a CODEOWNERS entry for the infrastructure folder so the right team is asked to review.

Two kinds of policy check work well together:

| Scan the files | Check the plan |
|---|---|
| Fast, no cloud access | Needs `init`, a plan and state |
| Sees the code as written | Sees the real values after variables and modules |
| Good for common misconfigurations | Good for your own organization's rules |

You'll see tools for both when we look at misconfiguration scanning and policy as code.

## Worked example

This GitHub Actions workflow runs a plan on pull requests and on pushes to `main`. It applies only on `main`, after approval through a `production` environment with required reviewers. It assumes the code in `infra/` configures a remote backend with locking. Add your cloud login step (ideally OIDC, with `id-token: write` in that job's permissions) before `terraform init` in both jobs.

```yaml
name: infra
on:
  pull_request:
    paths: ["infra/**"]
  push:
    branches: [main]
    paths: ["infra/**"]

permissions:
  contents: read

concurrency:
  group: infra-production
  cancel-in-progress: false

jobs:
  plan:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: infra
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_wrapper: false
      - run: terraform fmt -check
      - run: terraform init -input=false
      - run: terraform validate
      - run: terraform plan -input=false -out=tfplan
      - run: terraform show -json tfplan > plan.json
      # Add your scanning and policy steps here. They read the files and plan.json.
      - uses: actions/upload-artifact@v4
        with:
          name: tfplan
          path: infra/tfplan
          retention-days: 1

  apply:
    if: github.event_name == 'push'
    needs: plan
    runs-on: ubuntu-latest
    environment: production
    defaults:
      run:
        working-directory: infra
    steps:
      - uses: actions/checkout@v4
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_wrapper: false
      - run: terraform init -input=false
      - uses: actions/download-artifact@v4
        with:
          name: tfplan
          path: infra
      - run: terraform apply -input=false tfplan
```

What each part does:

- `concurrency` queues infrastructure runs, so two applies never overlap.
- `terraform_wrapper: false` keeps the output of `terraform show -json` clean, so `plan.json` is valid JSON.
- The plan artifact is kept for one day, because it can contain secrets.
- The apply job waits for the environment's reviewers. Then it runs `init` again and applies only the downloaded plan. Set `terraform_version` to the same value in both jobs so they match.

The same commands work with OpenTofu if you replace `terraform` with `tofu`.

## Try it

You need a recent Terraform release on your machine or in a cloud development environment. No cloud account is used.

1. Create a folder and a file: `mkdir iac-pipeline-demo && cd iac-pipeline-demo`.
2. Create `main.tf` with this content:

```hcl
resource "terraform_data" "example" {
  input = "version-1"
}
```

3. Run `terraform init`. It reports that Terraform has been successfully initialized.
4. Run `terraform plan -out=tfplan`. The output ends with `Plan: 1 to add, 0 to change, 0 to destroy` and says the plan was saved.
5. Run `terraform show -json tfplan` and find `resource_changes` in the output. The action listed for your resource is `create`.
6. Run `terraform apply tfplan`. It applies without asking a question, because the plan was already saved.
7. Change `version-1` to `version-2` in `main.tf`. Run `terraform plan -out=tfplan2`.
8. Now change the state another way: run `terraform apply -auto-approve`.
9. Run `terraform apply tfplan2`. Terraform refuses with an error saying the saved plan is stale.
10. Run `terraform plan -detailed-exitcode`, then `echo $?`. It prints `0`, because nothing differs.
11. Clean up: run `terraform destroy -auto-approve`, then `cd .. && rm -rf iac-pipeline-demo`.

## Common mistakes

- Applying from a laptop "just this once", which leaves no review and no record.
- Running `terraform apply -auto-approve` in the pipeline with no saved plan and no approval step.
- Giving the plan job the same write credentials as the apply job.
- Uploading plan files or state as long-lived artifacts, or pasting full plans where many people can read them.
- Letting two pipelines run against the same state without locking or queuing.

## Key terms

- **Plan**: the list of resources the tool will create, change or destroy.
- **Saved plan**: a plan written to a file with `-out`, applied later exactly as reviewed.
- **State**: the tool's record of the resources it manages.
- **State locking**: a backend feature that lets only one operation change the state at a time.
- **Drift**: a difference between the code and the live infrastructure, caused by changes made outside the code.
- **Policy as code**: rules written as code and tested automatically against files or plans.
