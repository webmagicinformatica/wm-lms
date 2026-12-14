# Policy as code with OPA and Rego

Your team agreed that every cloud resource must carry an `owner` tag and a `cost-center` tag. The rule is written on a wiki page. Six months later, half the storage buckets have neither tag, and nobody can say who pays for them. People forget rules they have to remember. Policy as code turns that rule into a file that a machine checks every time.

## Why write organization rules as code

Policy as code means you write your organization's rules in files, keep them in Git and change them through pull requests, the same way you handle application code. That gives you:

- **Review**: every change to a rule goes through a pull request.
- **History**: Git shows who changed a rule, when and why.
- **Tests**: you can prove a rule works before it blocks anyone, so a broken policy does not stop every pipeline at once.
- **Consistency**: the same check runs on every repository and every pipeline.

Think of house rules written down once, so every guest is checked against the same list, whether they come in by the front door or the back door.

Scanners such as Checkov and Trivy config ship built-in checks for generic risks, like public buckets or missing encryption. They do not know your tag names, naming rules or approved regions. Your own policies fill that gap, so you usually want both.

| | Built-in scanner checks | Your own Rego policies |
|---|---|---|
| Written by | The tool's authors | Your organization |
| Covers | Generic risks, such as public buckets | Your rules, such as required tags |
| Lives in | The tool, updated with it | Your own policy repository |

## How OPA works: input, policy, decision

OPA, the Open Policy Agent, is an open source, general-purpose policy engine and a graduated CNCF project. It works with three pieces:

- **Input**: a JSON document that describes what you want to check, such as a list of resources from your Terraform files.
- **Policy**: rules written in **Rego**, a language built for asking questions about structured data like JSON.
- **Decision**: the result, also JSON. For a `deny` rule, the decision is a set of messages. An empty set means nothing was denied.

OPA only decides. The caller, such as a pipeline step or a Kubernetes admission check, enforces the decision, for example by failing the build. OPA can also load extra **data**, such as a list of approved regions, next to the policy.

## A deny rule in Rego

Save this as `policy.rego`:

```rego
package main

required_tags := {"owner", "cost-center"}

deny contains msg if {
    some r in input.resources
    some tag in required_tags
    not r.tags[tag]
    msg := sprintf("%s.%s is missing the %s tag", [r.type, r.name, tag])
}
```

Read it from top to bottom:

- `package main` names the policy's namespace. Conftest, which runs policies in CI, looks in the `main` package by default.
- `required_tags` is a set holding the two tags every resource must have.
- `deny contains msg if { ... }` adds `msg` to a set called `deny` each time the body is true.
- Every line in the body must be true for a message to be added. The lines are joined by AND.
- `some r in input.resources` loops over each resource, and `some tag in required_tags` loops over each required tag, so the body is checked for every pair.
- `not r.tags[tag]` is true when the tag is missing. If the resource has no `tags` at all, the value is **undefined**, and `not` of an undefined value is also true, so you still get a message for each missing tag.
- `sprintf` builds a clear message that names the resource and the missing tag, so the developer knows what to fix.

Current OPA releases use Rego v1 syntax, where the `if` and `contains` keywords are required. Older examples you find online may leave them out and will not parse by default. If you meet them, check the OPA documentation on Rego versions.

## Worked example

Save this as `input.json`. It is a simple list made for learning; when we look at Conftest, you will feed in real Terraform files and plan JSON instead.

```json
{
  "resources": [
    {"type": "aws_s3_bucket", "name": "logs", "tags": {"owner": "platform-team"}},
    {"type": "aws_instance", "name": "web"}
  ]
}
```

Ask OPA for the decision:

```bash
./opa eval --data policy.rego --input input.json --format pretty "data.main.deny"
```

The output is a list of three messages: the `logs` bucket is missing `cost-center`, and the `web` instance, which has no tags at all, is missing both `owner` and `cost-center`.

## Unit tests with opa test

A policy that can fail every pipeline deserves tests. Test files are Rego too, and any rule whose name starts with `test_` is a test. Save this as `policy_test.rego`:

```rego
package main

test_missing_cost_center if {
    result := deny with input as {"resources": [{"type": "aws_s3_bucket", "name": "logs", "tags": {"owner": "platform-team"}}]}
    result == {"aws_s3_bucket.logs is missing the cost-center tag"}
}

test_all_tags_present if {
    result := deny with input as {"resources": [{"type": "aws_s3_bucket", "name": "logs", "tags": {"owner": "platform-team", "cost-center": "cc-1234"}}]}
    count(result) == 0
}
```

The `with input as` keyword replaces the input for that one line. The first test feeds in a bucket with only an `owner` tag and expects exactly one message about `cost-center`. The second gives the bucket both tags and expects no messages at all.

```bash
./opa test policy.rego policy_test.rego -v
```

Each test is listed as passed, followed by a summary showing two of two passed. Testing the passing case matters as much as the failing one: a typo can make a rule deny everything or never fire, and one test for each case catches both. Run `opa test` in CI too, so a broken policy never reaches your main branch.

## Where OPA is used

Because OPA only needs JSON in and gives JSON back, the same Rego can run in many places:

- **CI**: Conftest runs your policies against Terraform and Kubernetes files on every pull request.
- **Admission**: in a Kubernetes cluster, OPA Gatekeeper uses Rego to check objects at admission, before the cluster stores them. Kyverno is an alternative with its own policy format.
- **APIs**: an application can ask OPA for a decision through its REST API, for example "may this user approve this deployment?"

## Try it

1. Open a Codespace on your fork of the sample app, or any Linux terminal, and run `mkdir policy-demo && cd policy-demo`.
2. Download OPA from the official site (for real pipelines, pin a specific version from the OPA documentation instead of `latest`):
   ```bash
   curl -L -o opa https://openpolicyagent.org/downloads/latest/opa_linux_amd64_static
   chmod 755 ./opa
   ./opa version
   ```
   You should see the OPA version and build details.
3. Create `policy.rego`, `input.json` and `policy_test.rego` with the contents shown above.
4. Run the `opa eval` command from the worked example and confirm you see three messages.
5. Run `./opa test policy.rego policy_test.rego -v` and confirm both tests pass.
6. Add `"cost-center": "cc-1234"` to the `logs` bucket's tags in `input.json` and run `opa eval` again. Only the two messages for `web` remain.
7. Clean up: run `cd .. && rm -rf policy-demo`, then stop the Codespace.

## Common mistakes

- Leaving out `if` or `contains`, copied from older examples, so the policy does not parse.
- Testing only the failing case. A typo in a field name can make a rule that never fires, and only a passing-case test plus a failing-case test catches every direction.
- Expecting a missing field to cause an error. In Rego it is undefined, and `not` of undefined is true.
- Writing vague messages such as "policy failed". Name the resource and what to change.
- Copying the same list of tags into many policies instead of keeping it in one place.

## Key terms

- **Policy as code**: organization rules written in files, versioned, reviewed and tested like code.
- **OPA (Open Policy Agent)**: an open source engine that evaluates policies against JSON input.
- **Rego**: OPA's policy language.
- **Decision**: the JSON result OPA returns; the caller enforces it.
- **Undefined**: Rego's result for a value that does not exist.
- **`opa test`**: the command that runs Rego unit tests.
