# Cloud security posture in one picture: Security Hub, Defender for Cloud and Security Command Center

Your pipeline blocks public storage buckets in every pull request. Then, on a busy afternoon, someone opens the cloud console and makes a bucket public to share one file. There is no pull request, no scanner and no review. Who notices? And how does what you learn flow back into the pipeline?

## What posture management is

**Cloud security posture management (CSPM)** tools check how your cloud is configured right now. Posture simply means the current security configuration of your cloud resources.

A CSPM tool:

- reads the configuration of **live** resources through the cloud provider's own APIs;
- compares it with a set of rules, often a published **benchmark** or standard;
- runs **continuously**, not once per pull request, so it sees changes made in the console, by scripts or by tools that never touch your repository;
- reports each problem as a **finding**: the resource, the rule it broke, a severity and how to fix it.

Many tools also roll results up into a score, so you can see the trend over time. A CSPM tool does not read your application code. It looks only at how cloud resources are set up.

## The three native tools side by side

Each major cloud has its own native CSPM. They look different but do the same job.

| | AWS Security Hub | Microsoft Defender for Cloud | Google Security Command Center |
|---|---|---|---|
| Cloud | AWS | Azure (with connectors for other clouds) | Google Cloud |
| Where posture checks come from | Security Hub CSPM controls, which rely on AWS Config to record resource configuration | Recommendations based on the Microsoft cloud security benchmark | Security Health Analytics, which detects misconfigurations |
| Rule sets | Standards such as AWS Foundational Security Best Practices and the CIS AWS Foundations Benchmark | Microsoft cloud security benchmark, plus other standards you can add | Built-in detectors, grouped by category |
| Summary view | Security score per standard | Secure score | Findings view, filtered by severity and category |

A few points to keep in mind:

- Current AWS documentation calls the posture checks part of Security Hub **Security Hub CSPM**. Security Hub works per account and per Region, and has organization and cross-Region aggregation features so you see everything in one place.
- Defender for Cloud has a free foundational level and paid plans that add more. Security Command Center has several tiers. What each tier or plan includes changes, so check the current documentation and the current pricing page before you enable anything.
- Turning on these services can cost money after any trial period. Check the pricing page first.

## The same finding in three consoles

Take one storage bucket that allows public access.

- **AWS Security Hub** shows a failed control about the S3 block public access settings.
- **Defender for Cloud** shows a recommendation that public access on the storage account should be disallowed.
- **Security Command Center** shows a Security Health Analytics finding for a publicly accessible Cloud Storage bucket.

The names and screens differ, and exact control names change over time, so check each provider's documentation. The shape is the same everywhere: **resource, rule, severity, fix**.

## Drift: when live resources no longer match the code

**Drift** is when live resources no longer match the code that is supposed to describe them. Common causes:

- console clicks and emergency fixes;
- one-off scripts;
- a second tool managing the same resource.

Your pipeline scanners, such as Checkov and Conftest, only read code. They cannot see drift, because nothing changed in the repository.

Terraform can show drift for the resources it manages:

```bash
terraform plan -refresh-only
```

CSPM goes further, because it also sees resources that were never in code at all.

When you find drift, decide one of two things: bring the change into code through a pull request, or re-apply the code to put the resource back.

## Closing the loop: from finding to pipeline policy

Posture findings are most useful when they change the pipeline.

1. **Group findings by rule** and look for the ones that keep coming back.
2. **Find the root cause.** Ask where each resource came from.
3. If **Terraform created it**, your code allowed it. Write a policy that checks the code and run it as a pull request check.
4. If **people create it by hand**, add an organization-level guardrail instead, such as an AWS service control policy, Azure Policy or a Google Cloud organization policy.
5. **Watch the finding count** for that rule. If the loop works, it falls, and the posture tool becomes a safety net rather than a to-do list.

## Worked example: the public bucket finding as a Rego rule

This rule is written in Rego, the policy language of Open Policy Agent (OPA). Conftest runs it against a Terraform plan saved as JSON.

```rego
package main
import rego.v1

deny contains msg if {
  some rc in input.resource_changes
  rc.type == "aws_s3_bucket_public_access_block"
  some s in ["block_public_acls", "block_public_policy", "ignore_public_acls", "restrict_public_buckets"]
  rc.change.after[s] != true
  msg := sprintf("%s: %s must be true", [rc.address, s])
}
```

The rule walks through every resource change in the plan, keeps the ones that set S3 public access block settings, and adds a deny message for any of the four settings that is not true.

In a workflow you save the plan as JSON and test it:

```bash
terraform plan -out=tfplan
terraform show -json tfplan > tfplan.json
conftest test tfplan.json --policy policy
```

A deny fails the check, and the message tells the author what to fix. One limit: this rule only checks settings that exist. A bucket with no public access block at all needs another check, which a scanner like Checkov covers.

## Pipeline scanning vs posture management

| Pipeline scanning | Posture management |
|---|---|
| Reads code before apply | Reads live resources |
| Runs on each pull request | Runs continuously |
| Fast feedback to the author | Catches drift and hand-made changes |
| Cannot see the live cloud | Finds problems after they exist |

You need both. The pipeline prevents; posture management detects what slipped past and tells you which rule to add next.

## Try it

This runs locally and creates no cloud resources.

1. Install Conftest by following the official Conftest installation guide.
2. Create a folder `cspm-demo` with a subfolder `policy`, and save the Rego rule above as `policy/public_bucket.rego`.
3. In `cspm-demo`, save this as `tfplan.json`. It has the same structure as part of a real Terraform plan:

```json
{
  "resource_changes": [
    {
      "address": "aws_s3_bucket_public_access_block.reports",
      "type": "aws_s3_bucket_public_access_block",
      "change": {
        "after": {
          "block_public_acls": false,
          "block_public_policy": true,
          "ignore_public_acls": true,
          "restrict_public_buckets": true
        }
      }
    }
  ]
}
```

4. Run `conftest test tfplan.json --policy policy`. You should see one failure naming `aws_s3_bucket_public_access_block.reports` and `block_public_acls`.
5. Change `false` to `true` and run the command again. The test now passes with no failures.
6. Clean up: delete the `cspm-demo` folder.

## Common mistakes

- **Fixing a finding only in the console.** The code still allows the problem, so the next apply or the next team brings it back. Fix it in code, or add a guardrail.
- **Treating CSPM as a replacement for pipeline checks.** Posture tools find problems after they exist; pull request checks stop them earlier.
- **Partial coverage.** Leaving some accounts, Regions or projects out of the posture tool creates blind spots.
- **Enabling every standard at once.** Start with one standard, tune the noise and record a reason for each suppressed rule.
- **Assuming the cost.** Plans and tiers change; check the current pricing page.

## Key terms

- **CSPM (cloud security posture management):** continuous checks of live cloud configuration against rules.
- **Finding:** one detected problem with a resource, rule, severity and fix.
- **Benchmark or standard:** a published set of configuration rules.
- **Secure score / security score:** a summary of how many checks pass.
- **Drift:** live resources that no longer match their code.
- **Guardrail:** an organization-level control that stops a setting everywhere.
- **Policy as code:** rules written as code and run automatically, for example Rego with Conftest.
