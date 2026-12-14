# Testing Terraform plans and manifests with Conftest in CI

A pull request adds a storage bucket with no `owner` tag and no `cost-center` tag. It passes review because nobody was looking for tags. Weeks later the bucket shows up on the bill, and no one knows whose it is. You may already have a Rego rule for this. It only helps if it runs on every pull request without anyone remembering to run it. Conftest is the tool that does that.

## What Conftest does

Conftest is a command line tool built on the Open Policy Agent (OPA). It runs your Rego policies against configuration files and reports what fails.

- **Parsers.** It picks a parser from the file extension: YAML for Kubernetes manifests, JSON for a Terraform plan, and HCL2 for Terraform `.tf` files. You can force one with `--parser`. Run `conftest parse <file>` to see the exact input your rules will read.
- **Policies.** By default it loads `.rego` files from a folder named `policy` and evaluates the package `main`. Change these with `--policy` and `--namespace` (or `--all-namespaces`).
- **Rules.** `deny` and `violation` rules fail the check. `warn` rules only report, unless you add `--fail-on-warn`.
- **Exit code.** Any failure gives a non-zero exit code. That is what turns a pipeline job red.

## Source files or the plan

You can test Terraform in two forms.

| | `.tf` files (HCL2 parser) | Plan JSON |
|---|---|---|
| Cloud access | Not needed | Needed: `terraform plan` reads state and calls the provider |
| What it sees | What the author wrote | Final values, with variables filled in and modules expanded |
| Input shape | Follows your blocks | `resource_changes`, each with `change.after` |
| Good for | Fast checks on any pull request | Checking what will really change |

The shapes are different, so a rule written for one input does not match the other. It does not raise an error either: it finds nothing and passes. Write each policy for one input, and confirm the shape with `conftest parse`.

## A worked example: required tags on the plan

Create the plan JSON with Terraform:

```bash
terraform plan -out=tfplan
terraform show -json tfplan > tfplan.json
```

Save this policy as `policy/terraform/tags.rego`:

```rego
package terraform

import rego.v1

required_tags := {"owner", "cost-center"}

deny contains msg if {
    some r in input.resource_changes
    r.mode == "managed"
    not "delete" in r.change.actions
    some tag in required_tags
    not r.change.after.tags[tag]
    msg := sprintf("%s is missing the %s tag", [r.address, tag])
}
```

How it works:

- `package terraform` is the namespace you select with `--namespace terraform`.
- `some r in input.resource_changes` walks every planned change.
- `r.mode == "managed"` skips data sources, and the `delete` check skips resources being removed.
- For each required tag missing from the values after apply, the rule returns a message with the resource address, so the author knows what to fix.

This simple version checks every managed resource. A real policy usually limits it to resource types that support tags.

Run it from the repository root with the official container image:

```bash
docker run --rm -v "$PWD":/project openpolicyagent/conftest \
  test --policy policy --namespace terraform tfplan.json
```

Each problem prints one line such as `FAIL - tfplan.json - terraform - aws_s3_bucket.logs is missing the cost-center tag`: the word FAIL, the file, the namespace and your message. A summary line with the counts follows, and the command exits non-zero.

## Kubernetes manifests from the same repository

Keep Kubernetes rules in their own package, `policy/kubernetes/pods.rego`:

```rego
package kubernetes

import rego.v1

deny contains msg if {
    input.kind == "Deployment"
    some c in input.spec.template.spec.containers
    not c.securityContext.runAsNonRoot
    msg := sprintf("%s: container %s must set runAsNonRoot", [input.metadata.name, c.name])
}
```

Run it with `--namespace kubernetes` against your manifests folder. Because each set of rules has its own package, manifest rules never run against a plan.

## Sharing policies across repositories

- Keep the policies in one repository, for example `my-org/policies`, with one folder and package per target.
- Other repositories fetch them with `conftest pull` from a Git URL or an OCI registry, or with `conftest test --update <url>`, which pulls before testing.
- Pin to a tag you created, so a policy change is a reviewed release and not a surprise:

```bash
conftest pull 'git::https://github.com/my-org/policies.git//policy?ref=v1.0.0'
```

- The policy repository runs its own unit tests with `conftest verify`, the same idea as `opa test`, before each release.

## Output formats for pull requests

| `--output` | Best for |
|---|---|
| `stdout` (default) | People reading the job log |
| `table` | A compact view of many results |
| `github` | Annotations on the workflow run |
| `json` | A bot or script that posts a pull request comment |
| `junit` | Test report tools |

Check `conftest test --help` for the formats your version supports.

## Running it in GitHub Actions

The plan step needs cloud access, ideally a read-only role through OIDC rather than stored keys. In your own repositories, pin actions to full commit SHAs and the image to a digest.

```yaml
name: policy
on:
  pull_request:
permissions: {}
jobs:
  conftest:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v4
        with:
          persist-credentials: false
      - uses: aws-actions/configure-aws-credentials@v4
        with:
          role-to-assume: ${{ vars.AWS_PLAN_ROLE_ARN }}
          aws-region: ${{ vars.AWS_REGION }}
      - uses: hashicorp/setup-terraform@v3
        with:
          terraform_wrapper: false
      - name: Plan to JSON
        working-directory: terraform
        run: |
          terraform init -input=false
          terraform plan -input=false -out=tfplan
          terraform show -json tfplan > tfplan.json
      - name: Conftest on the plan
        run: docker run --rm -v "$PWD":/project openpolicyagent/conftest test --policy policy --namespace terraform --output github terraform/tfplan.json
      - name: Conftest on the manifests
        run: docker run --rm -v "$PWD":/project openpolicyagent/conftest test --policy policy --namespace kubernetes --output github k8s/
```

## Try it

You need Docker, for example in a Codespace. Nothing here touches a cloud account.

1. Run `mkdir -p conftest-demo/policy/terraform && cd conftest-demo`.
2. Save the tag policy above as `policy/terraform/tags.rego`.
3. Create a small hand-written plan file:

```bash
cat > tfplan.json <<'EOF'
{"resource_changes":[{"address":"aws_s3_bucket.logs","mode":"managed","type":"aws_s3_bucket","change":{"actions":["create"],"after":{"bucket":"octo-app-logs","tags":{"owner":"platform"}}}}]}
EOF
```

4. Run the `docker run ... --namespace terraform tfplan.json` command from the worked example. You should see one FAIL line saying `aws_s3_bucket.logs` is missing the `cost-center` tag.
5. Edit `tfplan.json` so the tags read `{"owner":"platform","cost-center":"cc-100"}` and run it again. It now passes with no failures.
6. Add `--output json` and read the structured result.
7. Clean up: `cd .. && rm -rf conftest-demo`, then `docker image rm openpolicyagent/conftest`.

## Common mistakes

- Running a plan policy against `.tf` files, or the reverse. It passes silently because nothing matches.
- Writing `warn` rules and expecting the job to fail without `--fail-on-warn`.
- Forgetting `--namespace`, so Conftest looks in `main` and runs none of your rules.
- Pulling shared policies from a moving branch instead of a pinned tag.
- Giving the plan job a role that can change resources. Planning only needs read access.

## Key terms

- **Conftest**: a command line tool that runs Rego policies against configuration files.
- **Plan JSON**: the output of `terraform show -json` on a saved plan, listing every planned change.
- **Namespace**: the Rego package Conftest evaluates, chosen with `--namespace`.
- **HCL2 parser**: the Conftest parser that reads Terraform `.tf` source files.
- **`conftest verify`**: runs the unit tests in a policy repository.
