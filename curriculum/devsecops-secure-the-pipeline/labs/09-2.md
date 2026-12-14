# Lab: Write a tagging policy in Rego and unit test it

**Goal**

You write a Rego policy that denies taggable Terraform resources without `owner` and `cost-center` tags, and a second policy for the same labels on Kubernetes objects. You give both unit tests and run them with `opa test`.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser.
- **Time:** about 12 minutes.
- **Cost:**
  - Your fork is public, so GitHub Actions minutes and code scanning are free for it.
  - The Codespace uses your personal free monthly Codespaces allowance. Check the current GitHub Codespaces billing documentation for how much that is.
  - You never run `terraform apply`, so you need no cloud account and nothing is deployed.
  - The OPA and Conftest images come from Docker Hub, which limits anonymous pulls. Check the current Docker Hub documentation if a pull is refused.

**Before you start**

Continue in your Codespace on the `iac-policy-lab` branch from **Lab: Scan the sample Terraform with Checkov and fix it**.

## Write the tagging policy and its tests

1. Create a folder named `policy` at the repository root. If it already exists, add these files next to what is there. Create `policy/terraform_tags.rego`:

    ```rego
    package terraform.tags

    import rego.v1

    required_tags := {"owner", "cost-center"}

    # Resource types in this repository that support tags. Add types as you use them.
    taggable_types := {"aws_s3_bucket", "aws_kms_key", "aws_instance", "aws_security_group", "aws_db_instance"}

    # Depending on the parser version, each resource block arrives as an object
    # or as a list of objects. These two rules handle both shapes.
    resources contains [rtype, name, body] if {
    	some rtype, name
    	value := input.resource[rtype][name]
    	is_array(value)
    	some body in value
    }

    resources contains [rtype, name, body] if {
    	some rtype, name
    	value := input.resource[rtype][name]
    	is_object(value)
    	body := value
    }

    deny contains msg if {
    	some r in resources
    	[rtype, name, body] := r
    	rtype in taggable_types
    	given := object.get(body, "tags", {})
    	present := {key | some key, _ in given}
    	missing := required_tags - present
    	count(missing) > 0
    	msg := sprintf("%s.%s is missing required tags: %s", [rtype, name, concat(", ", sort(missing))])
    }
    ```

    The rule reads the tags written in each resource block. It does not see tags set through the AWS provider's `default_tags` block, or tags passed in through a variable. If your team uses those, the rule needs changing.

2. Create `policy/terraform_tags_test.rego`:

    ```rego
    package terraform.tags_test

    import rego.v1

    import data.terraform.tags

    test_untagged_bucket_is_denied if {
    	results := tags.deny with input as {"resource": {"aws_s3_bucket": {"logs": [{"bucket": "lab-logs"}]}}}
    	results == {"aws_s3_bucket.logs is missing required tags: cost-center, owner"}
    }

    test_bucket_missing_one_tag_is_denied if {
    	results := tags.deny with input as {"resource": {"aws_s3_bucket": {"logs": [{"tags": {"owner": "platform-team"}}]}}}
    	results == {"aws_s3_bucket.logs is missing required tags: cost-center"}
    }

    test_fully_tagged_bucket_is_allowed if {
    	results := tags.deny with input as {"resource": {"aws_s3_bucket": {"logs": [{"tags": {"owner": "platform-team", "cost-center": "cc-1234"}}]}}}
    	count(results) == 0
    }

    test_object_shape_is_checked if {
    	results := tags.deny with input as {"resource": {"aws_s3_bucket": {"logs": {"bucket": "lab-logs"}}}}
    	count(results) == 1
    }

    test_untaggable_type_is_ignored if {
    	results := tags.deny with input as {"resource": {"aws_s3_bucket_public_access_block": {"app": [{"block_public_acls": true}]}}}
    	count(results) == 0
    }
    ```

3. The same policy folder can serve Kubernetes too. Create `policy/kubernetes_labels.rego`:

    ```rego
    package kubernetes.labels

    import rego.v1

    required_labels := {"owner", "cost-center"}

    deny contains msg if {
    	kind := input.kind
    	given := object.get(input, ["metadata", "labels"], {})
    	present := {key | some key, _ in given}
    	missing := required_labels - present
    	count(missing) > 0
    	name := object.get(input, ["metadata", "name"], "unnamed")
    	msg := sprintf("%s %s is missing required labels: %s", [kind, name, concat(", ", sort(missing))])
    }
    ```

4. Create `policy/kubernetes_labels_test.rego`:

    ```rego
    package kubernetes.labels_test

    import rego.v1

    import data.kubernetes.labels

    test_unlabelled_deployment_is_denied if {
    	results := labels.deny with input as {"kind": "Deployment", "metadata": {"name": "api"}}
    	results == {"Deployment api is missing required labels: cost-center, owner"}
    }

    test_labelled_deployment_is_allowed if {
    	results := labels.deny with input as {"kind": "Deployment", "metadata": {"name": "api", "labels": {"owner": "platform-team", "cost-center": "cc-1234"}}}
    	count(results) == 0
    }
    ```

## Run the policy unit tests

5. Pull the OPA and Conftest images and record their digests. You will pin the workflow to the Conftest digest later. The aliases let you type `opa` and `conftest` as if the tools were installed. They last only for this terminal session.

    ```bash
    docker pull openpolicyagent/opa
    docker pull openpolicyagent/conftest
    export OPA_IMAGE="$(docker inspect --format '{{index .RepoDigests 0}}' openpolicyagent/opa)"
    export CONFTEST_IMAGE="$(docker inspect --format '{{index .RepoDigests 0}}' openpolicyagent/conftest)"
    alias opa='docker run --rm -v "$PWD":/work -w /work "$OPA_IMAGE"'
    alias conftest='docker run --rm -v "$PWD":/project "$CONFTEST_IMAGE"'
    echo "$CONFTEST_IMAGE"
    ```

    The last line prints `openpolicyagent/conftest@sha256:` followed by a long hash. If `docker` is not found, your fork's dev container lacks Docker. Use the default Codespaces image, as in the container labs.

6. Run the policy unit tests:

    ```bash
    opa test policy -v
    ```

    Each test prints with `PASS`, and the summary reads `PASS: 7/7`. A `rego_parse_error` that mentions `if` or `contains` usually means a typing mistake in a rule head. Compare your file with the snippet.

**Check your work**

You are done when both of these are true:

- `policy/` holds `terraform_tags.rego`, `terraform_tags_test.rego`, `kubernetes_labels.rego` and `kubernetes_labels_test.rego`.
- `opa test policy -v` prints `PASS: 7/7`.

**Clean up**

Keep the Codespace and the `iac-policy-lab` branch: the next lab continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**); your uncommitted files are kept. Keep the terminal too: it holds the `opa` and `conftest` aliases.
