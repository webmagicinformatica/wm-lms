# Lab: Scan the sample Terraform with Checkov and fix it

**Goal**

You scan the sample app's Terraform with Checkov and fix the public bucket and missing encryption findings. Then you decide which checks block a merge, in a `.checkov.yaml` gate file, and run the gated scan.

**Where and cost**

- **Environment:** GitHub Codespaces in your browser.
- **Time:** about 15 minutes.
- **Cost:**
  - Your fork is public, so GitHub Actions minutes and code scanning are free for it.
  - The Codespace uses your personal free monthly Codespaces allowance. Check the current GitHub Codespaces billing documentation for how much that is.
  - You never run `terraform apply`, so you need no cloud account and nothing is deployed.

**Before you start**

- You have a public fork of the course sample app in your GitHub account, from the security baseline labs.
- GitHub Actions is enabled on the fork. If the fork's **Actions** tab shows "Workflows aren't being run on this forked repository", select **I understand my workflows, go ahead and enable them**.

The steps assume the Terraform lives in `terraform/` and the Kubernetes manifests in `k8s/`. If your fork uses other folder names, use those wherever you see these paths.

## Open the Codespace and run a full Checkov scan

1. On your fork's main page, select **Code > Codespaces > Create codespace on main**. Wait for the editor and terminal to open. The terminal starts in the repository root (`/workspaces/<your-repo>`).

2. Create a branch for this lab:

   ```bash
   git switch -c iac-policy-lab
   ```

   Git replies `Switched to a new branch 'iac-policy-lab'`.

3. Install Checkov and confirm the version:

   ```bash
   pip install checkov
   checkov --version
   ```

   The install takes a minute or two. The second command prints a single version number. Keep this terminal open, because you will use that version to pin Checkov in the workflow. If you see `checkov: command not found`, run `export PATH="$HOME/.local/bin:$PATH"` and try again.

4. Find the bucket resource and its name:

   ```bash
   grep -n 'resource "aws_s3_bucket' terraform/*.tf
   ```

   You see one line per S3 resource, for example `resource "aws_s3_bucket" "app"`. The second quoted word is the resource name. This lab uses `app`. If your name is different, use yours in every snippet below.

5. Run a full scan of the Terraform folder:

   ```bash
   checkov -d terraform --framework terraform --compact
   ```

   Each failed check prints a line with `Check: CKV_...`, the check title and `FAILED for resource: aws_s3_bucket.app`. The summary near the top gives the passed, failed and skipped counts. Look for these findings:
   - A finding that the bucket allows public access, for example through a `public-read` ACL or a missing public access block.
   - A finding that the bucket is not encrypted at rest.

   You will also see other findings, for example about access logging or versioning. That is normal for a bucket with default settings, and you will handle them in the gate design below.

6. Optional: if Trivy is installed in this Codespace from the container image lab, run `trivy config terraform` and compare. Trivy config now includes the checks that used to live in tfsec, so you should see similar public access and encryption findings with different IDs.

## Fix the public bucket and the missing encryption

7. Open the file that contains `aws_s3_bucket.app` in the editor. Remove the public access in whichever form your file uses:
   - an `acl = "public-read"` line inside `aws_s3_bucket`: delete the line;
   - an `aws_s3_bucket_acl` resource with `acl = "public-read"`: change the value to `"private"`;
   - an `aws_s3_bucket_policy` that grants `"Principal": "*"`: delete that policy resource.

8. In the same `aws_s3_bucket.app` block, add the two tags that your policy will require. If the block already has a `tags` map, add the two keys to it. The quotes around `cost-center` are needed because the key contains a hyphen.

   ```hcl
     tags = {
       owner         = "platform-team"
       "cost-center" = "cc-1234"
     }
   ```

9. In the Explorer, right-click the `terraform` folder, select **New File**, and name it `s3_hardening.tf`. Paste the following. If your fork already has an `aws_s3_bucket_public_access_block` or an `aws_s3_bucket_server_side_encryption_configuration` for this bucket, edit that resource instead of adding a second one.

   ```hcl
   resource "aws_kms_key" "app_bucket" {
     description             = "Encrypts objects in the sample app bucket"
     enable_key_rotation     = true
     deletion_window_in_days = 7

     tags = {
       owner         = "platform-team"
       "cost-center" = "cc-1234"
     }
   }

   resource "aws_s3_bucket_public_access_block" "app" {
     bucket = aws_s3_bucket.app.id

     block_public_acls       = true
     block_public_policy     = true
     ignore_public_acls      = true
     restrict_public_buckets = true
   }

   resource "aws_s3_bucket_server_side_encryption_configuration" "app" {
     bucket = aws_s3_bucket.app.id

     rule {
       apply_server_side_encryption_by_default {
         sse_algorithm     = "aws:kms"
         kms_master_key_id = aws_kms_key.app_bucket.arn
       }
       bucket_key_enabled = true
     }
   }
   ```

10. Decide which checks block a merge. A full Checkov scan of a default bucket reports more than a team can fix in one go. A common way to start is to gate on the classes of finding you have agreed to fix, then widen the list over time. At the repository root, create `.checkov.yaml`:

    ```yaml
    # Checks that block a merge for the sample Terraform.
    # Start with the agreed classes of finding, then add IDs as the team fixes more.
    directory:
      - terraform
    framework:
      - terraform
    compact: true
    check:
      # Public access
      - CKV_AWS_20
      - CKV_AWS_57
      - CKV2_AWS_6
      - CKV_AWS_53
      - CKV_AWS_54
      - CKV_AWS_55
      - CKV_AWS_56
      # Encryption at rest
      - CKV_AWS_19
      - CKV_AWS_145
      # Access logging
      - CKV_AWS_18
    ```

11. Check IDs can change between Checkov releases. Confirm that each one exists in your version:

    ```bash
    checkov --list --framework terraform | grep -wE 'CKV_AWS_(18|19|20|53|54|55|56|57|145)|CKV2_AWS_6'
    ```

    Each ID should appear on at least one line with its title. If an ID is missing, look up the current ID for that check in the Checkov policy index and update `.checkov.yaml`. Also make sure the public access and encryption IDs you saw in your scan are in the list.

12. Run the gated scan:

    ```bash
    checkov --config-file .checkov.yaml
    ```

    The public access and encryption checks now pass. One check should still fail: `CKV_AWS_18`, access logging. You will record an exception for it later instead of fixing it. If `CKV_AWS_18` already passes in your fork, choose another failing check from the full scan in step 5, add its ID to `.checkov.yaml`, and use that ID for the suppression.

**Check your work**

You are done when all of these are true:

- `checkov --config-file .checkov.yaml` shows the public access and encryption checks passing.
- One check, `CKV_AWS_18` (or the one you chose instead), still fails. You record an exception for it in a later lab.
- `aws_s3_bucket.app` carries the `owner` and `cost-center` tags.

**Clean up**

Keep the Codespace and the `iac-policy-lab` branch: the next lab continues from here. If you take a break, stop the Codespace (Command Palette, **Codespaces: Stop Current Codespace**); your uncommitted files are kept.
